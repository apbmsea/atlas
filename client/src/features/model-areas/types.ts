import type { ModelArea } from '@shared/types/modelArea';

export type ModelAreasState = {
  modelId: string | null;
  list: ModelArea[];
  loading: boolean;
  error: string | null;
  selectedId: number | null;
  colorizeAll: boolean;
  pendingId: string | null;
  pickError: string | null;
};

export type PickRequest = {
  requestId: string;
  x: number;
  y: number;
  azimuth: number;
  elevation: number;
  zoom: number;
};
