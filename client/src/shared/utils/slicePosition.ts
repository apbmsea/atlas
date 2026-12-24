import type { Axis, SliceMeta, SliceSeries, SliceSet } from '@shared/types/slices';

export function groupSlices(meta: SliceMeta): SliceSet {
  function series(axis: Axis): SliceSeries {
    const info = meta.axes?.[axis];
    const byIndex = new Map<number, SliceSeries['items'][number]>();
    for (const item of meta.slices) {
      if (typeof item?.axis !== 'string' || item.axis.toLowerCase() !== axis ||
        !Number.isSafeInteger(item.sliceIndex) || typeof item.url !== 'string' || !item.url.trim() ||
        byIndex.has(item.sliceIndex)) continue;
      byIndex.set(item.sliceIndex, item);
    }

    const items = [...byIndex.values()].sort((a, b) => a.sliceIndex - b.sliceIndex);
    const step = info?.stepMm;
    if (!items.length || typeof step !== 'number' || !Number.isFinite(step) || step <= 0) {
      return { items, stepMm: null, sizeMm: null };
    }

    const size = info?.sizeMm;
    const sizeMm = typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : null;
    const min = items[0].sliceIndex * step;
    const last = items[items.length - 1].sliceIndex * step;
    const max = sizeMm === null ? last : Math.max(last, sizeMm);
    if (!Number.isFinite(last) || !Number.isFinite(max - min)) {
      return { items, stepMm: null, sizeMm: null };
    }
    return { items, stepMm: step, sizeMm };
  }
  return { x: series('x'), y: series('y'), z: series('z') };
}

/** Без физического шага позиция измеряется в индексах исходной серии. */
export function limits({ items, stepMm, sizeMm }: SliceSeries) {
  const step = stepMm ?? 1;
  const min = (items[0]?.sliceIndex ?? 0) * step;
  const last = (items[items.length - 1]?.sliceIndex ?? 0) * step;
  const max = stepMm && sizeMm ? Math.max(last, sizeMm) : last;
  return { min, max, step };
}

export function center(series: SliceSeries) {
  const { min, max } = limits(series);
  const middle = min + (max - min) / 2;
  return series.stepMm ? middle : mmToIndex(middle, series) ?? 0;
}

export function sceneToMm(fraction: number, series: SliceSeries) {
  const { min, max } = limits(series);
  if (!Number.isFinite(fraction)) return center(series);
  const value = min + Math.min(1, Math.max(0, fraction)) * (max - min);
  return series.stepMm ? value : mmToIndex(value, series) ?? 0;
}

/** Возвращает индекс ближайшего доступного изображения, включая серии с пропусками. */
export function mmToIndex(position: number, series: SliceSeries) {
  const target = position / (series.stepMm ?? 1);
  const items = series.items;
  if (!items.length) return null;
  let left = 0;
  let right = items.length - 1;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (items[mid].sliceIndex < target) left = mid + 1;
    else right = mid;
  }
  const next = items[left].sliceIndex;
  const prev = items[left - 1]?.sliceIndex;
  return prev !== undefined && target - prev < next - target ? prev : next;
}
