"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppUser } from "@/app/components/app-shell";
import {
  AESTHETIC_OPTIONS,
  CLIMATE_OPTIONS,
  GENDER_PREFERENCE_OPTIONS,
  type Preferences,
  type StyleOption,
  fetchPreferences,
  savePreferences,
} from "@/lib/preferences";
import { BodyModelSettings } from "./body-model-settings";

type StyleForm = {
  aesthetic: string | null;
  gender_preference: string | null;
  climate: string | null;
};

export function ProfileClient() {
  const { user, signOut } = useAppUser();
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await fetchPreferences();
        if (active) setPrefs(loaded);
      } catch {
        /* show empty form; saving will retry */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fullName =
    user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? null;
  const displayName = fullName ?? user?.email?.split("@")[0] ?? "Your account";
  const initial = (fullName ?? user?.email ?? "?").charAt(0).toUpperCase();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Settings
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
          Your profile
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          Fine-tune the preferences that shape your suggestions and the body model
          your try-ons are dressed on.
        </p>
      </header>

      <div className="mt-10 space-y-6">
        {/* Account */}
        <section className="rounded-3xl border border-line bg-paper p-6 sm:p-8">
          <h2 className="font-display text-xl text-ink">Account</h2>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {user?.user_metadata?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.user_metadata.avatar_url}
                alt=""
                className="h-14 w-14 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-clay-soft text-lg font-semibold text-clay">
                {initial}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink">{displayName}</p>
              <p className="truncate text-sm text-muted">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              Sign out
            </button>
          </div>
        </section>

        {/* Style preferences */}
        {loading ? (
          <div className="grid place-items-center rounded-3xl border border-line bg-paper py-16">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
          </div>
        ) : (
          <StylePreferences
            initial={{
              aesthetic: prefs?.aesthetic ?? null,
              gender_preference: prefs?.gender_preference ?? null,
              climate: prefs?.climate ?? null,
            }}
          />
        )}

        {/* Body model */}
        {!loading && (
          <BodyModelSettings
            initialHeight={prefs?.height_cm ?? 170}
            initialGender={prefs?.body_gender ?? "neutral"}
          />
        )}
      </div>
    </div>
  );
}

const STYLE_FIELDS: {
  key: keyof StyleForm;
  title: string;
  subtitle: string;
  options: StyleOption[];
}[] = [
  {
    key: "aesthetic",
    title: "Aesthetic",
    subtitle: "The look we lean into for your suggestions.",
    options: AESTHETIC_OPTIONS,
  },
  {
    key: "gender_preference",
    title: "Show me",
    subtitle: "Which categories and pieces we surface.",
    options: GENDER_PREFERENCE_OPTIONS,
  },
  {
    key: "climate",
    title: "Climate",
    subtitle: "So outfit ideas suit your weather.",
    options: CLIMATE_OPTIONS,
  },
];

function StylePreferences({ initial }: { initial: StyleForm }) {
  const [form, setForm] = useState<StyleForm>(initial);
  const [saved, setSaved] = useState<StyleForm>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const dirty = useMemo(
    () =>
      form.aesthetic !== saved.aesthetic ||
      form.gender_preference !== saved.gender_preference ||
      form.climate !== saved.climate,
    [form, saved],
  );

  function choose(key: keyof StyleForm, value: string) {
    setJustSaved(false);
    setError(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    setError(null);
    try {
      await savePreferences({
        aesthetic: form.aesthetic,
        gender_preference: form.gender_preference,
        climate: form.climate,
      });
      setSaved(form);
      setJustSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-paper p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="font-display text-xl text-ink">Style preferences</h2>
        <p className="mt-1 text-sm text-muted">
          These guide the outfits and items FitCheck recommends.
        </p>
      </div>

      <div className="space-y-7">
        {STYLE_FIELDS.map((field) => (
          <fieldset key={field.key}>
            <legend className="text-sm font-medium text-ink">{field.title}</legend>
            <p className="mt-0.5 text-sm text-muted">{field.subtitle}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {field.options.map((opt) => {
                const active = form[field.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => choose(field.key, opt.value)}
                    aria-pressed={active}
                    title={opt.hint}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "border-clay bg-clay-soft text-clay-dark"
                        : "border-line bg-paper text-ink hover:border-ink/30"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        {justSaved && !dirty && (
          <span className="text-sm font-medium text-clay">Saved</span>
        )}
        {error && <span className="text-sm text-clay-dark">{error}</span>}
      </div>
    </section>
  );
}
