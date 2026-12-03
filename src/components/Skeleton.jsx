export function Skeleton({ width = '100%', height = 16, circle = false, className = '' }) {
  const style = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <span
      className={`skeleton${circle ? ' skeleton--circle' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function SessionCheckingSkeleton() {
  return (
    <div className="state-screen" role="status" aria-live="polite" aria-label="Checking session">
      <div className="card state-card">
        <Skeleton width={48} height={48} circle />
        <Skeleton width="62%" height={22} />
        <Skeleton width="84%" height={14} />
        <Skeleton width="48%" height={14} />
      </div>
    </div>
  );
}
