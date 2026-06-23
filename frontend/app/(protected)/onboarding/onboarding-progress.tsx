"use client";

export type Stage = "quiz" | "clothing" | "body" | "complete";

const STEPS: { id: Stage; label: string }[] = [
  { id: "quiz", label: "Style" },
  { id: "clothing", label: "Clothing" },
  { id: "body", label: "Body model" },
  { id: "complete", label: "Ready" },
];

/** A slim 4-step progress rail shown at the top of the onboarding wizard. */
export function OnboardingProgress({ stage }: { stage: Stage }) {
  const current = STEPS.findIndex((s) => s.id === stage);

  return (
    <div className="mx-auto flex w-full max-w-md items-center gap-2">
      {STEPS.map((step, i) => {
        const state = i < current ? "done" : i === current ? "active" : "todo";
        return (
          <div key={step.id} className="flex flex-1 flex-col items-center gap-2">
            <span
              className={`h-1.5 w-full rounded-full transition-colors duration-300 ${
                state === "todo" ? "bg-line" : "bg-clay"
              }`}
            />
            <span
              className={`text-[0.7rem] font-medium tracking-wide transition-colors ${
                state === "active"
                  ? "text-clay-dark"
                  : state === "done"
                    ? "text-clay/70"
                    : "text-muted/60"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
