import { ArrowRight, GitCompareArrows, X } from 'lucide-react';
import { formatEthAmount, formatNumber, formatPercent, ratioPercent } from '@/services';
import { Modal } from '@/components/ui/Modal.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { Badge } from '@/components/ui/Badge.jsx';
import { ProgressBar } from '@/components/ui/ProgressBar.jsx';
import { SafeImage } from '@/components/ui/SafeImage.jsx';

/**
 * Modale de comparaison côte à côte de 2 à 3 biens.
 */
export function PropertyComparator({ properties = [], selectedIds = [], open, onClose, onRemove }) {
  const selected = selectedIds
    .map((id) => properties.find((property) => property.propertyId === String(id)))
    .filter(Boolean);

  const rows = [
    {
      key: 'type',
      label: 'Type de bien',
      render: (property) => property.propertyType || '—',
    },
    {
      key: 'location',
      label: 'Localisation',
      render: (property) => property.location,
    },
    {
      key: 'price',
      label: 'Prix par part',
      render: (property) => <span className="font-semibold text-ink">{formatEthAmount(property.pricePerToken)}</span>,
    },
    {
      key: 'yield',
      label: 'Rendement indicatif',
      render: (property) =>
        property.expectedYieldPercent ? (
          <Badge variant="gold" size="sm">{formatPercent(property.expectedYieldPercent)}</Badge>
        ) : (
          '—'
        ),
    },
    {
      key: 'funding',
      label: 'Financement',
      render: (property) => {
        const percent = ratioPercent(property.soldTokens, property.totalTokens);
        return (
          <div>
            <p className="amount text-xs font-semibold text-ink">{formatPercent(percent, 0)} financé</p>
            <ProgressBar value={percent} size="sm" className="mt-1.5" label="Financement" />
          </div>
        );
      },
    },
    {
      key: 'available',
      label: 'Parts restantes',
      render: (property) => (
        <span className="amount">{formatNumber(Number(property.availableTokens))} / {formatNumber(Number(property.totalTokens))}</span>
      ),
    },
    {
      key: 'value',
      label: 'Valorisation totale',
      render: (property) => {
        try {
          return <span className="font-semibold text-ink">{formatEthAmount((BigInt(property.pricePerToken) * BigInt(property.totalTokens)).toString())}</span>;
        } catch {
          return '—';
        }
      },
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Comparateur de biens"
      description="Comparez jusqu'à 3 biens côte à côte pour choisir sereinement."
      footer={
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      {selected.length < 2 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-indigo-50 text-brand-indigo-600 dark:bg-brand-indigo-500/10 dark:text-brand-indigo-300">
            <GitCompareArrows className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-lg font-bold text-ink">Sélectionnez au moins 2 biens</p>
          <p className="mt-1 max-w-sm text-sm text-ink-muted">
            Utilisez le bouton « Comparer » sur les cartes de la marketplace (3 biens maximum).
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <caption className="sr-only">Comparaison des biens sélectionnés</caption>
            <thead>
              <tr>
                <th scope="col" className="w-36 px-2 py-3 text-left text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  Critère
                </th>
                {selected.map((property) => (
                  <th key={property.propertyId} scope="col" className="min-w-[170px] px-2 py-3 align-top">
                    <div className="relative text-left">
                      <SafeImage src={property.imageUrl} alt="" className="aspect-[16/9] w-full rounded-xl" />
                      <button
                        type="button"
                        onClick={() => onRemove?.(property.propertyId)}
                        aria-label={`Retirer ${property.title} du comparateur`}
                        className="absolute right-1.5 top-1.5 rounded-full bg-navy-950/70 p-1 text-white backdrop-blur-sm transition-colors hover:bg-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <p className="mt-2 font-display text-sm font-bold leading-snug text-ink">{property.title}</p>
                      <Button to={`/properties/${property.propertyId}`} variant="link" size="xs" rightIcon={ArrowRight} className="mt-0.5">
                        Voir la fiche
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.key} className={index % 2 === 0 ? 'bg-subtle/40' : ''}>
                  <th scope="row" className="rounded-l-xl px-2 py-3 text-left text-xs font-semibold text-ink-muted">
                    {row.label}
                  </th>
                  {selected.map((property) => (
                    <td key={property.propertyId} className="px-2 py-3 text-sm text-ink">
                      {row.render(property)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export default PropertyComparator;
