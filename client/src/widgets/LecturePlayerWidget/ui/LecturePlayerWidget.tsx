import { useRef, useState } from 'react';
import { readLectureProgress, saveLectureProgress } from '@shared/utils/lectureProgress';
import style from './LecturePlayerWidget.module.scss';

export type LecturePlayerWidgetProps = {
  modelKey: string;
  videoId: string;
  url: string;
};

export function LecturePlayerWidget({ modelKey, videoId, url }: LecturePlayerWidgetProps) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const lastSave = useRef(0);
  return <>
    {state === 'loading' && <p role="status">Загружаем видео…</p>}
    {state === 'error' && <p role="alert">Ошибка воспроизведения</p>}
    <video className={style.player} aria-label="Видео лекции" controls preload="metadata" src={url}
      onLoadedMetadata={({ currentTarget: video }) => {
        const progress = readLectureProgress(modelKey, videoId);
        if (progress && progress.time < video.duration) video.currentTime = progress.time;
        setState('ready');
      }}
      onError={() => setState('error')}
      onTimeUpdate={({ currentTarget: video }) => {
        if (Date.now() - lastSave.current >= 5000) {
          saveLectureProgress(modelKey, videoId, video);
          lastSave.current = Date.now();
        }
      }}
      onPause={({ currentTarget }) => saveLectureProgress(modelKey, videoId, currentTarget)}
      onEnded={({ currentTarget }) => saveLectureProgress(modelKey, videoId, currentTarget)}
    />
  </>;
}
