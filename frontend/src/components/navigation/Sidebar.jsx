import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  ClipboardList,
  Bell,
  ShieldCheck,
  X,
  LogOut,
  ChevronRight,
  BarChart3,
  Users,
  MapPinned,
  HandCoins,
  FileClock,
  PackageCheck,
} from "lucide-react";
import { BrandMark } from "../common/BrandMark";
import { useUnreadCount } from "../../hooks/useUnreadCount";
import { useAuth } from "../../hooks/useAuth";

const userLinks = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/items", label: "Explore items", icon: Search },
  { to: "/my-reports", label: "My reports", icon: ClipboardList },
  { to: "/my-claims", label: "My claims", icon: HandCoins },
  { to: "/notifications", label: "Notifications", icon: Bell },
];
const adminLinks = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/items", label: "Item moderation", icon: PackageCheck },
  { to: "/admin/claims", label: "Claim review", icon: HandCoins },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/locations", label: "Locations", icon: MapPinned },
  { to: "/admin/handovers", label: "Handovers", icon: ShieldCheck },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/audit-logs", label: "Audit logs", icon: FileClock },
];

export function Sidebar({ admin = false, open, onClose }) {
  const { user, logout } = useAuth();
  const unread = useUnreadCount();
  const links = admin ? adminLinks : userLinks;
  return (
    <aside className={`sidebar ${open ? "sidebar--open" : ""}`}>
      <div className="sidebar__top">
        <Link
          to={admin ? "/admin/dashboard" : "/dashboard"}
          className="sidebar__brand"
        >
          <BrandMark compact />
          <span>CampusRecover</span>
        </Link>
        <button
          className="icon-btn sidebar__close"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>
      <div className="sidebar__label">
        {admin ? "Administration" : "Your space"}
      </div>
      <nav className="sidebar__nav">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "sidebar-link--active" : ""}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
            {label === "Notifications" && unread > 0 && <span className="nav-count">{unread}</span>}
          </NavLink>
        ))}
      </nav>
      {!admin && (
        <div className="sidebar__report">
          <div className="report-spark">✦</div>
          <p>
            <strong>Found something?</strong>
            <br />
            Help it find its way home.
          </p>
          <Link to="/report/found">
            Report found item <ChevronRight size={15} />
          </Link>
        </div>
      )}
      <div className="sidebar__footer">
        <Link to="/profile" className="profile-mini">
          <span className="avatar avatar--small">
            {user?.name
              ?.split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </span>
          <span>
            <strong>{user?.name || "Campus member"}</strong>
            <small>
              {user?.role === "ADMIN"
                ? "Administrator"
                : user?.role === "STAFF"
                  ? "Faculty / Staff"
                  : "Student"}
            </small>
          </span>
          <ChevronRight size={16} />
        </Link>
        <button className="sidebar-logout" onClick={logout}>
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  );
}
