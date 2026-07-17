"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  const scrollRef = useRef<HTMLDivElement>(null);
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
<<<<<<< Updated upstream
    // The shell is fixed-height with an internal scroll area, so reset that
    // rather than the window when moving between steps.
    scrollRef.current?.scrollTo({ top: 0 });
=======
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
  }

  async function skipAll() {
    await markComplete();
    router.replace("/dashboard");
    router.refresh();
  }

=======
  }

  async function skipAll() {
    await markComplete();
    router.replace("/dashboard");
    router.refresh();
  }

>>>>>>> Stashed changes
  if (!ready) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-ivory">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
      </div>
    );
  }

  return (
<<<<<<< Updated upstream
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-ivory">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl"
        animate={{ x: [0, 18, 0], y: [0, 26, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -bottom-44 -left-28 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl"
        animate={{ x: [0, -14, 0], y: [0, -22, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
=======
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ivory">
      <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-44 -left-28 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl" />
>>>>>>> Stashed changes

      <header className="relative flex shrink-0 items-center justify-between px-6 pt-5 sm:px-10 sm:pt-6">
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

<<<<<<< Updated upstream
      <div className="relative mt-5 shrink-0 px-6 sm:px-10">
        <OnboardingProgress stage={stage} />
      </div>

      {/* Fixed-height shell: the page itself never scrolls. Content is centered
          when it fits, and only this region scrolls if a step is taller than
          the viewport. */}
      <main className="relative min-h-0 flex-1">
        <div ref={scrollRef} className="h-full overflow-y-auto">
          <div className="flex min-h-full items-center justify-center px-6 py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                className="flex w-full justify-center"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.3, ease: [0.21, 0.65, 0.36, 1] }}
              >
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
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
=======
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
>>>>>>> Stashed changes
      </main>
    </div>
  );
}
