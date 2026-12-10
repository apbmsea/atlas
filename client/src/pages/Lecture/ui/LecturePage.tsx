import { Link, useLoaderData } from 'react-router-dom';
import { LecturePlayerWidget } from '@widgets/LecturePlayerWidget';
import type { loadLecture } from '@features/lecture-view';
import style from './LecturePage.module.scss';

export function LecturePage() {
  const data = useLoaderData<typeof loadLecture>();
  return <main className={style.page}>
    <Link to="/profile?section=lectures">Назад к лекциям</Link>
    <h1>{data.title ?? 'Лекция'}</h1>
    {data.url
      ? <LecturePlayerWidget key={JSON.stringify([data.modelKey, data.videoId])} modelKey={data.modelKey} videoId={data.videoId} url={data.url} />
      : <p role="status">{data.message}</p>}
  </main>;
}
