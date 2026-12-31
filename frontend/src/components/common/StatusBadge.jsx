const toneMap = {
  LOST: 'badge--lost', FOUND: 'badge--found', OPEN: 'badge--open', RETURNED: 'badge--returned', CLOSED: 'badge--neutral',
  PENDING: 'badge--pending', UNDER_REVIEW: 'badge--review', APPROVED: 'badge--approved', REJECTED: 'badge--rejected', CANCELLED: 'badge--neutral',
};

export function StatusBadge({ value, label }) {
  const text = label || String(value || '').replaceAll('_', ' ');
  return <span className={`status-badge ${toneMap[value] || 'badge--neutral'}`}>{text}</span>;
}

