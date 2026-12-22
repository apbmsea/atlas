import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from 'atlas-ui-kit';
import { SlicesViewFeature } from '@features/slices-view';
import { axes } from '@shared/types/slices';
import { SlicePlanesViewer } from '@widgets/SlicePlanesViewer';
import { SlicePack } from './SlicePack';
import { SliceControls } from './SliceControls';
import style from './SlicesWidget.module.scss';

const { actions, selectors } = SlicesViewFeature;

export function SlicesWidget({ modelKey }: { modelKey: string }) {
  const dispatch = useDispatch();
  const view = useSelector(selectors.selectView);
  const { meta, loading, error, bodyPart, bodyParts } = view;

  useEffect(() => {
    // StrictMode повторяет монтирование в dev. Загружаем только оставшийся экран.
    const timer = setTimeout(() => dispatch(actions.load({ modelKey })), 0);
    return () => clearTimeout(timer);
  }, [modelKey, dispatch]);

  const loadPart = (key: string) => dispatch(actions.load({ modelKey, bodyPart: key }));
  const ready = view.modelKey === modelKey && !loading;

  return (
    <section className={style.widget}>
      <div className={style.toolbar}>
        {modelKey && <strong>{modelKey}</strong>}
        {view.modelKey === modelKey && bodyParts.length > 0 && (
          <label>Серия срезов
            <select value={bodyPart} onChange={event => loadPart(event.target.value)}>
              {!bodyParts.some(part => part.modelKey === bodyPart) && <option value={bodyPart}>Вся модель</option>}
              {bodyParts.map(part => <option key={part.modelKey} value={part.modelKey}>{part.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {!ready && <p role="status">Загружаем срезы…</p>}
      {ready && error && (
        <div role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={() => loadPart(bodyPart)}>Повторить</Button>
        </div>
      )}
      {ready && meta && (axes.some(axis => meta[axis].items.length) ? (
        <>
          <div className={style.workspace}>
            <SlicePlanesViewer meta={meta} position={view.position} />
            <SlicePack meta={meta} />
          </div>
          <SliceControls meta={meta} />
        </>
      ) : <p role="status">{modelKey ? 'У модели пока нет срезов' : 'Пока нет доступных срезов'}</p>)}
    </section>
  );
}
