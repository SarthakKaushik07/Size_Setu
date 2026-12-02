export type Gender = 'men' | 'women' | 'kids';
export type FitPreference = 'slim' | 'regular' | 'relaxed';
export type MeasurementKey =
  | 'chest'
  | 'waist'
  | 'hips'
  | 'shoulder'
  | 'sleeve'
  | 'inseam'
  | 'height';

export interface BodyMeasurementsCm {
  height_cm: number;
  weight_kg?: number | null;
  chest_cm: number;
  waist_cm: number;
  hips_cm: number;
  shoulder_cm: number;
  sleeve_cm: number;
  inseam_cm: number;
}

export interface SizeChartRow {
  id: string;
  brand_id: string;
  category_id: string;
  gender: Gender;
  size_label: string;
  sort_order: number;
  chest_min: number | null;
  chest_max: number | null;
  waist_min: number | null;
  waist_max: number | null;
  hips_min: number | null;
  hips_max: number | null;
  shoulder_min: number | null;
  shoulder_max: number | null;
  sleeve_min: number | null;
  sleeve_max: number | null;
  inseam_min: number | null;
  inseam_max: number | null;
  height_min: number | null;
  height_max: number | null;
}

export interface BrandInfo {
  id: string;
  name: string;
  slug: string;
  official_chart_url: string;
  is_sample_data: boolean;
  origin_country?: string | null;
}

export type CategoryWeights = Partial<Record<MeasurementKey, number>>;

export interface MeasurementBreakdownItem {
  key: MeasurementKey;
  label: string;
  userValueCm: number;
  minCm: number;
  maxCm: number;
  score: number;
  bestSizeForMeasurement: string;
  status: 'exact' | 'tight' | 'loose';
}

export interface RankedSizeScore {
  sizeLabel: string;
  sortOrder: number;
  score: number;
}

export interface BrandMatchResult {
  brandId: string;
  brandName: string;
  brandSlug: string;
  officialChartUrl: string;
  isSampleData: boolean;
  originCountry: string | null;
  bestSize: string;
  confidence: number;
  reason: string;
  betweenSizes: boolean;
  alternateSize: string | null;
  alternateConfidence: number | null;
  breakdown: MeasurementBreakdownItem[];
  rankedSizes: RankedSizeScore[];
}

const PENALTY_PER_CM: Record<MeasurementKey, number> = {
  chest: 8,
  waist: 8,
  hips: 8,
  shoulder: 10,
  sleeve: 5,
  inseam: 5,
  height: 3,
};

const MEASUREMENT_LABELS: Record<MeasurementKey, string> = {
  chest: 'Chest',
  waist: 'Waist',
  hips: 'Hips',
  shoulder: 'Shoulder',
  sleeve: 'Sleeve',
  inseam: 'Inseam',
  height: 'Height',
};

const DEFAULT_WEIGHTS: CategoryWeights = {
  chest: 0.4,
  shoulder: 0.25,
  waist: 0.2,
  sleeve: 0.15,
};

function getUserValue(m: BodyMeasurementsCm, key: MeasurementKey): number {
  switch (key) {
    case 'chest':
      return m.chest_cm;
    case 'waist':
      return m.waist_cm;
    case 'hips':
      return m.hips_cm;
    case 'shoulder':
      return m.shoulder_cm;
    case 'sleeve':
      return m.sleeve_cm;
    case 'inseam':
      return m.inseam_cm;
    case 'height':
      return m.height_cm;
  }
}

function getRange(
  row: SizeChartRow,
  key: MeasurementKey
): { min: number; max: number } | null {
  const min = row[`${key}_min`];
  const max = row[`${key}_max`];
  if (min === null || min === undefined || max === null || max === undefined) {
    return null;
  }
  return { min: Number(min), max: Number(max) };
}

/**
 * Scores a single body measurement against a chart [min, max] range in cm.
 * Returns 100 when inside [min, max], and decreases linearly outside the range.
 */
export function scoreMeasurement(
  valueCm: number,
  minCm: number,
  maxCm: number,
  key: MeasurementKey
): number {
  if (valueCm >= minCm && valueCm <= maxCm) {
    return 100;
  }
  const distance = valueCm < minCm ? minCm - valueCm : valueCm - maxCm;
  const penalty = PENALTY_PER_CM[key] ?? 7;
  const raw = 100 - distance * penalty;
  return Math.max(0, Math.round(raw * 10) / 10);
}

function findBestSizeForSingleMeasurement(
  valueCm: number,
  rows: SizeChartRow[],
  key: MeasurementKey,
  fitPreference: FitPreference
): string | null {
  let bestRow: SizeChartRow | null = null;
  let bestScore = -1;
  let bestMidDist = Infinity;

  for (const row of rows) {
    const range = getRange(row, key);
    if (!range) continue;
    const sc = scoreMeasurement(valueCm, range.min, range.max, key);
    const mid = (range.min + range.max) / 2;
    const midDist = Math.abs(valueCm - mid);

    if (sc > bestScore) {
      bestScore = sc;
      bestRow = row;
      bestMidDist = midDist;
    } else if (sc === bestScore && bestRow) {
      if (fitPreference === 'slim' && row.sort_order < bestRow.sort_order) {
        bestRow = row;
        bestMidDist = midDist;
      } else if (fitPreference === 'relaxed' && row.sort_order > bestRow.sort_order) {
        bestRow = row;
        bestMidDist = midDist;
      } else if (fitPreference === 'regular' && midDist < bestMidDist) {
        bestRow = row;
        bestMidDist = midDist;
      }
    }
  }
  return bestRow ? bestRow.size_label : null;
}

/**
 * Matches a user's measurements against a single brand's size chart rows
 * for a given category and fit preference.
 */
export function matchBrandSize(params: {
  brand: BrandInfo;
  rows: SizeChartRow[];
  measurements: BodyMeasurementsCm;
  categoryWeights?: CategoryWeights;
  fitPreference?: FitPreference;
}): BrandMatchResult | null {
  const {
    brand,
    rows,
    measurements,
    categoryWeights = DEFAULT_WEIGHTS,
    fitPreference = 'regular',
  } = params;

  if (!rows.length) {
    return null;
  }

  const orderedRows = [...rows].sort((a, b) => a.sort_order - b.sort_order);
  const weightEntries = Object.entries(categoryWeights) as Array<[MeasurementKey, number]>;
  const activeKeys: MeasurementKey[] = weightEntries
    .filter(([, w]) => typeof w === 'number' && w > 0)
    .map(([k]) => k);

  // Score every row in the chart
  const rowEvaluations = orderedRows.map((row) => {
    const perKey: Array<{
      key: MeasurementKey;
      weight: number;
      score: number;
      min: number;
      max: number;
      userVal: number;
      midDist: number;
    }> = [];

    for (const key of activeKeys) {
      const range = getRange(row, key);
      if (!range) continue;
      const userVal = getUserValue(measurements, key);
      const score = scoreMeasurement(userVal, range.min, range.max, key);
      const weight = categoryWeights[key] ?? 0.15;
      const midDist = Math.abs(userVal - (range.min + range.max) / 2);
      perKey.push({ key, weight, score, min: range.min, max: range.max, userVal, midDist });
    }

    // Fallback: if categoryWeights didn't overlap with any column on this chart row,
    // use whatever columns ARE defined on the row.
    if (perKey.length === 0) {
      const allKeys: MeasurementKey[] = [
        'chest',
        'waist',
        'hips',
        'shoulder',
        'sleeve',
        'inseam',
        'height',
      ];
      for (const key of allKeys) {
        const range = getRange(row, key);
        if (!range) continue;
        const userVal = getUserValue(measurements, key);
        const score = scoreMeasurement(userVal, range.min, range.max, key);
        const midDist = Math.abs(userVal - (range.min + range.max) / 2);
        perKey.push({ key, weight: 1, score, min: range.min, max: range.max, userVal, midDist });
      }
    }

    const totalWeight = perKey.reduce((acc, item) => acc + item.weight, 0);
    const weightedScore =
      totalWeight > 0
        ? perKey.reduce((acc, item) => acc + item.score * (item.weight / totalWeight), 0)
        : 0;
    const avgMidDist =
      perKey.length > 0
        ? perKey.reduce((acc, item) => acc + item.midDist, 0) / perKey.length
        : Infinity;

    return {
      row,
      score: Math.round(weightedScore * 10) / 10,
      avgMidDist,
      perKey,
    };
  });

  // Sort candidates by score descending, then tie-break cleanly
  const ranked = [...rowEvaluations].sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.05) {
      return b.score - a.score;
    }
    if (fitPreference === 'slim') {
      return a.row.sort_order - b.row.sort_order;
    }
    if (fitPreference === 'relaxed') {
      return b.row.sort_order - a.row.sort_order;
    }
    return a.avgMidDist - b.avgMidDist;
  });

  const top = ranked[0];
  const second = ranked[1] ?? null;

  // Determine best size per individual weighted measurement for reason clarity
  const bestPerKey = new Map<MeasurementKey, string>();
  for (const key of activeKeys) {
    const userVal = getUserValue(measurements, key);
    const bestLbl = findBestSizeForSingleMeasurement(userVal, orderedRows, key, fitPreference);
    if (bestLbl) {
      bestPerKey.set(key, bestLbl);
    }
  }

  // Detect "between two sizes" either via close scores (<= 8 pts) or differing key fits
  const distinctKeySizes = new Set(Array.from(bestPerKey.values()));
  const closeInScore =
    second !== null &&
    top.score - second.score <= 8 &&
    top.score >= 50 &&
    second.score >= 45;
  const adjacentInOrder =
    second !== null && Math.abs(top.row.sort_order - second.row.sort_order) === 1;

  const betweenSizes =
    second !== null &&
    (closeInScore || (adjacentInOrder && distinctKeySizes.size >= 2 && top.score - second.score <= 15));

  let chosen = top;
  let alternate = betweenSizes ? second : null;

  if (betweenSizes && second) {
    const smaller = top.row.sort_order <= second.row.sort_order ? top : second;
    const larger = top.row.sort_order > second.row.sort_order ? top : second;

    if (fitPreference === 'slim') {
      chosen = smaller;
      alternate = larger;
    } else if (fitPreference === 'relaxed') {
      chosen = larger;
      alternate = smaller;
    } else {
      chosen = top;
      alternate = second;
    }
  }

  const breakdown: MeasurementBreakdownItem[] = chosen.perKey.map((item) => {
    const status: 'exact' | 'tight' | 'loose' =
      item.userVal >= item.min && item.userVal <= item.max
        ? 'exact'
        : item.userVal > item.max
          ? 'tight'
          : 'loose';
    return {
      key: item.key,
      label: MEASUREMENT_LABELS[item.key],
      userValueCm: item.userVal,
      minCm: item.min,
      maxCm: item.max,
      score: Math.round(item.score),
      bestSizeForMeasurement: bestPerKey.get(item.key) ?? chosen.row.size_label,
      status,
    };
  });

  const reason = buildReason({
    chosenSize: chosen.row.size_label,
    alternateSize: alternate?.row.size_label ?? null,
    betweenSizes,
    fitPreference,
    breakdown,
    confidence: Math.round(chosen.score),
  });

  return {
    brandId: brand.id,
    brandName: brand.name,
    brandSlug: brand.slug,
    officialChartUrl: brand.official_chart_url,
    isSampleData: brand.is_sample_data,
    originCountry: brand.origin_country ?? null,
    bestSize: chosen.row.size_label,
    confidence: Math.round(chosen.score),
    reason,
    betweenSizes,
    alternateSize: alternate ? alternate.row.size_label : null,
    alternateConfidence: alternate ? Math.round(alternate.score) : null,
    breakdown,
    rankedSizes: ranked.map((r) => ({
      sizeLabel: r.row.size_label,
      sortOrder: r.row.sort_order,
      score: Math.round(r.score),
    })),
  };
}

function buildReason(args: {
  chosenSize: string;
  alternateSize: string | null;
  betweenSizes: boolean;
  fitPreference: FitPreference;
  breakdown: MeasurementBreakdownItem[];
  confidence: number;
}): string {
  const { chosenSize, alternateSize, betweenSizes, fitPreference, breakdown, confidence } = args;
  const fitLabel = `${fitPreference} fit`;

  if (breakdown.length === 0) {
    return `Recommended ${chosenSize} for ${fitLabel}.`;
  }

  const topMetrics = breakdown.slice(0, 3);
  const allMatchChosen = topMetrics.every((m) => m.bestSizeForMeasurement === chosenSize);

  if (allMatchChosen && !betweenSizes) {
    const names = topMetrics.map((m) => m.label.toLowerCase()).join(', ');
    return `${capitalize(names)} fit ${chosenSize} directly (${confidence}% match).`;
  }

  const parts = topMetrics.slice(0, 2).map((m) => {
    const lbl = m.label.toLowerCase();
    return `${lbl} fits ${m.bestSizeForMeasurement}`;
  });
  const summary = capitalize(parts.join(', '));

  if (betweenSizes && alternateSize) {
    return `${summary}, so we recommend ${chosenSize} for ${fitLabel} (also consider ${alternateSize}).`;
  }

  return `${summary}, so we recommend ${chosenSize} for ${fitLabel}.`;
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Matches measurements across multiple brands for a given category.
 */
export function matchAcrossBrands(params: {
  brands: BrandInfo[];
  sizeCharts: SizeChartRow[];
  measurements: BodyMeasurementsCm;
  categoryWeights?: CategoryWeights;
  fitPreference?: FitPreference;
}): BrandMatchResult[] {
  const { brands, sizeCharts, measurements, categoryWeights, fitPreference } = params;

  const byBrand = new Map<string, SizeChartRow[]>();
  for (const row of sizeCharts) {
    const arr = byBrand.get(row.brand_id) ?? [];
    arr.push(row);
    byBrand.set(row.brand_id, arr);
  }

  const results: BrandMatchResult[] = [];
  for (const brand of brands) {
    const rows = byBrand.get(brand.id);
    if (!rows || rows.length === 0) continue;
    const res = matchBrandSize({
      brand,
      rows,
      measurements,
      categoryWeights,
      fitPreference,
    });
    if (res) {
      results.push(res);
    }
  }

  return results.sort((a, b) => b.confidence - a.confidence || a.brandName.localeCompare(b.brandName));
}
