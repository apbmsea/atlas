import type { Axis, SliceMeta, SliceSeries, SliceSet } from '@shared/types/slices';

export function groupSlices(meta: SliceMeta): SliceSet {
  function series(axis: Axis): SliceSeries {
    const info = meta.axes?.[axis];
    const items = meta.slices
      .filter(item => item.axis?.toLowerCase() === axis && Number.isInteger(item.sliceIndex))
      .sort((a, b) => a.sliceIndex - b.sliceIndex);
    return {
      items,
      stepMm: info && info.stepMm > 0 ? info.stepMm : null,
      sizeMm: info && info.sizeMm > 0 ? info.sizeMm : null,
    };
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
  const middle = (min + max) / 2;
  return series.stepMm ? middle : mmToIndex(middle, series) ?? 0;
}

export function sceneToMm(fraction: number, series: SliceSeries) {
  const { min, max } = limits(series);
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
