import { useDispatch, useSelector } from 'react-redux';
import { ModelAreasFeature } from '@features/model-areas';
import style from './AreaInfoWidget.module.scss';

export function AreaInfoWidget() {
  const dispatch = useDispatch();
  const area = useSelector(ModelAreasFeature.selectors.selectArea);
  const { pickError } = useSelector(ModelAreasFeature.selectors.selectAreas);

  if (!area && !pickError) return null;
  return (
    <div role="status" className={style.info}>
      <div>
        {area && <><strong>{area.name}</strong><i lang="la">{area.nameLatin}</i></>}
        {pickError && <span>{pickError}</span>}
      </div>
      <button type="button" aria-label="Снять выбор" onClick={() => dispatch(ModelAreasFeature.actions.selectArea(null))}>
        ×
      </button>
    </div>
  );
}
