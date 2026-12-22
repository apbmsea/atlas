export const axes = ['x', 'y', 'z'] as const;
export type Axis = typeof axes[number];
export type Position = Record<Axis, number>;

export type SliceItem = {
  axis: Axis;
  sliceIndex: number;
  url: string;
};

// Дополнительные поля тестового контракта до согласования с бэкендом.
export type SliceMeta = {
  slices: SliceItem[];
  axes?: Partial<Record<Axis, { stepMm: number; sizeMm: number }>>;
  bodyParts?: { modelKey: string; name: string }[];
};

export type SliceSeries = {
  items: SliceItem[];
  stepMm: number | null;
  sizeMm: number | null;
};

export type SliceSet = Record<Axis, SliceSeries>;
