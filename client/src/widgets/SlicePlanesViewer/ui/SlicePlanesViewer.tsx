import type { Object3D } from 'three';
import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';
import { SlicesViewFeature } from '@features/slices-view';
import { useThreeViewer } from '@shared/hooks/useThreeViewer';
import { useGltfModel } from '@shared/hooks/useGltfModel';
import { useSlicePlanes } from '@shared/hooks/useSlicePlanes';
import type { Axis, Position, SliceSet } from '@shared/types/slices';
import style from './SlicePlanesViewer.module.scss';

export function SlicePlanesViewer({ meta, position }: { meta: SliceSet; position: Position }) {
  const dispatch = useDispatch();
  const viewer = useThreeViewer(470);
  const [model, setModel] = useState<Object3D | null>();
  useGltfModel(viewer.sceneRef, '/slice-body.glb', 3.2, setModel);
  const move = useCallback((value: Partial<Position>) => {
    dispatch(SlicesViewFeature.actions.move(value));
  }, [dispatch]);
  const activate = useCallback((axis: Axis) => {
    dispatch(SlicesViewFeature.actions.setAxis(axis));
  }, [dispatch]);
  useSlicePlanes(viewer, model, meta, position, move, activate);

  return (
    <section className={style.viewer} aria-label="Плоскости срезов">
      <div ref={viewer.containerRef} />
      {model === undefined && <p role="status">Загружаем модель…</p>}
      {model === null && <p role="alert">Не удалось загрузить 3D-модель</p>}
      {model && <p>Перемещайте срезы за стрелки. Чтобы повернуть модель, потяните за фон.</p>}
    </section>
  );
}
