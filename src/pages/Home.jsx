import {
  ArrowRight,
  Check,
  CheckCircle2,
  HandCoins,
  LockKeyhole,
  PieChart,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useProperties } from '@/hooks/useProperties.js';
import { Button } from '@/components/ui/Button.jsx';
import { Accordion } from '@/components/ui/Accordion.jsx';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber.jsx';
import { Reveal } from '@/components/ui/Reveal.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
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

const KEY_FIGURES = [
  { value: 6, decimals: 0, label: 'biens d’exception sélectionnés', hint: 'Villa, bureaux, commerce, riad…' },
  { value: 2474, decimals: 0, label: 'parts encore disponibles', hint: 'Dès 150 rUSD la part' },
  { value: 6.8, decimals: 1, suffix: '\u202F%', label: 'rendement indicatif moyen', hint: 'Selon les biens du catalogue' },
  { value: 2.4, decimals: 1, suffix: ' M', label: 'rUSD de biens valorisés', hint: 'Capitalisation du catalogue' },
];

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
    title: 'Une part dès 150 rUSD',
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

const TESTIMONIALS = [
  {
    quote:
      'Enfin la possibilité d’investir dans de beaux immeubles sans acheter tout un appartement. L’interface est limpide et je vois exactement ce que je perçois.',
    name: 'Camille R.',
    role: 'Ingénieure, Lyon',
    initials: 'CR',
  },
  {
    quote:
      'J’ai commencé avec quelques parts pour tester, puis j’ai diversifié sur trois biens. La réclamation des loyers se fait en deux clics.',
    name: 'Karim B.',
    role: 'Chef de projet, Paris',
    initials: 'KB',
  },
  {
    quote:
      'Ce qui me plaît, c’est la transparence : chaque distribution a son hash de transaction consultable. On sait d’où vient chaque loyer.',
    name: 'Élodie M.',
    role: 'Pharmacienne, Bordeaux',
    initials: 'ÉM',
  },
];

const FAQ_ITEMS = [
  {
    id: 'fractionne',
    question: "Qu'est-ce que l'investissement immobilier fractionné ?",
    answer:
      'Un bien est découpé en parts numériques. Vous achetez le nombre de parts de votre choix et devenez copropriétaire économique du bien : les loyers perçus sont répartis au prorata de vos parts.',
  },
  {
    id: 'minimum',
    question: 'Quel est le montant minimum pour investir ?',
    answer:
      'Dès 150 rUSD, soit une part complète d’un des biens du catalogue. Le prix par part dépend du bien et est affiché sur chaque fiche.',
  },
  {
    id: 'loyers',
    question: 'Comment sont versés les loyers ?',
    answer:
      'Lorsqu’un bien génère des revenus, une distribution est déposée par l’administrateur. Vous pouvez réclamer votre part depuis votre tableau de bord ou le détail du bien : les montants arrivent directement dans votre wallet.',
  },
  {
    id: 'revente',
    question: 'Puis-je revendre mes parts ?',
    answer:
      'Oui : vos parts sont des actifs de votre wallet et peuvent circuler sur le marché secondaire prévu par la plateforme. Les conditions de liquidité sont précisées sur chaque fiche.',
  },
  {
    id: 'risques',
    question: 'Quels sont les risques ?',
    answer:
      'Comme tout investissement immobilier, la valeur des parts peut baisser (vacance locative, travaux, marché). Les revenus ne sont pas garantis. N’investissez qu’une somme que vous pouvez immobiliser et diversifiez vos placements.',
  },
  {
    id: 'frais',
    question: 'Quels frais s’appliquent ?',
    answer:
      'Les frais de plateforme et de gestion sont affichés avant chaque transaction. Aucun frais caché : le total à payer est visible dans le panneau d’achat avant confirmation.',
  },
];

/** Aperçu décoratif du produit affiché dans le hero (HTML/CSS, aucune donnée réelle). */
function HeroPreview() {
  const bars = [42, 58, 47, 70, 62, 86, 74];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="relative rounded-3xl border border-white/15 bg-white/10 p-5 shadow-float backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-emerald-500 text-navy-950">
              <Wallet className="h-4 w-4" />
            </span>
            Portefeuille Valorim
          </div>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-2xs font-semibold text-white/90">
            Aperçu
          </span>
        </div>

        <div className="mt-5">
          <p className="text-2xs uppercase tracking-[0.16em] text-white/60">Patrimoine estimé</p>
          <p className="mt-1 font-display text-3xl font-semibold text-white">48 250 rUSD</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-emerald-300">
            <TrendingUp className="h-3.5 w-3.5" /> +6,8 % cette année
          </p>
        </div>

        <div className="mt-5 flex h-24 items-end gap-2 rounded-xl bg-navy-950/40 p-3">
          {bars.map((height, index) => (
            <div
              key={index}
              className="flex-1 animate-bar-grow rounded-t-md bg-gradient-to-t from-brand-emerald-600/50 to-brand-emerald-400"
              style={{ height: `${height}%`, animationDelay: `${index * 90}ms` }}
            />
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {[
            { name: 'Villa Azur', value: 78 },
            { name: 'Horizon Business Center', value: 94 },
            { name: 'Riad Al Andalous', value: 64 },
          ].map((row) => (
            <div key={row.name}>
              <div className="flex items-center justify-between text-xs text-white/80">
                <span className="truncate">{row.name}</span>
                <span className="tabular-nums">{row.value} %</span>
              </div>
              <ProgressBar value={row.value} size="sm" tone="emerald" className="mt-1" />
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -left-5 top-16 hidden animate-float items-center gap-2 rounded-xl border border-white/20 bg-white/95 px-3 py-2 text-xs font-semibold text-navy-900 shadow-card sm:flex">
        <CheckCircle2 className="h-4 w-4 text-brand-emerald-600" />
        Loyers versés
      </div>
      <div className="absolute -right-4 bottom-10 hidden animate-float-slow items-center gap-2 rounded-xl border border-white/20 bg-navy-950/90 px-3 py-2 text-xs font-semibold text-white shadow-card backdrop-blur-sm sm:flex">
        <Sparkles className="h-4 w-4 text-brand-gold-300" />
        Rendement 6,8 %
      </div>
    </div>
  );
}

/** Page d'accueil publique : hero, chiffres clés, biens à la une, fonctionnement, engagements, avis et FAQ. */
export function Home() {
  const { data, isLoading, error, refetch } = useProperties();
  const featured = (Array.isArray(data) ? data : []).slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy-950 text-white">
        <SafeImage
          src="/images/hero-city.jpg"
          alt=""
          eager
          className="absolute inset-0 -z-20 h-full w-full"
          imgClassName="animate-hero-pan object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" aria-hidden="true" />
        <div className="container-page grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-emerald-300" aria-hidden="true" />
              Immobilier fractionné sur Ethereum
            </span>
            <h1 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
              L’immobilier premium,{' '}
              <span className="text-gradient-gold">accessible dès la première part.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-100 sm:text-lg">
              Valorim ouvre les plus beaux biens à tous : investissez dès 150 rUSD, percevez vos
              loyers directement dans votre wallet et suivez votre patrimoine en toute
              transparence.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button to="/marketplace" variant="gold" size="lg" rightIcon={ArrowRight}>
                Découvrir les biens
              </Button>
              <Button href="/#comment-ca-marche" variant="outline-light" size="lg">
                Comment ça marche
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy-100">
              {['Transactions on-chain vérifiables', 'Dès 150 rUSD la part', 'Compatible MetaMask'].map(
                (point) => (
                  <li key={point} className="inline-flex items-center gap-2">
                    <Check className="h-4 w-4 text-brand-emerald-300" aria-hidden="true" />
                    {point}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className="hidden md:block">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* Chiffres clés */}
      <section aria-label="La plateforme en chiffres" className="border-b border-line bg-raised">
        <div className="container-page grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-4">
          {KEY_FIGURES.map((figure, index) => (
            <Reveal key={figure.label} delay={index * 80} className="text-center lg:text-left">
              <p className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                <AnimatedNumber
                  value={figure.value}
                  decimals={figure.decimals}
                  suffix={figure.suffix || ''}
                />
              </p>
              <p className="mt-1 text-sm font-medium text-ink">{figure.label}</p>
              <p className="mt-0.5 text-xs text-ink-subtle">{figure.hint}</p>
            </Reveal>
          ))}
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
          <Reveal className="relative order-1">
            <div className="overflow-hidden rounded-3xl border border-line shadow-card">
              <SafeImage
                src="/images/home-architecture.jpg"
                alt="Façade d’un immeuble haussmannien au coucher du soleil"
                className="aspect-[4/5] w-full"
              />
            </div>
            <div className="absolute -bottom-5 left-4 right-4 rounded-2xl border border-line bg-raised p-4 shadow-float sm:left-6 sm:right-auto sm:w-64">
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                Rendement indicatif moyen
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-ink">6,8 %</p>
              <p className="mt-0.5 text-xs text-ink-muted">sur l’ensemble du catalogue</p>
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
                      <h3 className="text-sm font-semibold text-ink">{commitment.title}</h3>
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

      {/* Témoignages */}
      <section aria-labelledby="testimonials-title" className="bg-navy-950 py-14 text-white sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center text-brand-gold-300">Ils investissent avec Valorim</p>
            <h2 id="testimonials-title" className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Des investisseurs de tous horizons
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={index * 90}>
                <figure className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm">
                  <div className="flex gap-0.5 text-brand-gold-300" aria-label="Note de 5 sur 5">
                    {Array.from({ length: 5 }).map((_, star) => (
                      <Star key={star} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-navy-100">
                    « {testimonial.quote} »
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-emerald-500 font-display text-sm font-semibold text-navy-950">
                      {testimonial.initials}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-white">{testimonial.name}</span>
                      <span className="block text-xs text-navy-200">{testimonial.role}</span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-navy-300">
            Témoignages fictifs présentés à des fins de démonstration.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 py-14 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
          <div>
            <p className="eyebrow">Questions fréquentes</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Tout ce qu’il faut savoir avant d’investir
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Une question qui n’est pas ici ? Écrivez-nous, nous répondons sous 24 h ouvrées.
            </p>
            <div className="mt-6">
              <Button href="mailto:bonjour@valorim.example" variant="secondary" rightIcon={ArrowRight}>
                Contacter l’équipe
              </Button>
            </div>
          </div>
          <Accordion items={FAQ_ITEMS} idPrefix="home-faq" />
        </div>
      </section>

      {/* CTA final */}
      <section className="pb-14 sm:pb-20">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-navy-950 px-6 py-12 text-center text-white shadow-float sm:px-12 sm:py-16">
            <div className="absolute inset-0 bg-grid-soft bg-grid opacity-25" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                <Sparkles className="h-3.5 w-3.5 text-brand-gold-300" aria-hidden="true" />
                Rejoignez Valorim
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Votre premier investissement immobilier commence ici.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-navy-100 sm:text-base">
                Dès 150 rUSD, sans crédit ni apport colossal. Connectez votre wallet et
                choisissez le bien qui vous ressemble.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Button to="/marketplace" variant="gold" size="lg" rightIcon={ArrowRight}>
                  Investir maintenant
                </Button>
                <Button to="/dashboard" variant="outline-light" size="lg">
                  Voir mon tableau de bord
                </Button>
              </div>
              <p className="mt-5 text-xs text-navy-300">
                Investir comporte un risque de perte en capital. Les performances passées ne
                préjugent pas des performances futures.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;




