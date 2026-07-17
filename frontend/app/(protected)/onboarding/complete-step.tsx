"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchItems } from "@/lib/wardrobe";
import { fetchBodyModel } from "@/lib/body-model";

type Summary = {
  items: number;
  processing: number;
<<<<<<< Updated upstream
  bodyModel: "ready" | "processing" | "failed" | "mannequin" | "none";
=======
  bodyModel: "ready" | "processing" | "mannequin" | "none";
>>>>>>> Stashed changes
};

/**
 * Final onboarding screen. Marks onboarding complete on mount and shows a
<<<<<<< Updated upstream
 * summary of what the user set up. Anything still generating in the background
 * (their fit model, wardrobe cut-outs) is polled and revealed live here, so the
 * user never had to sit and wait on the previous step.
=======
 * summary of what the user set up, with a CTA into their first try-on.
>>>>>>> Stashed changes
 */
export function CompleteStep({ onMarkComplete }: { onMarkComplete: () => void }) {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    onMarkComplete();
    let active = true;
<<<<<<< Updated upstream
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function load() {
=======
    (async () => {
>>>>>>> Stashed changes
      const [itemsRes, model] = await Promise.all([
        fetchItems().catch(() => ({ items: [] })),
        fetchBodyModel().catch(() => null),
      ]);
      if (!active) return;
      const items = itemsRes.items;
      const bodyModel: Summary["bodyModel"] = !model
        ? "none"
        : model.is_mannequin
          ? "mannequin"
          : model.status === "ready"
            ? "ready"
<<<<<<< Updated upstream
            : model.status === "failed"
              ? "failed"
              : "processing";
      const processing = items.filter((i) => i.status === "processing").length;
      setSummary({ items: items.length, processing, bodyModel });

      // Keep polling while anything is still rendering, so the model / cut-outs
      // appear here the moment they finish.
      if (active && (bodyModel === "processing" || processing > 0)) {
        timer = setTimeout(load, 3000);
      }
    }
    load();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
=======
            : "processing";
      setSummary({
        items: items.length,
        processing: items.filter((i) => i.status === "processing").length,
        bodyModel,
      });
    })();
    return () => {
      active = false;
>>>>>>> Stashed changes
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

<<<<<<< Updated upstream
  const modelProcessing = summary?.bodyModel === "processing";
  const itemsProcessing = (summary?.processing ?? 0) > 0;

  const rows = [
    {
      label: "Wardrobe",
      loading: itemsProcessing,
=======
  const rows = [
    {
      label: "Wardrobe",
>>>>>>> Stashed changes
      value: summary
        ? summary.items === 0
          ? "No items yet"
          : `${summary.items} piece${summary.items === 1 ? "" : "s"}${
              summary.processing ? ` · ${summary.processing} processing` : ""
            }`
        : "…",
    },
    {
      label: "Body model",
<<<<<<< Updated upstream
      loading: modelProcessing,
=======
>>>>>>> Stashed changes
      value: summary
        ? {
            ready: "Your styling double is ready",
            processing: "Generating your model…",
<<<<<<< Updated upstream
            failed: "You can set this up later",
=======
>>>>>>> Stashed changes
            mannequin: "Using a mannequin",
            none: "Not set up",
          }[summary.bodyModel]
        : "…",
    },
<<<<<<< Updated upstream
    { label: "First look", loading: false, value: "Ready to create" },
=======
    { label: "First look", value: "Ready to create" },
>>>>>>> Stashed changes
  ];

  return (
    <div className="w-full max-w-lg text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-clay text-ivory">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M5 12.5 10 17.5 19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h1 className="mt-6 font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
        You&apos;re all set.
      </h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
<<<<<<< Updated upstream
        Your studio is ready. Here&apos;s what you&apos;ve set up. Let&apos;s style your
=======
        Your studio is ready. Here&apos;s what you&apos;ve set up — let&apos;s style your
>>>>>>> Stashed changes
        first look.
      </p>

      <div className="mx-auto mt-8 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-paper text-left">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 px-5 py-4">
            <span className="text-sm text-muted">{row.label}</span>
<<<<<<< Updated upstream
            <span className="flex items-center gap-2 text-sm font-medium text-ink">
              {row.loading && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-clay" />
              )}
              {row.value}
            </span>
=======
            <span className="text-sm font-medium text-ink">{row.value}</span>
>>>>>>> Stashed changes
          </div>
        ))}
      </div>

      <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
        <button
          type="button"
          onClick={() => router.replace("/dashboard/try-on")}
          className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
        >
          Create my first look
        </button>
        <button
          type="button"
          onClick={() => router.replace("/dashboard")}
          className="w-full text-center text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          Go to dashboard
        </button>
      </div>
    </div>
  );
}
