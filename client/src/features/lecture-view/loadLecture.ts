import type { LoaderFunctionArgs } from 'react-router-dom';
import { Api } from '@shared/api/instance';

export async function loadLecture({ params }: LoaderFunctionArgs) {
  const { modelKey = '', videoId = '' } = params;
  try {
    const videos = await Api.files.videos(modelKey);
    const index = videos.findIndex(video => String(video.id) === videoId);
    if (!videos.length) {
      await Api.files.info(modelKey);
      return { message: 'Нет видео' };
    }
    if (index < 0) return { message: 'Лекция не найдена' };
    const url = videos[index].url;
    if (!url) return { message: 'Нет видео' };
    return { modelKey, videoId, url, title: `Лекция ${index + 1}` };
  } catch (error) {
    const missing = error && typeof error === 'object' && 'status' in error && error.status === 404;
    return { message: missing ? 'Лекция не найдена' : 'Не удалось загрузить лекцию' };
  }
}

