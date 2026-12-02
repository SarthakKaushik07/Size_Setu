import { describe, expect, it } from 'vitest';
import {
  matchAcrossBrands,
  matchBrandSize,
  scoreMeasurement,
  type BrandInfo,
  type SizeChartRow,
} from './engine';

const sampleBrand: BrandInfo = {
  id: 'brand-1',
  name: 'Roadster',
  slug: 'roadster',
  official_chart_url: 'https://www.myntra.com/size-chart',
  is_sample_data: true,
  origin_country: 'India',
};

const sampleShirtsChart: SizeChartRow[] = [
  {
    id: 'r-s',
    brand_id: 'brand-1',
    category_id: 'cat-shirts',
    gender: 'men',
    size_label: 'S',
    sort_order: 1,
    chest_min: 91,
    chest_max: 96,
    waist_min: 76,
    waist_max: 81,
    hips_min: 91,
    hips_max: 96,
    shoulder_min: 42,
    shoulder_max: 44,
    sleeve_min: 60,
    sleeve_max: 62,
    inseam_min: null,
    inseam_max: null,
    height_min: 162,
    height_max: 185,
  },
  {
    id: 'r-m',
    brand_id: 'brand-1',
    category_id: 'cat-shirts',
    gender: 'men',
    size_label: 'M',
    sort_order: 2,
    chest_min: 96,
    chest_max: 102,
    waist_min: 81,
    waist_max: 87,
    hips_min: 96,
    hips_max: 102,
    shoulder_min: 44,
    shoulder_max: 46,
    sleeve_min: 62,
    sleeve_max: 64,
    inseam_min: null,
    inseam_max: null,
    height_min: 165,
    height_max: 188,
  },
  {
    id: 'r-l',
    brand_id: 'brand-1',
    category_id: 'cat-shirts',
    gender: 'men',
    size_label: 'L',
    sort_order: 3,
    chest_min: 102,
    chest_max: 108,
    waist_min: 87,
    waist_max: 93,
    hips_min: 102,
    hips_max: 108,
    shoulder_min: 46,
    shoulder_max: 48,
    sleeve_min: 64,
    sleeve_max: 66,
    inseam_min: null,
    inseam_max: null,
    height_min: 168,
    height_max: 190,
  },
];

describe('scoreMeasurement', () => {
  it('returns 100 when measurement is inside range', () => {
    expect(scoreMeasurement(98, 96, 102, 'chest')).toBe(100);
    expect(scoreMeasurement(96, 96, 102, 'chest')).toBe(100);
    expect(scoreMeasurement(102, 96, 102, 'chest')).toBe(100);
  });

  it('decreases smoothly outside the range and floors at 0', () => {
    expect(scoreMeasurement(94, 96, 102, 'chest')).toBe(84);
    expect(scoreMeasurement(105, 96, 102, 'chest')).toBe(76);
    expect(scoreMeasurement(130, 96, 102, 'chest')).toBe(0);
  });
});

describe('matchBrandSize', () => {
  it('picks exact size with 100% confidence when all measurements fit squarely', () => {
    const result = matchBrandSize({
      brand: sampleBrand,
      rows: sampleShirtsChart,
      measurements: {
        height_cm: 175,
        chest_cm: 99,
        waist_cm: 84,
        hips_cm: 99,
        shoulder_cm: 45,
        sleeve_cm: 63,
        inseam_cm: 79,
      },
      categoryWeights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
      fitPreference: 'regular',
    });

    expect(result).not.toBeNull();
    expect(result?.bestSize).toBe('M');
    expect(result?.confidence).toBe(100);
    expect(result?.betweenSizes).toBe(false);
    expect(result?.reason).toContain('M');
  });

  it('handles between-sizes according to slim vs relaxed fit preference', () => {
    // Chest sits on M/L boundary (102), shoulder fits L (47), waist fits M (85), sleeve fits M (63)
    const borderlineMeasurements = {
      height_cm: 178,
      chest_cm: 102.5,
      waist_cm: 86,
      hips_cm: 101,
      shoulder_cm: 47,
      sleeve_cm: 63.5,
      inseam_cm: 80,
    };

    const slimRes = matchBrandSize({
      brand: sampleBrand,
      rows: sampleShirtsChart,
      measurements: borderlineMeasurements,
      categoryWeights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
      fitPreference: 'slim',
    });

    const relaxedRes = matchBrandSize({
      brand: sampleBrand,
      rows: sampleShirtsChart,
      measurements: borderlineMeasurements,
      categoryWeights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
      fitPreference: 'relaxed',
    });

    expect(slimRes?.betweenSizes).toBe(true);
    expect(slimRes?.bestSize).toBe('M');
    expect(slimRes?.alternateSize).toBe('L');

    expect(relaxedRes?.betweenSizes).toBe(true);
    expect(relaxedRes?.bestSize).toBe('L');
    expect(relaxedRes?.alternateSize).toBe('M');
  });

  it('returns null for empty size chart rows', () => {
    const result = matchBrandSize({
      brand: sampleBrand,
      rows: [],
      measurements: {
        height_cm: 175,
        chest_cm: 99,
        waist_cm: 84,
        hips_cm: 99,
        shoulder_cm: 45,
        sleeve_cm: 63,
        inseam_cm: 79,
      },
    });
    expect(result).toBeNull();
  });
});

describe('matchAcrossBrands', () => {
  it('matches across multiple brands and ranks by confidence', () => {
    const slimBrand: BrandInfo = {
      ...sampleBrand,
      id: 'brand-2',
      name: 'Zara India',
      slug: 'zara-india',
    };
    const zaraRows: SizeChartRow[] = sampleShirtsChart.map((r) => ({
      ...r,
      id: `z-${r.size_label}`,
      brand_id: 'brand-2',
      chest_min: (r.chest_min ?? 0) - 3,
      chest_max: (r.chest_max ?? 0) - 3,
    }));

    const results = matchAcrossBrands({
      brands: [sampleBrand, slimBrand],
      sizeCharts: [...sampleShirtsChart, ...zaraRows],
      measurements: {
        height_cm: 175,
        chest_cm: 99,
        waist_cm: 84,
        hips_cm: 99,
        shoulder_cm: 45,
        sleeve_cm: 63,
        inseam_cm: 79,
      },
      categoryWeights: { chest: 0.4, shoulder: 0.25, waist: 0.2, sleeve: 0.15 },
      fitPreference: 'regular',
    });

    expect(results).toHaveLength(2);
    expect(results[0].brandSlug).toBe('roadster');
    expect(results[0].bestSize).toBe('M');
    expect(results[0].confidence).toBeGreaterThanOrEqual(results[1].confidence);
  });
});
