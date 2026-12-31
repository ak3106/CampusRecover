
import { Bell, Menu, Search, ChevronDown } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUnreadCount } from "../../hooks/useUnreadCount";
import { useAuth } from "../../hooks/useAuth";

export function Topbar({ onOpenMenu, admin = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const isMac = /Mac/.test(navigator.platform);

  useEffect(() => {
    if (admin) return undefined;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate("/items");
        setTimeout(() => document.querySelector(".page-content input")?.focus(), 100);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [admin, navigate]);

  return (
    <header className="topbar">
      <button
        className="icon-btn mobile-menu"
        onClick={onOpenMenu}
        aria-label="Open menu"
      >
        <Menu size={21} />
      </button>

      <div className="topbar__context">
        <span>{admin ? "Admin console" : "CampusRecover"}</span>
        <small>
          {admin
            ? "Operations & oversight"
            : "Renaissance University · Indore"}
        </small>
      </div>

      <div className="topbar__actions">
        {!admin && (
          <Link to="/items" className="topbar-search">
            <Search size={17} />
            <span>Search reports</span>
            <kbd>{isMac ? "⌘ K" : "Ctrl K"}</kbd>
          </Link>
        )}

        <Link
          to="/notifications"
          className="icon-btn notification-btn"
          aria-label="Notifications"
        >
          <Bell size={19} />
          {unread > 0 && <i />}
        </Link>

        <Link to="/profile" className="topbar-user">
          <span className="avatar">
            {user?.name
              ?.split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </span>

          <span className="topbar-user__name">
            {user?.name?.split(" ")[0] || "Member"}
          </span>

          <ChevronDown size={15} />
        </Link>
      </div>
    </header>
  );
}
