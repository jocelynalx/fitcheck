"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { API_URL } from "@/lib/api";

type StepId = "aesthetic" | "gender_preference" | "climate";
type Option = { value: string; label: string; hint?: string };
type Step = { id: StepId; title: string; subtitle: string; columns: 2 | 3; options: Option[] };

export type QuizAnswers = Partial<Record<StepId, string>>;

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

const variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 28 : -28 }),
  center: { opacity: 1, x: 0 },
};

/**
 * The style quiz. On finishing the last question it saves the answers with
 * `onboarding_completed:false` (so the wizard can resume here) and advances.
 */
export function QuizStep({
  initial,
  onComplete,
}: {
  initial: QuizAnswers;
  onComplete: (answers: QuizAnswers) => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<QuizAnswers>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const selected = answers[step.id];

  function choose(value: string) {
    setError(null);
    setAnswers((prev) => ({ ...prev, [step.id]: value }));
  }

  async function handleNext() {
    if (!selected || saving) return;
    if (!isLast) {
      setDirection(1);
      setStepIndex((i) => i + 1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          aesthetic: answers.aesthetic ?? null,
          gender_preference: answers.gender_preference ?? null,
          climate: answers.climate ?? null,
          onboarding_completed: false,
        }),
      });
      if (!res.ok) throw new Error("save failed");
      onComplete(answers);
    } catch {
      setError("We couldn't save your answers. Please try again.");
      setSaving(false);
    }
  }

  function handleBack() {
    if (saving || stepIndex === 0) return;
    setDirection(-1);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  return (
    <div className="w-full max-w-2xl">
      <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-clay">
        Step {stepIndex + 1} of {STEPS.length}
      </p>

      <motion.div
        key={step.id}
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        transition={{ duration: 0.26, ease: [0.21, 0.65, 0.36, 1] }}
      >
        <h1 className="mt-4 text-center font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
          {step.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-center text-muted">{step.subtitle}</p>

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
                    : "border-line bg-paper hover:border-ink/25 hover:shadow-[0_8px_30px_-22px_rgba(27,26,23,0.4)]"
                }`}
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className={`font-medium ${isSelected ? "text-clay-dark" : "text-ink"}`}>
                    {opt.label}
                  </span>
                  <span
                    aria-hidden
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                      isSelected ? "border-clay bg-clay text-ivory" : "border-line text-transparent"
                    }`}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                      <path d="M5 12.5 10 17.5 19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </span>
                {opt.hint && <span className="mt-1 text-sm text-muted">{opt.hint}</span>}
              </button>
            );
          })}
        </div>
      </motion.div>

      {error && <p className="mt-6 text-center text-sm text-clay-dark">{error}</p>}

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
    </div>
  );
}
