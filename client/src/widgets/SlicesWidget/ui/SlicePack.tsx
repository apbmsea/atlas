import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from 'atlas-ui-kit';
import { SlicesViewFeature } from '@features/slices-view';
import { axes, type Axis, type SliceSet } from '@shared/types/slices';
import style from './SlicesWidget.module.scss';

const { selectors, actions } = SlicesViewFeature;
const preloadDelayMs = 120;

type SliceImageProps = {
  url: string;
  axis: Axis;
  previous?: string;
  next?: string;
  requestedUrls: Set<string>;
};

function SliceImage({ url, axis, previous, next, requestedUrls }: SliceImageProps) {
  const { brightness, imageScale } = useSelector(selectors.selectView);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (status !== 'ready' || (!previous && !next)) return;
    const timer = window.setTimeout(() => {
      for (const neighbor of [previous, next]) {
        if (!neighbor || requestedUrls.has(neighbor)) continue;
        requestedUrls.add(neighbor);
        const image = new Image();
        image.fetchPriority = 'low';
        image.src = neighbor;
      }
    }, preloadDelayMs);
    return () => window.clearTimeout(timer);
  }, [status, previous, next, requestedUrls]);

  if (status === 'error') {
    return (
      <div className={style.imageError}>
        <span role="alert">Ошибка загрузки среза</span>
        <Button type="button" variant="secondary" onClick={() => setStatus('loading')}>Повторить</Button>
      </div>
    );
  }
  return (
    <>
      {status === 'loading' && <span>Загрузка…</span>}
      <img
        src={url}
        alt={`Срез по оси ${axis.toUpperCase()}`}
        onLoad={() => {
          requestedUrls.add(url);
          setStatus('ready');
        }}
        onError={() => setStatus('error')}
        style={{ filter: `brightness(${brightness}%)`, transform: `scale(${imageScale})` }}
      />
    </>
  );
}

export function SlicePack({ meta }: { meta: SliceSet }) {
  const dispatch = useDispatch();
  const { activeAxis } = useSelector(selectors.selectView);
  const indices = useSelector(selectors.selectIndices);
  const requestedUrls = useRef(new Set<string>()).current;
  const selected = axes.map(axis => {
    const items = meta[axis].items;
    const index = items.findIndex(slice => slice.sliceIndex === indices?.[axis]);
    return { axis, item: items[index], previous: items[index - 1]?.url, next: items[index + 1]?.url };
  });
  const visibleUrls = new Set(selected.map(({ item }) => item?.url));

  return (
    <div className={style.pack}>
      {selected.map(({ axis, item, previous, next }) => {
        const active = axis === activeAxis;
        return (
          <div key={axis} className={style.image} data-active={active}>
            {item ? (
              <SliceImage
                key={item.url}
                axis={axis}
                url={item.url}
                previous={active && !visibleUrls.has(previous) ? previous : undefined}
                next={active && !visibleUrls.has(next) ? next : undefined}
                requestedUrls={requestedUrls}
              />
            ) : <span>Нет изображения</span>}
            <button
              type="button"
              className={style.axisSelect}
              aria-pressed={active}
              disabled={!item}
              onClick={() => dispatch(actions.setAxis(axis))}
            >
              <span className={style.badge}>{axis.toUpperCase()} {item && `· № ${item.sliceIndex}`}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
