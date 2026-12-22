import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { axes, type Axis, type Position, type SliceSet } from '@shared/types/slices';
import { limits, sceneToMm } from '@shared/utils/slicePosition';
import type { useThreeViewer } from './useThreeViewer';

type Viewer = ReturnType<typeof useThreeViewer>;
const colors = { x: 0xff6873, y: 0x54d890, z: 0x65aaff };

/** Три плоскости проходят через общую точку. Стрелка двигает только свою ось. */
export function useSlicePlanes(
  viewer: Viewer,
  model: THREE.Object3D | null | undefined,
  meta: SliceSet,
  position: Position,
  onMove: (position: Partial<Position>) => void,
  onAxis: (axis: Axis) => void
) {
  const { sceneRef, cameraRef, rendererRef, controlsRef } = viewer;
  const sync = useRef<((value: Position) => void) | null>(null);
  const latest = useRef(position);

  useEffect(() => {
    latest.current = position;
    sync.current?.(position);
  }, [position]);

  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const orbit = controlsRef.current;
    if (!model || !scene || !camera || !renderer || !orbit) return;

    const grid = scene.children.find(child => child instanceof THREE.GridHelper);
    if (grid) grid.visible = false;
    camera.position.set(1.7, 0.9, 3.1);
    orbit.enablePan = false;
    orbit.enableDamping = false;
    orbit.minDistance = 1.5;
    orbit.maxDistance = 8;
    orbit.update();

    const pivot = new THREE.Object3D();
    const drag = new TransformControls(camera, renderer.domElement);
    drag.setSize(0.82);
    drag.attach(pivot);
    const helper = drag.getHelper();
    scene.add(pivot, helper);
    const bounds = new THREE.Box3();
    const size = new THREE.Vector3();
    const planes = axes.map(axis => {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
        color: colors[axis], transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false,
      }));
      if (axis === 'x') plane.rotation.y = Math.PI / 2;
      if (axis === 'y') plane.rotation.x = Math.PI / 2;
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(plane.geometry),
        new THREE.LineBasicMaterial({ color: colors[axis] }));
      plane.add(edge);
      scene.add(plane);
      plane.visible = false;
      return { axis, plane, edge };
    });
    helper.visible = false;
    const updatePlanes = () => {
      for (const { axis, plane } of planes) plane.position[axis] = pivot.position[axis];
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: Partial<Position> = {};
    sync.current = value => {
      if (drag.dragging || bounds.isEmpty()) return;
      clearTimeout(timer);
      timer = undefined;
      pending = {};
      for (const axis of axes) {
        const { min, max } = limits(meta[axis]);
        const ratio = max > min ? (value[axis] - min) / (max - min) : 0.5;
        pivot.position[axis] = bounds.min[axis] + ratio * size[axis];
      }
      updatePlanes();
    };

    function fit(body: THREE.Object3D) {
      bounds.setFromObject(body);
      bounds.getSize(size);
      for (const { axis, plane } of planes) {
        const width = axis === 'x' ? size.z : size.x;
        const height = axis === 'y' ? size.z : size.y;
        plane.scale.set(width + 0.25, height + 0.25, 1);
        plane.visible = true;
      }
      drag.showX = meta.x.items.length > 1;
      drag.showY = meta.y.items.length > 1;
      drag.showZ = meta.z.items.length > 1;
      helper.visible = drag.showX || drag.showY || drag.showZ;
      sync.current?.(latest.current);
    }
    fit(model);

    let last = -Infinity;
    function flush() {
      timer = undefined;
      last = performance.now();
      onMove(pending);
      pending = {};
    }
    drag.addEventListener('dragging-changed', event => {
      orbit.enabled = !event.value;
      if (!event.value && !timer) sync.current?.(latest.current);
    });
    drag.addEventListener('mouseDown', () => {
      const axis = drag.axis?.toLowerCase();
      if (axis === 'x' || axis === 'y' || axis === 'z') onAxis(axis);
    });
    drag.addEventListener('objectChange', () => {
      pivot.position.clamp(bounds.min, bounds.max);
      updatePlanes();
      for (const axis of axes) {
        if (!drag.axis?.includes(axis.toUpperCase()) || meta[axis].items.length < 2) continue;
        const fraction = (pivot.position[axis] - bounds.min[axis]) / size[axis];
        pending[axis] = sceneToMm(fraction, meta[axis]);
      }
      if (!timer) {
        const wait = 101 - (performance.now() - last);
        if (wait <= 0) flush();
        else timer = setTimeout(flush, Math.ceil(wait));
      }
    });
    return () => {
      clearTimeout(timer);
      sync.current = null;
      orbit.enabled = true;
      drag.detach();
      drag.dispose();
      scene.remove(pivot, helper);
      for (const { plane, edge } of planes) {
        scene.remove(plane);
        plane.geometry.dispose();
        plane.material.dispose();
        edge.geometry.dispose();
        edge.material.dispose();
      }
    };
  }, [sceneRef, cameraRef, rendererRef, controlsRef, model, meta, onMove, onAxis]);
}
