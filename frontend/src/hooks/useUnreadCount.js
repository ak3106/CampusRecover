import { useQuery } from '@tanstack/react-query';
import { services } from '../services';

export function useUnreadCount() {
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => services.notifications.list() });
  return data?.notifications?.filter((n) => !n.isRead).length ?? 0;
}
