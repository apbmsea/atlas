export type ModelArea = {
  id: number;
  name: string;
  nameLatin: string;
  group: string;
  color: string;
};

export type PickResult = { requestId: string; areaId: number | null };
