import { Outlet } from 'react-router-dom';
import { IslandNav } from '../components/navigation/IslandNav';
import { useShell } from '../hooks/useShell';

export function UserLayout() {
  useShell(); // scrolls to top on page change
  return (
    <div className="user-shell">
      <IslandNav />
      <main className="page-content"><Outlet /></main>
    </div>
  );
}
