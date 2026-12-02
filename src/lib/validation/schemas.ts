import { z } from 'zod';

export type UnitSystem = 'cm' | 'in';

export const CM_PER_INCH = 2.54;

export function cmToInches(cm: number): number {
  return Math.round((cm / CM_PER_INCH) * 10) / 10;
}

export function inchesToCm(inches: number): number {
  return Math.round(inches * CM_PER_INCH * 10) / 10;
}

export function formatCmInUnit(cm: number, unit: UnitSystem): string {
  if (unit === 'in') {
    return `${cmToInches(cm)} in`;
  }
  return `${Math.round(cm * 10) / 10} cm`;
}

export const LIMITS = {
  height_cm: { min: 50, max: 250 },
  weight_kg: { min: 10, max: 300 },
  chest_cm: { min: 40, max: 180 },
  waist_cm: { min: 35, max: 170 },
  hips_cm: { min: 40, max: 190 },
  shoulder_cm: { min: 20, max: 80 },
  sleeve_cm: { min: 20, max: 100 },
  inseam_cm: { min: 25, max: 120 },
} as const;

export const GenderSchema = z.enum(['men', 'women', 'kids']);
export const FitPreferenceSchema = z.enum(['slim', 'regular', 'relaxed']);
export const UnitSchema = z.enum(['cm', 'in']);

export const MeasurementsCmSchema = z.object({
  height_cm: z.coerce
    .number()
    .min(LIMITS.height_cm.min, `Height must be at least ${LIMITS.height_cm.min} cm`)
    .max(LIMITS.height_cm.max, `Height must be at most ${LIMITS.height_cm.max} cm`),
  weight_kg: z
    .union([
      z.literal(''),
      z.null(),
      z.undefined(),
      z.coerce
        .number()
        .min(LIMITS.weight_kg.min, `Weight must be at least ${LIMITS.weight_kg.min} kg`)
        .max(LIMITS.weight_kg.max, `Weight must be at most ${LIMITS.weight_kg.max} kg`),
    ])
    .transform((v) => (v === '' || v === undefined ? null : v)),
  chest_cm: z.coerce
    .number()
    .min(LIMITS.chest_cm.min, `Chest must be at least ${LIMITS.chest_cm.min} cm`)
    .max(LIMITS.chest_cm.max, `Chest must be at most ${LIMITS.chest_cm.max} cm`),
  waist_cm: z.coerce
    .number()
    .min(LIMITS.waist_cm.min, `Waist must be at least ${LIMITS.waist_cm.min} cm`)
    .max(LIMITS.waist_cm.max, `Waist must be at most ${LIMITS.waist_cm.max} cm`),
  hips_cm: z.coerce
    .number()
    .min(LIMITS.hips_cm.min, `Hips must be at least ${LIMITS.hips_cm.min} cm`)
    .max(LIMITS.hips_cm.max, `Hips must be at most ${LIMITS.hips_cm.max} cm`),
  shoulder_cm: z.coerce
    .number()
    .min(LIMITS.shoulder_cm.min, `Shoulder width must be at least ${LIMITS.shoulder_cm.min} cm`)
    .max(LIMITS.shoulder_cm.max, `Shoulder width must be at most ${LIMITS.shoulder_cm.max} cm`),
  sleeve_cm: z.coerce
    .number()
    .min(LIMITS.sleeve_cm.min, `Sleeve length must be at least ${LIMITS.sleeve_cm.min} cm`)
    .max(LIMITS.sleeve_cm.max, `Sleeve length must be at most ${LIMITS.sleeve_cm.max} cm`),
  inseam_cm: z.coerce
    .number()
    .min(LIMITS.inseam_cm.min, `Inseam must be at least ${LIMITS.inseam_cm.min} cm`)
    .max(LIMITS.inseam_cm.max, `Inseam must be at most ${LIMITS.inseam_cm.max} cm`),
});

export const MeasurementProfileSchema = MeasurementsCmSchema.extend({
  profile_name: z
    .string()
    .trim()
    .min(1, 'Profile name is required (e.g., Self, Brother, Mom)')
    .max(60, 'Profile name must be 60 characters or fewer'),
  gender: GenderSchema,
  fit_preference: FitPreferenceSchema.default('regular'),
  is_default: z.boolean().optional().default(false),
});

export const MatchRequestSchema = z.object({
  gender: GenderSchema,
  categorySlug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Invalid category slug'),
  fitPreference: FitPreferenceSchema.default('regular'),
  measurements: MeasurementsCmSchema,
  brandSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export const BrandSchema = z.object({
  name: z.string().trim().min(1, 'Brand name is required').max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must use lowercase letters, numbers, and hyphens'),
  description: z.string().trim().max(500).optional().nullable(),
  origin_country: z.string().trim().max(80).optional().nullable(),
  official_chart_url: z
    .string()
    .trim()
    .url('Official chart URL must be a valid URL')
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
      message: 'URL must start with https:// or http://',
    }),
  is_sample_data: z.boolean().default(true),
  is_active: z.boolean().default(true),
});

export const CategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(80),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must use lowercase letters, numbers, and hyphens'),
  measurement_weights: z.record(
    z.enum(['chest', 'waist', 'hips', 'shoulder', 'sleeve', 'inseam', 'height']),
    z.coerce.number().min(0).max(1)
  ),
  sort_order: z.coerce.number().int().min(0).max(1000).default(0),
});

const optionalMetric = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(10).max(300)])
  .transform((v) => (v === '' || v === undefined ? null : v));

export const SizeChartRowInputSchema = z
  .object({
    brand_id: z.string().uuid('Invalid brand ID'),
    category_id: z.string().uuid('Invalid category ID'),
    gender: GenderSchema,
    size_label: z.string().trim().min(1, 'Size label required').max(24),
    sort_order: z.coerce.number().int().min(0).max(500).default(0),
    chest_min: optionalMetric,
    chest_max: optionalMetric,
    waist_min: optionalMetric,
    waist_max: optionalMetric,
    hips_min: optionalMetric,
    hips_max: optionalMetric,
    shoulder_min: optionalMetric,
    shoulder_max: optionalMetric,
    sleeve_min: optionalMetric,
    sleeve_max: optionalMetric,
    inseam_min: optionalMetric,
    inseam_max: optionalMetric,
    height_min: optionalMetric,
    height_max: optionalMetric,
  })
  .superRefine((data, ctx) => {
    const pairs: Array<[keyof typeof data, keyof typeof data, string]> = [
      ['chest_min', 'chest_max', 'Chest'],
      ['waist_min', 'waist_max', 'Waist'],
      ['hips_min', 'hips_max', 'Hips'],
      ['shoulder_min', 'shoulder_max', 'Shoulder'],
      ['sleeve_min', 'sleeve_max', 'Sleeve'],
      ['inseam_min', 'inseam_max', 'Inseam'],
      ['height_min', 'height_max', 'Height'],
    ];
    for (const [minKey, maxKey, label] of pairs) {
      const minVal = data[minKey] as number | null;
      const maxVal = data[maxKey] as number | null;
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} min (${minVal}) cannot exceed max (${maxVal})`,
          path: [minKey],
        });
      }
    }
  });

export const LoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const SignupSchema = LoginSchema.extend({
  fullName: z.string().trim().min(1, 'Full name is required').max(100),
});

export const ResetPasswordRequestSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const UpdatePasswordSchema = z.object({
  password: z.string().min(8, 'New password must be at least 8 characters').max(128),
});
