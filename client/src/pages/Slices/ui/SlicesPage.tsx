import { Link, useParams } from 'react-router-dom';
import { SlicesWidget } from '@widgets/SlicesWidget';
import style from './SlicesPage.module.scss';

export function SlicesPage() {
  const { modelKey } = useParams();
  return (
    <main className={style.page}>
      <Link to="/menu">← В меню</Link>
      <h1>Срезы</h1>
      <SlicesWidget key={modelKey} modelKey={modelKey ?? ''} />
    </main>
  );
}
