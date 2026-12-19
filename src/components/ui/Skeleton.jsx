import { cn } from '../../lib/cn.js';

/**
 * Bloc de chargement (squelette) — reprend la forme et les dimensions du contenu final.
 */
export function Skeleton({ className, rounded = 'rounded-lg' }) {
  return <div aria-hidden="true" className={cn('animate-pulse bg-subtle', rounded, className)} />;
}

/** Squelette d'une carte de bien (marketplace, accueil). */
export function PropertyCardSkeleton({ className }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-raised shadow-soft',
        className,
      )}
      aria-hidden="true"
    >
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-6 w-3/4" />
        <div className="flex items-center justify-between gap-4 pt-1">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

/** Squelette d'une carte de statistique (dashboard, portefeuille). */
export function StatCardSkeleton({ className }) {
  return (
    <div
      className={cn('rounded-2xl border border-line bg-raised p-5 shadow-soft', className)}
      aria-hidden="true"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
    </div>
  );
}

export default Skeleton;
