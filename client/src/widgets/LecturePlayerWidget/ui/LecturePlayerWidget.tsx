import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'atlas-ui-kit';
import { readLectureProgress, saveLectureProgress } from '@shared/utils/lectureProgress';
import style from './LecturePlayerWidget.module.scss';

export type LecturePlayerWidgetProps = {
  modelKey: string;
  videoId: string;
  url: string;
};

export function LecturePlayerWidget({ modelKey, videoId, url }: LecturePlayerWidgetProps) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSave = useRef(0);
  const progress = useRef<ReturnType<typeof readLectureProgress>>(null);
  const metadataLoaded = useRef(false);
  const restored = useRef(false);
  const completedAtStart = useRef(false);

  const savePosition = useCallback((video: HTMLVideoElement) => {
    if (!restored.current || !Number.isFinite(video.duration) || video.duration <= 0 ||
      !Number.isFinite(video.currentTime)) return;

    // Завершённая лекция открывается с начала, но сохраняет 100% до повторного просмотра.
    const time = completedAtStart.current && video.currentTime === 0
      ? progress.current?.time ?? 0
      : video.currentTime;
    if (video.currentTime > 0) completedAtStart.current = false;
    const position = { time: Math.min(video.duration, Math.max(0, time)), duration: video.duration };
    progress.current = position;
    saveLectureProgress(modelKey, videoId, { currentTime: position.time, duration: position.duration });
    lastSave.current = Date.now();
  }, [modelKey, videoId]);

  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const save = () => savePosition(video);
    window.addEventListener('pagehide', save);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
    };
  }, [savePosition]);

  function restorePosition(video: HTMLVideoElement) {
    if (restored.current || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const saved = progress.current ?? readLectureProgress(modelKey, videoId);
    if (saved) {
      const time = Math.min(saved.time, video.duration);
      completedAtStart.current = time === video.duration;
      video.currentTime = completedAtStart.current ? 0 : time;
      progress.current = { time, duration: video.duration };
    }
    restored.current = true;
    if (saved && saved.duration !== video.duration) savePosition(video);
  }

  function durationChanged(video: HTMLVideoElement) {
    if (!metadataLoaded.current) return;
    if (!restored.current) {
      restorePosition(video);
      return;
    }
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    if (completedAtStart.current && progress.current && progress.current.time < video.duration) {
      completedAtStart.current = false;
      video.currentTime = progress.current.time;
    }
    savePosition(video);
  }

  function retry() {
    const video = videoRef.current;
    if (!video) return;
    restored.current = false;
    metadataLoaded.current = false;
    lastSave.current = 0;
    setState('loading');
    video.load();
  }

  return <>
    {state === 'loading' && <p role="status">Загружаем видео…</p>}
    {state === 'error' && (
      <div className={style.error}>
        <p role="alert">Ошибка воспроизведения</p>
        <Button variant="secondary" onClick={retry}>Повторить загрузку</Button>
      </div>
    )}
    <video ref={videoRef} className={style.player} aria-label="Видео лекции" controls preload="metadata" src={url}
      onLoadedMetadata={({ currentTarget: video }) => {
        metadataLoaded.current = true;
        restorePosition(video);
        setState('ready');
      }}
      onDurationChange={({ currentTarget }) => durationChanged(currentTarget)}
      onError={({ currentTarget }) => {
        savePosition(currentTarget);
        restored.current = false;
        metadataLoaded.current = false;
        setState('error');
      }}
      onPlay={() => { completedAtStart.current = false; }}
      onTimeUpdate={({ currentTarget: video }) => {
        if (Date.now() - lastSave.current >= 5000) savePosition(video);
      }}
      onPause={({ currentTarget }) => savePosition(currentTarget)}
      onEnded={({ currentTarget }) => savePosition(currentTarget)}
    />
  </>;
}
