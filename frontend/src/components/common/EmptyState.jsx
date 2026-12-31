import { SearchX, Sparkles } from 'lucide-react';

export function EmptyState({ title = 'Nothing here yet', description = 'When something appears, you will see it here.', action }) {
  return <div className="empty-state"><div className="empty-state__icon"><SearchX size={24} /></div><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function DemoNotice() {
  return <div className="demo-notice"><Sparkles size={15} /><span>Demo workspace · Connect the Express API with <code>VITE_DEMO_MODE=false</code> when your database is ready.</span></div>;
}

export function DemoCredentials({ onSelect }) {
  return <div className="demo-credentials"><div className="demo-credentials__head"><Sparkles size={14} /><span>Demo accounts</span></div><div className="demo-credentials__grid"><button type="button" onClick={() => onSelect({ accountType: 'student', identifier: 'RU2025000001', password: 'CampusRecover!2026' })}><strong>Student</strong><small>RU2025000001</small></button><button type="button" onClick={() => onSelect({ accountType: 'staff', identifier: 'faculty.demo@renaissance.ac.in', password: 'CampusRecover!2026' })}><strong>Faculty / Staff</strong><small>faculty.demo@…</small></button><button type="button" onClick={() => onSelect({ accountType: 'staff', identifier: 'admin.demo@renaissance.ac.in', password: 'CampusRecover!2026' })}><strong>Administrator</strong><small>admin.demo@…</small></button></div></div>;
}

