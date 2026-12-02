'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { formatCmInUnit, type UnitSystem } from '@/lib/validation/schemas';
import { MeasurementForm, type MeasurementFormValues } from '@/components/measure/MeasurementForm';
import type { SavedProfileRecord } from '@/components/results/ResultsExplorer';

interface ProfileManagerProps {
  initialProfiles: SavedProfileRecord[];
  userEmail: string;
}

export function ProfileManager({ initialProfiles, userEmail }: ProfileManagerProps) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<SavedProfileRecord[]>(initialProfiles);
  const [unit, setUnit] = useState<UnitSystem>('cm');
  const [editingProfile, setEditingProfile] = useState<SavedProfileRecord | null>(null);
  const [creating, setCreating] = useState<boolean>(initialProfiles.length === 0);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function refreshProfiles() {
    const res = await fetch('/api/profiles');
    if (res.ok) {
      const data = await res.json();
      setProfiles(data.profiles ?? []);
    }
  }

  async function handleSave(values: MeasurementFormValues, chosenUnit: UnitSystem) {
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setUnit(chosenUnit);

    const payload = {
      profile_name: values.profile_name,
      gender: values.gender,
      fit_preference: values.fit_preference,
      is_default: values.is_default ?? false,
      ...values.measurements,
    };

    try {
      const res = editingProfile
        ? await fetch(`/api/profiles/${editingProfile.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch('/api/profiles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to save profile.');
      } else {
        await refreshProfiles();
        setEditingProfile(null);
        setCreating(false);
        setStatusMsg(editingProfile ? 'Profile updated.' : 'New measurement profile saved.');
      }
    } catch {
      setErrorMsg('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProfile(id: string) {
    setErrorMsg(null);
    const res = await fetch(`/api/profiles/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error ?? 'Failed to delete profile.');
      return;
    }
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    setStatusMsg('Profile removed.');
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to delete account.');
        setDeletingAccount(false);
        return;
      }
      router.push('/?deleted=1');
      router.refresh();
    } catch {
      setErrorMsg('Network error while deleting account.');
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Measurement Profiles
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-semibold text-slate-800">{userEmail}</span>. Save
            profiles for yourself or family members (Self, Brother, Mom).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                unit === 'cm' ? 'bg-indigo-600 text-white' : 'text-slate-700'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                unit === 'in' ? 'bg-indigo-600 text-white' : 'text-slate-700'
              }`}
            >
              inches
            </button>
          </div>

          {!creating && !editingProfile && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Profile
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Create / Edit Form */}
      {(creating || editingProfile) && (
        <section className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            {editingProfile
              ? `Edit Profile: ${editingProfile.profile_name}`
              : 'Create New Measurement Profile'}
          </h2>
          <MeasurementForm
            mode="profile"
            initialUnit={unit}
            loading={saving}
            submitLabel={editingProfile ? 'Update Profile' : 'Save Profile'}
            initialValues={
              editingProfile
                ? {
                    profile_name: editingProfile.profile_name,
                    gender: editingProfile.gender,
                    fit_preference: editingProfile.fit_preference,
                    is_default: editingProfile.is_default,
                    measurements: {
                      height_cm: Number(editingProfile.height_cm),
                      weight_kg: editingProfile.weight_kg
                        ? Number(editingProfile.weight_kg)
                        : null,
                      chest_cm: Number(editingProfile.chest_cm),
                      waist_cm: Number(editingProfile.waist_cm),
                      hips_cm: Number(editingProfile.hips_cm),
                      shoulder_cm: Number(editingProfile.shoulder_cm),
                      sleeve_cm: Number(editingProfile.sleeve_cm),
                      inseam_cm: Number(editingProfile.inseam_cm),
                    },
                  }
                : {
                    profile_name: profiles.length === 0 ? 'Self' : '',
                    gender: 'men',
                    fit_preference: 'regular',
                    is_default: profiles.length === 0,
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
                  }
            }
            onSubmit={handleSave}
            onCancel={() => {
              setCreating(false);
              setEditingProfile(null);
            }}
          />
        </section>
      )}

      {/* Saved Profiles Grid */}
      {profiles.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {profiles.map((p) => (
            <article
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{p.profile_name}</h3>
                      {p.is_default && (
                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      {p.gender} · {p.fit_preference} fit
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCreating(false);
                        setEditingProfile(p);
                      }}
                      aria-label={`Edit ${p.profile_name}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProfile(p.id)}
                      aria-label={`Delete ${p.profile_name}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Height</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.height_cm), unit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Chest / Bust</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.chest_cm), unit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Waist</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.waist_cm), unit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Hips</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.hips_cm), unit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Shoulder</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.shoulder_cm), unit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Sleeve / Inseam</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatCmInUnit(Number(p.sleeve_cm), unit)} /{' '}
                      {formatCmInUnit(Number(p.inseam_cm), unit)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/results?profileId=${p.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Find Sizes Across Brands
                </Link>
                <Link
                  href="/compare"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Compare Table
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Privacy & Account Deletion Danger Zone */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-rose-900">
              <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
              Privacy &amp; Account Deletion
            </h2>
            <p className="mt-1 text-xs text-rose-800 sm:text-sm">
              Your body measurements are personal data protected by Row Level Security. You can
              permanently delete your account and all saved profiles at any time.
            </p>
          </div>

          {!confirmDeleteAccount ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteAccount(true)}
              className="shrink-0 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              Delete My Account &amp; Data
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingAccount ? 'Deleting...' : 'Confirm Permanent Deletion'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(false)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
