import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ClipboardList, HandCoins, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck, User, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { useAuth } from '../../hooks/useAuth';
import { useUnreadCount } from '../../hooks/useUnreadCount';
import '../../styles/island-nav.css';

const tabs = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/items', label: 'Explore items', icon: Search },
  { to: '/my-reports', label: 'My reports', icon: ClipboardList },
  { to: '/my-claims', label: 'My claims', icon: HandCoins },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];
const roleNames = { ADMIN: 'Administrator', STAFF: 'Faculty / Staff' };

export function IslandNav() {
  const { user, logout } = useAuth();
  const unread = useUnreadCount();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const ref = useRef(null);
  // A menu belongs to the page it was opened on, so navigating closes it.
  const [menu, setMenu] = useState({ name: null, path: pathname });
  const open = menu.path === pathname ? menu.name : null;
  const close = useCallback(() => setMenu({ name: null, path: pathname }), [pathname]);
  const toggle = (name) => setMenu({ name: open === name ? null : name, path: pathname });

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate('/items');
        setTimeout(() => document.querySelector('.page-content input')?.focus(), 100);
      }
    };
    const onPointer = (e) => !ref.current?.contains(e.target) && close();
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [close, navigate]);

  const initials = user?.name?.split(' ').map((p) => p[0]).join('').slice(0, 2);
  const links = tabs.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} onClick={close} className="island__tab">
      <Icon size={16} />
      <span>{label}</span>
      {to === '/notifications' && unread > 0 && <b className="island__count">{unread}</b>}
    </NavLink>
  ));

  return (
    <header className="island-wrap" ref={ref}>
      <div className="island">
        <button className="island__icon island__menu" onClick={() => toggle('tabs')} aria-label="Menu" aria-expanded={open === 'tabs'}>
          {open === 'tabs' ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link to="/dashboard" className="island__brand" onClick={close}>
          <BrandMark compact />
          <span>CampusRecover</span>
        </Link>
        <nav className="island__tabs" aria-label="Main">{links}</nav>
        <div className="island__actions">
          <Link to="/items" className="island__icon" aria-label="Search reports" title="Search reports (Ctrl/⌘ K)">
            <Search size={18} />
          </Link>
          <button className="island__report" onClick={() => toggle('report')} aria-expanded={open === 'report'} aria-label="Report an item">
            <Plus size={17} /><span>Report</span>
          </button>
          <button className="island__avatar" onClick={() => toggle('profile')} aria-expanded={open === 'profile'} aria-label="Account menu">
            <span className="avatar">{initials}</span>
          </button>
        </div>

        {open === 'tabs' && <nav className="island__panel island__panel--tabs" aria-label="Main">{links}</nav>}
        {open === 'report' && (
          <div className="island__panel">
            <Link to="/report/lost" onClick={close}><Search size={16} /> I lost something</Link>
            <Link to="/report/found" onClick={close}><Plus size={16} /> I found something</Link>
          </div>
        )}
        {open === 'profile' && (
          <div className="island__panel">
            <p><strong>{user?.name || 'Campus member'}</strong><small>{roleNames[user?.role] || 'Student'}</small></p>
            <Link to="/profile" onClick={close}><User size={16} /> Profile</Link>
            {user?.role === 'ADMIN' && <Link to="/admin/dashboard"><ShieldCheck size={16} /> Admin console</Link>}
            <button onClick={logout}><LogOut size={16} /> Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
