import { describe, expect, it } from 'vitest';
import { parseSizeChartCsv, serializeSizeChartsToCsv } from './size-charts';

describe('CSV size chart utilities', () => {
  it('serializes and parses size chart CSV rows accurately', () => {
    const csv = serializeSizeChartsToCsv([
      {
        brand_slug: 'fabindia',
        category_slug: 'kurtas',
        gender: 'men',
        size_label: 'M',
        sort_order: 3,
        chest_min: 98,
        chest_max: 104,
        waist_min: 83,
        waist_max: 89,
        hips_min: 98,
        hips_max: 104,
        shoulder_min: 44.6,
        shoulder_max: 46.6,
        sleeve_min: 62,
        sleeve_max: 64,
        inseam_min: null,
        inseam_max: null,
        height_min: 162,
        height_max: 190,
      },
    ]);

    const parsed = parseSizeChartCsv({
      csvText: csv,
      brandIdBySlug: new Map([['fabindia', '00000000-0000-0000-0000-000000000201']]),
      categoryIdBySlug: new Map([['kurtas', '00000000-0000-0000-0000-000000000104']]),
    });

    expect(parsed.errors).toHaveLength(0);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0].size_label).toBe('M');
    expect(parsed.validRows[0].chest_min).toBe(98);
  });
});
