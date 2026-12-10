/**
 * Лекция в списке профиля (данные с бэкенда после маппинга).
 */
export type LectureListItem = {
  modelKey: string;
  id: string;
  title: string;
  sectionLabel: string;
  /** 0–100, либо null — просмотр не начат */
  progressPercent: number | null;
};
export type LectureVideo = { id: string | number; displayOrder: number; url: string | null };
