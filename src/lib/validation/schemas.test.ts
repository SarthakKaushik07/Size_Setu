import { describe, expect, it } from 'vitest';
import {
  cmToInches,
  inchesToCm,
  MeasurementProfileSchema,
  SizeChartRowInputSchema,
} from './schemas';

describe('unit conversions', () => {
  it('converts cm to inches and back cleanly', () => {
    expect(cmToInches(100)).toBe(39.4);
    expect(inchesToCm(40)).toBe(101.6);
  });
});

describe('MeasurementProfileSchema', () => {
  it('accepts valid body measurements in cm', () => {
    const res = MeasurementProfileSchema.safeParse({
      profile_name: 'Self',
      gender: 'men',
      fit_preference: 'regular',
      height_cm: 175,
      weight_kg: 72,
      chest_cm: 99,
      waist_cm: 84,
      hips_cm: 98,
      shoulder_cm: 45,
      sleeve_cm: 63,
      inseam_cm: 79,
      is_default: true,
    });
    expect(res.success).toBe(true);
  });

  it('rejects out-of-range measurements', () => {
    const res = MeasurementProfileSchema.safeParse({
      profile_name: 'Self',
      gender: 'men',
      fit_preference: 'regular',
      height_cm: 400,
      chest_cm: 10,
      waist_cm: 84,
      hips_cm: 98,
      shoulder_cm: 45,
      sleeve_cm: 63,
      inseam_cm: 79,
    });
    expect(res.success).toBe(false);
  });
});

describe('SizeChartRowInputSchema', () => {
  it('rejects rows where min exceeds max', () => {
    const res = SizeChartRowInputSchema.safeParse({
      brand_id: '00000000-0000-0000-0000-000000000201',
      category_id: '00000000-0000-0000-0000-000000000101',
      gender: 'men',
      size_label: 'M',
      sort_order: 2,
      chest_min: 105,
      chest_max: 96,
    });
    expect(res.success).toBe(false);
  });
});
