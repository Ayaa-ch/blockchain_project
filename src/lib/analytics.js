/**
 * Agrégations pures pour les visualisations du tableau de bord.
 * Aucun accès aux services : les fonctions reçoivent des distributions déjà chargées
 * (shape de `incomeService.getDistributionHistory`) et des positions du portefeuille.
 *
 * Tous les calculs d'affichage passent par `rawToNumber` (graphiques uniquement) ;
 * les montants bruts restent des chaînes d'unités minimales.
 */

import env from '../config/env.js';
import { multiplyRaw, rawToNumber } from './format.js';

/** Palette de données harmonieuse (6 couleurs). */
export const DATA_COLORS = ['#10B981', '#6366F1', '#C9A227', '#0EA5E9', '#8B5CF6', '#F59E0B'];

const MONTH_SHORT = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

const monthKeyOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const dayKeyOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const shortMonth = (date) => MONTH_SHORT.format(date).replace('.', '');

/** Mois consécutifs (du plus ancien au plus récent) se terminant au mois courant. */
export function buildMonthBuckets(months = 12, now = new Date()) {
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (months - 1 - index), 1);
    return {
      key: monthKeyOf(date),
      label: shortMonth(date),
      fullLabel: `${shortMonth(date)} ${date.getFullYear()}`,
      year: date.getFullYear(),
    };
  });
}

/** Montant en tokens (nombre JS) d'un montant brut, pour les graphiques. */
export const toTokenNumber = (raw) => rawToNumber(raw, env.paymentTokenDecimals);

/**
 * Revenus réclamés mensuels empilés par bien.
 * @param {Array<object>} distributions distributions enrichies (propertyId, propertyTitle…)
 * @param {{months?: number, now?: Date}} [options]
 */
export function buildMonthlyByProperty(distributions, { months = 12, now = new Date() } = {}) {
  const buckets = buildMonthBuckets(months, now).map((bucket) => ({
    ...bucket,
    total: 0,
    pending: 0,
    byProperty: {},
  }));
  const index = new Map(buckets.map((bucket, position) => [bucket.key, position]));
  const properties = new Map();

  (distributions || []).forEach((distribution) => {
    const propertyId = String(distribution.propertyId);
    if (!properties.has(propertyId)) {
      properties.set(propertyId, {
        propertyId,
        title: distribution.propertyTitle || `Bien #${propertyId}`,
        claimed: 0,
        pending: 0,
      });
    }
    const entry = properties.get(propertyId);
    const claimed = distribution.hasClaimed
      ? toTokenNumber(distribution.myClaimed || '0')
      : 0;
    const pending = toTokenNumber(distribution.myPending || '0');

    if (claimed > 0) {
      const date = new Date(distribution.claimedAt || distribution.timestamp);
      const position = index.get(monthKeyOf(date));
      if (position !== undefined) {
        buckets[position].byProperty[propertyId] =
          (buckets[position].byProperty[propertyId] || 0) + claimed;
        buckets[position].total += claimed;
        entry.claimed += claimed;
      }
    }
    if (pending > 0) {
      const position = index.get(monthKeyOf(new Date(distribution.timestamp)));
      if (position !== undefined) {
        buckets[position].pending += pending;
        entry.pending += pending;
      }
    }
  });

  buckets.forEach((bucket) => {
    bucket.total = Math.round(bucket.total * 100) / 100;
    bucket.pending = Math.round(bucket.pending * 100) / 100;
  });

  const average =
    buckets.reduce((total, bucket) => total + bucket.total, 0) / Math.max(1, buckets.length);

  return {
    buckets,
    properties: Array.from(properties.values()),
    average: Math.round(average * 100) / 100,
  };
}

/**
 * Revenus cumulés (réclamés) vs capital investi, avec point d'équilibre éventuel.
 * @param {Array<object>} distributions
 * @param {string} investedRaw valeur du portefeuille en unités minimales
 */
export function buildCumulativeReturn(distributions, investedRaw) {
  const invested = toTokenNumber(investedRaw || '0');
  const buckets = buildMonthBuckets(12).map((bucket) => ({ ...bucket, claimed: 0 }));
  const index = new Map(buckets.map((bucket, position) => [bucket.key, position]));

  (distributions || []).forEach((distribution) => {
    if (!distribution.hasClaimed) return;
    const amount = toTokenNumber(distribution.myClaimed || '0');
    if (amount <= 0) return;
    const date = new Date(distribution.claimedAt || distribution.timestamp);
    const position = index.get(monthKeyOf(date));
    if (position !== undefined) buckets[position].claimed += amount;
  });

  let cumulative = 0;
  const points = buckets.map((bucket) => {
    cumulative += bucket.claimed;
    const rounded = Math.round(cumulative * 100) / 100;
    return {
      key: bucket.key,
      label: bucket.label,
      fullLabel: bucket.fullLabel,
      cumulative: rounded,
      invested,
      roiPercent: invested > 0 ? (rounded / invested) * 100 : 0,
    };
  });

  const breakEven = points.find((point) => point.cumulative >= invested && invested > 0) || null;

  return {
    points,
    invested,
    breakEven,
    totalClaimed: Math.round(cumulative * 100) / 100,
    roiPercent: invested > 0 ? (cumulative / invested) * 100 : 0,
  };
}

/**
 * Calendrier de chaleur (style contributions GitHub) sur N mois :
 * intensité = montant reçu (réclamé) par jour.
 */
export function buildDistributionHeatmap(distributions, { months = 12, now = new Date() } = {}) {
  const claimedByDay = new Map();
  (distributions || []).forEach((distribution) => {
    if (!distribution.hasClaimed) return;
    const amount = toTokenNumber(distribution.myClaimed || '0');
    if (amount <= 0) return;
    const date = new Date(distribution.claimedAt || distribution.timestamp);
    const key = dayKeyOf(date);
    claimedByDay.set(key, (claimedByDay.get(key) || 0) + amount);
  });

  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const startOffset = (start.getDay() + 6) % 7; // lundi = 0
  const gridStart = new Date(start);
  gridStart.setDate(start.getDate() - startOffset);

  const maxAmount = Math.max(0, ...claimedByDay.values());
  const weeks = [];
  const monthLabels = [];
  let previousMonth = null;
  const cursor = new Date(gridStart);

  while (cursor <= end) {
    const week = [];
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(cursor);
      if (date > end) {
        week.push(null);
      } else {
        const key = dayKeyOf(date);
        const amount = claimedByDay.get(key) || 0;
        const level =
          amount <= 0
            ? 0
            : Math.min(4, 1 + Math.floor((amount / Math.max(maxAmount, 1)) * 3.999));
        week.push({
          key,
          date: date.toISOString(),
          label: `${date.getDate()} ${shortMonth(date)} ${date.getFullYear()}`,
          amount: Math.round(amount * 100) / 100,
          level,
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    const firstOfWeek = week.find(Boolean);
    if (firstOfWeek) {
      const month = new Date(firstOfWeek.date).getMonth();
      if (month !== previousMonth) {
        monthLabels.push({
          label: shortMonth(new Date(firstOfWeek.date)),
          weekIndex: weeks.length,
        });
        previousMonth = month;
      }
    }
    weeks.push(week);
  }

  return { weeks, monthLabels, maxAmount, hasData: maxAmount > 0 };
}

/** Rendements indicatifs des biens détenus, classés (pour les barres horizontales). */
export function buildYieldComparison(holdings) {
  return (holdings || [])
    .map((holding, index) => ({
      propertyId: String(holding.property.propertyId),
      title: holding.property.title,
      value: Number(holding.property.expectedYieldPercent) || 0,
      color: DATA_COLORS[index % DATA_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value);
}

/** Moyenne des rendements indicatifs d'une liste de biens. */
export function averageYield(properties) {
  const values = (properties || [])
    .map((property) => Number(property.expectedYieldPercent))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/** Anneaux radiaux : pourcentage de chaque bien détenu par l'investisseur. */
export function buildOwnershipRings(holdings) {
  return (holdings || []).map((holding, index) => ({
    propertyId: String(holding.property.propertyId),
    title: holding.property.title,
    percent: Number(holding.ownershipPercent) || 0,
    color: DATA_COLORS[index % DATA_COLORS.length],
  }));
}

/** Revenu mensuel estimé (loyers) d'une position, en nombre JS. */
const monthlyIncomeOf = (holding) => {
  const value = toTokenNumber(multiplyRaw(holding.property.pricePerToken, holding.balance));
  const yieldPercent = Number(holding.property.expectedYieldPercent) || 0;
  return (value * yieldPercent) / 100 / 12;
};

/** Projection des 6 prochains mois (étiquetée « estimation » dans l'UI). */
export function buildUpcomingIncome(holdings, { months = 6, now = new Date() } = {}) {
  const monthly = (holdings || []).reduce((total, holding) => total + monthlyIncomeOf(holding), 0);
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() + index + 1, 1);
    return {
      key: monthKeyOf(date),
      label: shortMonth(date),
      fullLabel: `${shortMonth(date)} ${date.getFullYear()}`,
      amount: Math.round(monthly * 100) / 100,
    };
  });
}

/** Revenus réclamés sur les N derniers jours (nombre JS). */
export function sumClaimedSince(distributions, days = 30, now = new Date()) {
  const threshold = now.getTime() - days * 24 * 3600 * 1000;
  return (distributions || []).reduce((total, distribution) => {
    if (!distribution.hasClaimed) return total;
    const date = new Date(distribution.claimedAt || distribution.timestamp).getTime();
    if (!Number.isFinite(date) || date < threshold) return total;
    return total + toTokenNumber(distribution.myClaimed || '0');
  }, 0);
}

