import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Skeleton } from './Skeleton';

export function StatCard({
  label,
  value,
  description,
  changePercent,
  icon: Icon,
  loading = false,
}) {
  if (loading) {
    return (
      <article className="stat-card" aria-busy="true">
        <div className="stat-card__top">
          <Skeleton width="55%" height={14} />
          <Skeleton width={34} height={34} />
        </div>
        <Skeleton width="42%" height={28} />
        <div className="stat-card__footer">
          <Skeleton width="78%" height={12} />
          <Skeleton width="48%" height={12} />
        </div>
      </article>
    );
  }

  const numericChange = Number(changePercent || 0);
  const trendClass =
    numericChange > 0
      ? 'stat-card__delta--up'
      : numericChange < 0
        ? 'stat-card__delta--down'
        : 'stat-card__delta--flat';
  const formattedDelta =
    numericChange > 0
      ? `+${numericChange.toFixed(1)}%`
      : `${numericChange.toFixed(1)}%`;

  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {Icon && (
          <span className="stat-card__icon" aria-hidden="true">
            <Icon size={17} />
          </span>
        )}
      </div>

      <div className="stat-card__value tabular-nums">{value}</div>

      <div className="stat-card__footer">
        <span className="stat-card__desc">{description}</span>
        <span className={`stat-card__delta tabular-nums ${trendClass}`}>
          {numericChange > 0 ? (
            <ArrowUpRight size={14} aria-hidden="true" />
          ) : numericChange < 0 ? (
            <ArrowDownRight size={14} aria-hidden="true" />
          ) : (
            <Minus size={14} aria-hidden="true" />
          )}
          <span>{formattedDelta} vs previous period</span>
        </span>
      </div>
    </article>
  );
}
