import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { SlicesViewFeature } from '@features/slices-view';
import { axes, type Axis, type SliceSet } from '@shared/types/slices';
import style from './SlicesWidget.module.scss';

const { selectors, actions } = SlicesViewFeature;

type SliceImageProps = {
  url: string;
  axis: Axis;
  previous?: string;
  next?: string;
};

function SliceImage({ url, axis, previous, next }: SliceImageProps) {
  useEffect(() => {
    for (const neighbor of [previous, next]) {
      if (neighbor) new Image().src = neighbor;
    }
  }, [previous, next]);

  const { brightness, imageScale } = useSelector(selectors.selectView);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  if (status === 'error') return <span role="alert">Ошибка загрузки среза</span>;
  return (
    <>
      {status === 'loading' && <span>Загрузка…</span>}
      <img
        src={url}
        alt={`Срез по оси ${axis.toUpperCase()}`}
        onLoad={() => setStatus('ready')}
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

  return (
    <div className={style.pack}>
      {axes.map(axis => {
        const { items } = meta[axis];
        const index = items.findIndex(slice => slice.sliceIndex === indices?.[axis]);
        const item = items[index];
        return (
          <button
            key={axis}
            type="button"
            className={style.image}
            aria-pressed={axis === activeAxis}
            disabled={!item}
            onClick={() => dispatch(actions.setAxis(axis))}
          >
            {item?.url ? (
              <SliceImage
                key={item.url}
                axis={axis}
                url={item.url}
                previous={items[index - 1]?.url}
                next={items[index + 1]?.url}
              />
            ) : <span>Нет изображения</span>}
            <span className={style.badge}>{axis.toUpperCase()} {item && `· № ${item.sliceIndex}`}</span>
          </button>
        );
      })}
    </div>
  );
}
