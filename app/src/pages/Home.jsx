import {
  ArrowRight,
  Building2,
  Coins,
  HandCoins,
  LockKeyhole,
  PieChart,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useProperties } from '@/hooks/useProperties.js';
import { formatEthAmount, rawToNumber } from '@/lib/format.js';
import { Button } from '@/components/ui/Button.jsx';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber.jsx';
import { Reveal } from '@/components/ui/Reveal.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { EmptyState } from '@/components/ui/EmptyState.jsx';
import { ErrorState } from '@/components/ui/ErrorState.jsx';
import { PropertyCardSkeleton } from '@/components/ui/Skeleton.jsx';
import { PropertyCard } from '@/components/business/PropertyCard.jsx';
import {
  EmptyMarketplaceIllustration,
  StepBuyIllustration,
  StepChooseIllustration,
  StepConnectIllustration,
  StepRentIllustration,
} from '@/components/illustrations/Illustrations.jsx';

/** Convertit une quantité entière (souvent une chaîne) en BigInt, 0 si invalide. */
function toBigInt(value) {
  try {
    return BigInt(value ?? 0);
  } catch {
    return 0n;
  }
}

const STEPS = [
  {
    title: 'Connectez votre wallet',
    text: 'Un wallet Ethereum suffit. Aucun compte à créer, aucune donnée personnelle à fournir.',
    illustration: StepConnectIllustration,
  },
  {
    title: 'Choisissez votre bien',
    text: 'Comparez les biens, les rendements indicatifs et les parts disponibles avant de décider.',
    illustration: StepChooseIllustration,
  },
  {
    title: 'Achetez vos parts',
    text: 'Sélectionnez la quantité, vérifiez le total puis confirmez la transaction dans votre wallet.',
    illustration: StepBuyIllustration,
  },
  {
    title: 'Percevez vos loyers',
    text: 'Les revenus locatifs sont distribués au prorata de vos parts et réclamables à tout moment.',
    illustration: StepRentIllustration,
  },
];

const COMMITMENTS = [
  {
    icon: ShieldCheck,
    title: 'Des biens sélectionnés avec rigueur',
    text: 'Chaque programme est étudié sous l’angle de l’emplacement, de la demande locative et de la qualité du bâti.',
  },
  {
    icon: PieChart,
    startingSharePrice: true,
    text: 'L’investissement immobilier devient accessible : composez un portefeuille diversifié sans frais d’entrée.',
  },
  {
    icon: HandCoins,
    title: 'Des loyers transparents',
    text: 'Chaque distribution est enregistrée on-chain : montant, parts éligibles et réclamation visibles en temps réel.',
  },
  {
    icon: LockKeyhole,
    title: 'Vos parts vous appartiennent',
    text: 'Les parts sont détenues par votre wallet, pas par la plateforme. Vous gardez le contrôle de vos actifs.',
  },
];

/** Page d'accueil publique : hero, chiffres clés, biens à la une, fonctionnement, engagements et CTA final. */
export function Home() {
  const { data, isLoading, error, refetch } = useProperties();
  const properties = Array.isArray(data) ? data : [];
  const featured = properties.slice(0, 3);

  // Chiffres clés calculés depuis les biens réellement publiés (blockchain ou démo).
  const availableTokens = properties.reduce((sum, property) => sum + toBigInt(property.availableTokens), 0n);
  const cheapestPrice = properties.reduce((min, property) => {
    const price = toBigInt(property.pricePerToken);
    return price > 0n && (min === null || price < min) ? price : min;
  }, null);
  const valuationWei = properties.reduce(
    (sum, property) => sum + toBigInt(property.totalTokens) * toBigInt(property.pricePerToken),
    0n,
  );
  const valuationEth = rawToNumber(valuationWei.toString(), 18);
  const knownYields = properties
    .map((property) => property.expectedYieldPercent)
    .filter((value) => typeof value === 'number' && Number.isFinite(value));
  const averageYield = knownYields.length > 0 ? knownYields.reduce((sum, value) => sum + value, 0) / knownYields.length : null;
  const propertyTypes = [...new Set(properties.map((property) => property.propertyType).filter(Boolean))];
  const isLoadingProperties = isLoading && !data;
  const valuationFigure =
    valuationEth >= 1_000_000
      ? { value: valuationEth / 1_000_000, decimals: 1, suffix: ' M' }
      : valuationEth >= 1_000
        ? { value: valuationEth / 1_000, decimals: 1, suffix: ' k' }
        : { value: valuationEth, decimals: valuationEth > 0 && valuationEth < 10 ? 2 : 0, suffix: '' };

  const keyFigures = [
    {
      value: properties.length,
      decimals: 0,
      label: 'biens publiés sur la marketplace',
      hint: isLoadingProperties
        ? 'Chargement des biens…'
        : propertyTypes.length > 0
          ? `${propertyTypes.slice(0, 3).join(', ')}${propertyTypes.length > 3 ? '…' : ''}`
          : 'Aucun bien publié pour le moment',
      icon: Building2,
    },
    {
      value: Number(availableTokens),
      decimals: 0,
      label: 'parts encore disponibles',
      hint: isLoadingProperties
        ? 'Chargement…'
        : cheapestPrice !== null
          ? `Dès ${formatEthAmount(cheapestPrice.toString())} la part`
          : 'Aucune part en vente pour le moment',
      icon: Coins,
    },
    {
      value: averageYield ?? 0,
      decimals: 1,
      suffix: '\u202F%',
      label: 'rendement indicatif moyen',
      hint: isLoadingProperties
        ? 'Chargement…'
        : averageYield !== null
          ? 'Moyenne des biens affichés'
          : 'Non renseigné pour ces biens',
      icon: TrendingUp,
    },
    {
      value: valuationFigure.value,
      decimals: valuationFigure.decimals,
      suffix: valuationFigure.suffix,
      label: 'ETH de biens valorisés',
      hint: isLoadingProperties ? 'Chargement…' : 'Au prix affiché des parts',
      icon: Wallet,
    },
  ];

  const heroPriceText =
    cheapestPrice !== null
      ? `investissez dès ${formatEthAmount(cheapestPrice.toString())} la part, `
      : properties.length > 0
        ? 'investissez dans les biens publiés, '
        : 'découvrez les biens publiés, ';

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-center overflow-hidden bg-navy-950 text-white lg:min-h-[calc(100svh-72px)]">
        <div className="absolute inset-0 -z-20" aria-hidden="true">
          <SafeImage
            src="/images/hero-city.jpg"
            alt=""
            eager
            className="h-full w-full"
            imgClassName="animate-hero-pan object-cover"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-hero-overlay" aria-hidden="true" />
        <div className="container-page relative z-10 py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <span className="mb-6 block h-1 w-12 rounded-full bg-brand-gold-400" aria-hidden="true" />
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
              L’immobilier premium, accessible dès la première part.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Valorim ouvre les plus beaux biens à tous : {heroPriceText}
              percevez vos loyers en MRI directement dans votre wallet et suivez votre patrimoine en toute
              transparence.
            </p>
            <div className="mt-8">
              <Button to="/marketplace" variant="gold" size="lg" rightIcon={ArrowRight}>
                Découvrir les biens
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Chiffres clés */}
      <section aria-label="La plateforme en chiffres" className="relative overflow-hidden border-b border-line bg-subtle/50">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-20 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-brand-emerald-400/10 blur-3xl" />
          <div className="absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-brand-gold-300/15 blur-3xl" />
        </div>
        <div className="container-page relative py-10 sm:py-12">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {keyFigures.map((figure, index) => {
              const Icon = figure.icon;
              return (
                <Reveal
                  key={figure.label}
                  delay={index * 80}
                  className="group relative overflow-hidden rounded-2xl border border-line/70 bg-raised p-4 shadow-soft transition-shadow duration-200 hover:shadow-card sm:p-5"
                >
                  <span
                    className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-brand-gold-400/60 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    <AnimatedNumber
                      key={data ? 'ready' : 'loading'}
                      value={figure.value}
                      decimals={figure.decimals}
                      suffix={figure.suffix || ''}
                    />
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">{figure.label}</p>
                  <p className="mt-0.5 text-xs text-ink-subtle">{figure.hint}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Biens à la une */}
      <section id="biens-a-la-une" className="scroll-mt-24 py-14 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">Sélection du moment</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Trois biens à découvrir
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                Des adresses rares, chacune avec son caractère et son rendement indicatif.
              </p>
            </div>
            <Button to="/marketplace" variant="secondary" rightIcon={ArrowRight} className="shrink-0">
              Voir tous les biens
            </Button>
          </div>

          <div className="mt-8">
            {error ? (
              <ErrorState
                compact
                title="Impossible de charger les biens"
                error={error}
                onRetry={() => refetch()}
              />
            ) : isLoading && !data ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <PropertyCardSkeleton key={index} />
                ))}
              </div>
            ) : featured.length === 0 ? (
              <EmptyState
                compact
                illustration={<EmptyMarketplaceIllustration />}
                title="Aucun bien disponible pour l’instant"
                description="La sélection est en cours de mise à jour. Revenez très bientôt."
                action={
                  <Button to="/marketplace" variant="secondary">
                    Ouvrir la marketplace
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((property) => (
                  <PropertyCard key={property.propertyId} property={property} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Comment ça marche */}
      <section
        id="comment-ca-marche"
        className="scroll-mt-24 border-y border-line bg-subtle/60 py-14 sm:py-20"
      >
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">Simple et sécurisé</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Comment ça marche ?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Quatre étapes, de votre premier wallet à vos premiers loyers.
            </p>
          </div>

          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => {
              const Illustration = step.illustration;
              return (
                <Reveal key={step.title} delay={index * 90} as="li" className="h-full">
                  <div className="flex h-full flex-col rounded-2xl border border-line bg-raised p-5 shadow-soft transition-shadow duration-200 hover:shadow-card">
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 font-display text-sm font-semibold text-white dark:bg-brand-emerald-400 dark:text-navy-950">
                        {index + 1}
                      </span>
                      <span className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                        Étape {index + 1}
                      </span>
                    </div>
                    <div className="mx-auto mt-4 w-full max-w-[190px] select-none" aria-hidden="true">
                      <Illustration />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-ink">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Engagements */}
      <section id="engagements" className="scroll-mt-24 py-14 sm:py-20">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal className="order-1">
            <div className="overflow-hidden rounded-3xl border border-line shadow-card">
              <SafeImage
                src="/images/home-architecture.jpg"
                alt="Façade d’un immeuble haussmannien au coucher du soleil"
                className="aspect-[4/5] w-full"
              />
            </div>
          </Reveal>

          <div className="order-2">
            <p className="eyebrow">Nos engagements</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Une plateforme pensée pour la confiance
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              De la sélection des biens à la distribution des loyers, chaque étape est documentée
              et vérifiable.
            </p>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2">
              {COMMITMENTS.map((commitment) => {
                const Icon = commitment.icon;
                return (
                  <li key={commitment.title} className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-emerald-50 text-brand-emerald-700 dark:bg-brand-emerald-500/10 dark:text-brand-emerald-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                {commitment.startingSharePrice
                  ? cheapestPrice !== null
                    ? `Une part dès ${formatEthAmount(cheapestPrice.toString())}`
                    : 'Des parts bientôt disponibles'
                  : commitment.title}
              </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {commitment.text}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;






