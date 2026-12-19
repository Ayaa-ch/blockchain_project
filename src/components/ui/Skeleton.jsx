import { cn } from '../../lib/cn.js';

/** Bloc de chargement (squelette) qui reprend la forme du contenu final. */
export function Skeleton({ className, rounded = 'rounded-xl' }) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative overflow-hidden bg-subtle dark:bg-navy-800/70', rounded, className)}
    >
      <span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/10" />
    </div>
  );
}

/** Squelette d'une carte de bien (marketplace, accueil). */
export function PropertyCardSkeleton({ className }) {
  return (
    <div
      className={cn('overflow-hidden rounded-3xl border border-line/60 bg-raised shadow-soft', className)}
      aria-hidden="true"
    >
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-6 w-3/4" />
        <div className="flex items-center justify-between gap-4 pt-1">
          <Skeleton className="h-8 w-28" />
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
      className={cn('rounded-3xl border border-line/60 bg-raised p-5 shadow-soft', className)}
      aria-hidden="true"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-11 w-11 rounded-2xl" />
      </div>
    </div>
  );
}

export default Skeleton;
