import { formatPercent } from '@/services';
import { Skeleton } from '@/components/ui/Skeleton.jsx';

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Anneaux radiaux : pourcentage de chaque bien détenu par l'investisseur.
 */
export function OwnershipRings({ data = [], isLoading = false, className }) {
  if (isLoading) {
    return (
      <div className={className}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <p className="flex h-[180px] items-center justify-center rounded-2xl border border-dashed border-line/70 bg-subtle/30 px-6 text-center text-sm text-ink-muted">
        Aucune détention à afficher.
      </p>
    );
  }

  return (
    <ul className={className ? `${className} grid grid-cols-2 gap-3 sm:grid-cols-3` : 'grid grid-cols-2 gap-3 sm:grid-cols-3'}>
      {data.map((item) => {
        const clamped = Math.max(0, Math.min(100, item.percent));
        const dash = (clamped / 100) * CIRCUMFERENCE;
        return (
          <li
            key={item.propertyId}
            className="flex flex-col items-center rounded-2xl border border-line/60 bg-subtle/30 p-3 text-center"
          >
            <svg viewBox="0 0 88 88" className="h-20 w-20" role="img" aria-label={`${item.title} : ${formatPercent(clamped, 2)} détenu`}>
              <circle cx="44" cy="44" r={RADIUS} fill="none" stroke="rgb(var(--line))" strokeWidth="7" />
              <circle
                cx="44"
                cy="44"
                r={RADIUS}
                fill="none"
                stroke={item.color}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
                transform="rotate(-90 44 44)"
                style={{ transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
              <text
                x="44"
                y="47"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="rgb(var(--ink))"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatPercent(clamped, 2)}
              </text>
            </svg>
            <p className="mt-1 line-clamp-2 w-full text-2xs font-medium leading-snug text-ink-muted" title={item.title}>
              {item.title}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default OwnershipRings;
