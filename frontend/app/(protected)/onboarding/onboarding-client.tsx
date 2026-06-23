"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { API_URL } from "@/lib/api";
import { Logo } from "@/app/components/logo";

type StepId = "aesthetic" | "gender_preference" | "climate";

type Option = { value: string; label: string; hint?: string };

type Step = {
  id: StepId;
  title: string;
  subtitle: string;
  columns: 2 | 3;
  options: Option[];
};

const STEPS: Step[] = [
  {
    id: "aesthetic",
    title: "What's your style?",
    subtitle: "Pick the aesthetic that feels most like you.",
    columns: 3,
    options: [
      { value: "casual", label: "Casual & Relaxed", hint: "Easy, everyday comfort" },
      { value: "minimalist", label: "Minimalist & Clean", hint: "Simple lines, neutral tones" },
      { value: "bold", label: "Bold & Expressive", hint: "Colour, print, statement pieces" },
      { value: "streetwear", label: "Streetwear", hint: "Sneakers, layers, attitude" },
      { value: "smart_casual", label: "Smart Casual", hint: "Polished but effortless" },
      { value: "formal", label: "Formal", hint: "Tailored and elevated" },
    ],
  },
  {
    id: "gender_preference",
    title: "What should we show you?",
    subtitle: "We'll tailor the categories and suggestions you see.",
    columns: 2,
    options: [
      { value: "womenswear", label: "Womenswear" },
      { value: "menswear", label: "Menswear" },
      { value: "both", label: "Both" },
      { value: "prefer_not_to_say", label: "Prefer not to say" },
    ],
  },
  {
    id: "climate",
    title: "What's your climate?",
    subtitle: "So outfit ideas suit the weather where you are.",
    columns: 2,
    options: [
      { value: "tropical", label: "Tropical / Hot", hint: "Warm most of the year" },
      { value: "temperate", label: "Mild / Temperate", hint: "Comfortable and moderate" },
      { value: "cold", label: "Cold / Layering season", hint: "Coats and layers" },
      { value: "mixed", label: "Mixed seasons", hint: "A bit of everything" },
    ],
  },
];

type Answers = Partial<Record<StepId, string>>;

const stepVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 28 : -28 }),
  center: { opacity: 1, x: 0 },
};

export function OnboardingClient() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Confirm the session and skip the quiz entirely if it's already done.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/preferences`, {
          credentials: "include",
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/login?next=/onboarding");
          return;
        }
        if (res.ok) {
          const body = await res.json().catch(() => null);
          if (active && body?.preferences?.onboarding_completed) {
            router.replace("/dashboard");
            return;
          }
        }
      } catch {
        // Network hiccup — let them take the quiz anyway.
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const selected = answers[step.id];

  function choose(value: string) {
    setError(null);
    setAnswers((prev) => ({ ...prev, [step.id]: value }));
  }

  function handleNext() {
    if (!selected || saving) return;
    setError(null);
    if (!isLast) {
      setDirection(1);
      setStepIndex((i) => i + 1);
      return;
    }
    void save({
      aesthetic: answers.aesthetic ?? null,
      gender_preference: answers.gender_preference ?? null,
      climate: answers.climate ?? null,
      onboarding_completed: true,
    });
  }

  function handleBack() {
    if (saving) return;
    setError(null);
    setDirection(-1);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  // Skip leaves the three answers empty, but still marks onboarding as done so
  // the user isn't sent back here on every visit. Navigate regardless of the
  // save result so a flaky network never traps them on this screen.
  async function handleSkip() {
    if (saving) return;
    setSaving(true);
    try {
      await fetch(`${API_URL}/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ onboarding_completed: true }),
      });
    } catch {
      // best effort
    }
    router.replace("/dashboard");
    router.refresh();
  }

  async function save(payload: Record<string, unknown>) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("save failed");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("We couldn't save your answers. Please try again.");
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ivory">
      {/* Soft clay glow, echoing the auth screens. */}
      <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-44 -left-28 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />

      <header className="relative flex items-center justify-between px-6 pt-7 sm:px-10">
        <Logo href="/dashboard" />
        <button
          type="button"
          onClick={handleSkip}
          disabled={saving}
          className="text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-40"
        >
          Skip for now
        </button>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-2xl">
          <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-clay">
            Step {stepIndex + 1} of {STEPS.length}
          </p>

          <motion.div
            key={step.id}
            custom={direction}
            variants={stepVariants}
            initial="enter"
            animate="center"
            transition={{ duration: 0.26, ease: [0.21, 0.65, 0.36, 1] }}
          >
              <h1 className="mt-4 text-center font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
                {step.title}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-center text-muted">
                {step.subtitle}
              </p>

              <div
                className={`mt-9 grid gap-3 sm:gap-4 ${
                  step.columns === 3
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2"
                }`}
              >
                {step.options.map((opt) => {
                  const isSelected = selected === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => choose(opt.value)}
                      aria-pressed={isSelected}
                      className={`group flex flex-col items-start rounded-2xl border px-5 py-4 text-left transition-all ${
                        isSelected
                          ? "border-clay bg-clay-soft shadow-[0_8px_30px_-18px_rgba(168,92,62,0.7)] ring-1 ring-clay/30"
                          : "border-line bg-paper hover:border-ink/25 hover:bg-paper hover:shadow-[0_8px_30px_-22px_rgba(27,26,23,0.4)]"
                      }`}
                    >
                      <span className="flex w-full items-center justify-between gap-3">
                        <span
                          className={`font-medium ${
                            isSelected ? "text-clay-dark" : "text-ink"
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span
                          aria-hidden
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-clay bg-clay text-ivory"
                              : "border-line text-transparent"
                          }`}
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M5 12.5 10 17.5 19 7"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </span>
                      {opt.hint && (
                        <span className="mt-1 text-sm text-muted">{opt.hint}</span>
                      )}
                    </button>
                  );
                })}
              </div>
          </motion.div>

          {error && (
            <p className="mt-6 text-center text-sm text-clay-dark">{error}</p>
          )}

          <div className="mx-auto mt-10 max-w-sm">
            <button
              type="button"
              onClick={handleNext}
              disabled={!selected || saving}
              className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? "Saving…" : isLast ? "Continue" : "Next"}
            </button>
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handleBack}
                disabled={saving}
                className="mt-3 w-full text-center text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-40"
              >
                Back
              </button>
            )}
          </div>

          {/* Progress dots, like the inspiration screens. */}
          <div className="mt-10 flex items-center justify-center gap-2">
            {STEPS.map((s, i) => (
              <span
                key={s.id}
                aria-hidden
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === stepIndex
                    ? "w-6 bg-clay"
                    : i < stepIndex
                      ? "w-1.5 bg-clay/50"
                      : "w-1.5 bg-line"
                }`}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
