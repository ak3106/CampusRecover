export function Skeleton({ className = '' }) {
  return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

export function PageLoader() {
  return <div className="page-loader"><div className="loader-dot" /><p>Preparing your recovery space…</p></div>;
}

