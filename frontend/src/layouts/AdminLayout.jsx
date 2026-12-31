import { useShell } from '../hooks/useShell';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/navigation/Sidebar';
import { Topbar } from '../components/navigation/Topbar';

export function AdminLayout() {
  const [open, setOpen] = useShell();
  return <div className="app-shell app-shell--admin"><Sidebar admin open={open} onClose={() => setOpen(false)} /><div className="shell-main"><Topbar admin onOpenMenu={() => setOpen(true)} /><main className="page-content"><Outlet /></main></div>{open && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}</div>;
}

