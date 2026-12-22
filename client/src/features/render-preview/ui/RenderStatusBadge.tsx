import { useDispatch, useSelector } from 'react-redux';
import { selectors } from '../selectors';
import { actions } from '../slice';
import styles from './RenderStatusBadge.module.scss';

export const RenderStatusBadge = ({ hasFrame }: { hasFrame: boolean }) => {
  const dispatch = useDispatch();
  const { connection, connected, busy } = useSelector(selectors.selectStatus);
  const offline = connection === 'reconnecting' || connection === 'closed';
  if (connected && hasFrame && !busy) return null;

  return (
    <div role="status" className={styles.badge}>
      {offline ? 'Нет связи' : busy ? 'Сервер занят' : 'Подключение…'}
      {offline && <button type="button" onClick={() => dispatch(actions.retryRequest())}>Повторить</button>}
    </div>
  );
};
