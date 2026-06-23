"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";
import { Logo } from "@/app/components/logo";
import { OnboardingProgress, type Stage } from "./onboarding-progress";
import { QuizStep, type QuizAnswers } from "./quiz-step";
import { ClothingStep } from "./clothing-step";
import { BodyModelStep } from "./body-model-step";
import { CompleteStep } from "./complete-step";

/** Map the style gender preference onto a default body type for the model step. */
function genderFromPref(pref?: string): string {
  if (pref === "womenswear") return "female";
  if (pref === "menswear") return "male";
  return "neutral";
}

export function OnboardingClient() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<Stage>("quiz");
  const [answers, setAnswers] = useState<QuizAnswers>({});

  // Confirm the session, skip if already onboarded, and resume past the quiz if
  // the answers were already saved on a previous visit.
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
          const prefs = body?.preferences;
          if (prefs?.onboarding_completed) {
            router.replace("/dashboard");
            return;
          }
          if (active && prefs?.aesthetic) {
            setAnswers({
              aesthetic: prefs.aesthetic,
              gender_preference: prefs.gender_preference,
              climate: prefs.climate,
            });
            setStage("clothing");
          }
        }
      } catch {
        // Network hiccup — let them start the wizard anyway.
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [router]);

  function goTo(next: Stage) {
    setStage(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }

  async function markComplete() {
    try {
      await fetch(`${API_URL}/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ onboarding_completed: true }),
      });
    } catch {
      // Best effort — the user can still proceed.
    }
  }

  async function skipAll() {
    await markComplete();
    router.replace("/dashboard");
    router.refresh();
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
      <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-44 -left-28 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />

      <header className="relative flex items-center justify-between px-6 pt-7 sm:px-10">
        <Logo href="/dashboard" />
        {stage !== "complete" && (
          <button
            type="button"
            onClick={skipAll}
            className="text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            Skip for now
          </button>
        )}
      </header>

      <div className="relative mt-6 px-6 sm:px-10">
        <OnboardingProgress stage={stage} />
      </div>

      <main className="relative flex flex-1 items-center justify-center px-6 py-10">
        {stage === "quiz" && (
          <QuizStep
            initial={answers}
            onComplete={(a) => {
              setAnswers(a);
              goTo("clothing");
            }}
          />
        )}
        {stage === "clothing" && (
          <ClothingStep onContinue={() => goTo("body")} onBack={() => goTo("quiz")} />
        )}
        {stage === "body" && (
          <BodyModelStep
            defaultGender={genderFromPref(answers.gender_preference)}
            onContinue={() => goTo("complete")}
          />
        )}
        {stage === "complete" && <CompleteStep onMarkComplete={markComplete} />}
      </main>
    </div>
  );
}
