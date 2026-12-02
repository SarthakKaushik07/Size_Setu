import type { BodyMeasurementsCm, FitPreference, Gender } from '@/lib/matching/engine';
import type { UnitSystem } from '@/lib/validation/schemas';

export interface GuestMeasurementProfile {
  gender: Gender;
  fitPreference: FitPreference;
  unit: UnitSystem;
  measurements: BodyMeasurementsCm;
}

const STORAGE_KEY = 'sizesetu_guest_profile_v1';

export const DEFAULT_GUEST_PROFILE: GuestMeasurementProfile = {
  gender: 'men',
  fitPreference: 'regular',
  unit: 'cm',
  measurements: {
    height_cm: 175,
    weight_kg: 72,
    chest_cm: 99,
    waist_cm: 84,
    hips_cm: 98,
    shoulder_cm: 45,
    sleeve_cm: 63,
    inseam_cm: 79,
  },
};

export function loadGuestProfile(): GuestMeasurementProfile {
  if (typeof window === 'undefined') return DEFAULT_GUEST_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST_PROFILE;
    const parsed = JSON.parse(raw) as Partial<GuestMeasurementProfile>;
    if (!parsed.measurements) return DEFAULT_GUEST_PROFILE;
    return {
      gender: parsed.gender ?? 'men',
      fitPreference: parsed.fitPreference ?? 'regular',
      unit: parsed.unit ?? 'cm',
      measurements: {
        ...DEFAULT_GUEST_PROFILE.measurements,
        ...parsed.measurements,
      },
    };
  } catch {
    return DEFAULT_GUEST_PROFILE;
  }
}

export function saveGuestProfile(profile: GuestMeasurementProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
