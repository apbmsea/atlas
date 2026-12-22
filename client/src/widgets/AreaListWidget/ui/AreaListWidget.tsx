import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Switch } from 'atlas-ui-kit';
import { ModelSelectionFeature } from '@features/model-selection';
import { ModelAreasFeature } from '@features/model-areas';
import style from './AreaListWidget.module.scss';

const { actions, selectors } = ModelAreasFeature;

export function AreaListWidget() {
  const dispatch = useDispatch();
  const modelId = useSelector(ModelSelectionFeature.selectors.selectSelectedModelId);
  const areas = useSelector(selectors.selectAreas);

  useEffect(() => {
    dispatch(actions.load(modelId));
    return () => { dispatch(actions.load(null)); };
  }, [modelId, dispatch]);

  if (!modelId || modelId !== areas.modelId) return null;
  return (
    <section className={style.widget} aria-label="Области модели">
      <h2 className={style.heading}>Области</h2>
      {areas.loading && <span role="status">Загружаем области…</span>}
      {areas.error && <span role="alert">{areas.error}</span>}
      {!areas.loading && !areas.error && !areas.list.length && <span>У модели нет областей</span>}
      {areas.list.length > 0 && (
        <>
          <div className={style.toggle}>
            <label htmlFor="colorize-areas">Показать все области</label>
            <Switch
              id="colorize-areas"
              checked={areas.colorizeAll}
              onChange={event => dispatch(actions.setColorize(event.target.checked))}
            />
          </div>
          <div className={style.list}>
            {areas.list.map(area => (
              <button
                key={area.id}
                type="button"
                className={style.row}
                aria-pressed={areas.selectedId === area.id}
                onClick={() => dispatch(actions.selectArea(area.id))}
              >
                <span className={style.marker} style={{ backgroundColor: area.color }} />
                <span>{area.name}<i lang="la">{area.nameLatin}</i></span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
