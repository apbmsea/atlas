type Progress = { time: number; duration: number };
const key = (model: string, id: string) => 'atlas:lecture:' + JSON.stringify([model, id]);

export function readLectureProgress(model: string, id: string): Progress | null {
  try {
    const value = JSON.parse(localStorage.getItem(key(model, id)) ?? 'null');
    if (Number.isFinite(value?.time) && Number.isFinite(value.duration)
      && value.duration > 0 && value.time >= 0 && value.time <= value.duration) return value;
  } catch { /* Storage can be unavailable. */ }
  return null;
}

export function saveLectureProgress(model: string, id: string, video: Pick<HTMLVideoElement, 'currentTime' | 'duration'>) {
  if (!Number.isFinite(video.duration) || video.duration <= 0 || !Number.isFinite(video.currentTime)) return;
  const time = Math.min(video.duration, Math.max(0, video.currentTime));
  try {
    localStorage.setItem(key(model, id), JSON.stringify({ time, duration: video.duration }));
  } catch { /* Playback also works without storage. */ }
}
