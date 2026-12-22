import type { Axis, Position, SliceMeta, SliceSet } from '@shared/types/slices';

export type SlicesState = {
  modelKey: string;
  bodyPart: string;
  bodyParts: NonNullable<SliceMeta['bodyParts']>;
  meta: SliceSet | null;
  loading: boolean;
  error: string | null;
  activeAxis: Axis;
  position: Position;
  brightness: number;
  imageScale: number;
};
