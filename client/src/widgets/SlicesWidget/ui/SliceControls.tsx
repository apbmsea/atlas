import { useDispatch, useSelector } from 'react-redux';
import { Button, Radio } from 'atlas-ui-kit';
import { SlicesViewFeature } from '@features/slices-view';
import { axes, type SliceSet } from '@shared/types/slices';
import { limits } from '@shared/utils/slicePosition';
import style from './SlicesWidget.module.scss';

const { actions, selectors } = SlicesViewFeature;

export function SliceControls({ meta }: { meta: SliceSet }) {
  const dispatch = useDispatch();
  const { activeAxis, position, brightness, imageScale } = useSelector(selectors.selectView);
  const series = meta[activeAxis];
  const { min, max, step } = limits(series);
  const value = position[activeAxis];

  return (
    <div className={style.controls}>
      <fieldset>
        <legend>Ось</legend>
        {axes.map(axis => (
          <Radio
            key={axis}
            name="slice-axis"
            checked={axis === activeAxis}
            disabled={!meta[axis].items.length}
            onChange={() => dispatch(actions.setAxis(axis))}
          >{axis.toUpperCase()}</Radio>
        ))}
      </fieldset>
      <label>
        <span>{series.stepMm ? 'Позиция' : 'Индекс'} <output>{+value.toFixed(2)}{series.stepMm ? ' мм' : ''}</output></span>
        <input type="range" min={min} max={max} step={series.stepMm ? 'any' : 1} value={value}
          onKeyDown={event => {
            const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            const next = Math.max(min, Math.min(max, value + direction * step));
            dispatch(actions.move({ [activeAxis]: next }));
          }}
          disabled={series.items.length < 2}
          onChange={event => dispatch(actions.move({ [activeAxis]: event.target.valueAsNumber }))} />
      </label>
      <label>
        <span>Яркость <output>{brightness}%</output></span>
        <input type="range" min="25" max="200" value={brightness}
          onChange={event => dispatch(actions.setBrightness(event.target.valueAsNumber))} />
      </label>
      <label>
        <span>Масштаб <output>{imageScale}×</output></span>
        <input type="range" min="0.5" max="3" step="0.1" value={imageScale}
          onChange={event => dispatch(actions.setScale(event.target.valueAsNumber))} />
      </label>
      <Button variant="secondary" onClick={() => dispatch(actions.reset())}>Сбросить</Button>
    </div>
  );
}
