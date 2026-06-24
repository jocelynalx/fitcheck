"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchItems } from "@/lib/wardrobe";
import { fetchBodyModel } from "@/lib/body-model";

type Summary = {
  items: number;
  processing: number;
  bodyModel: "ready" | "processing" | "mannequin" | "none";
};

/**
 * Final onboarding screen. Marks onboarding complete on mount and shows a
 * summary of what the user set up, with a CTA into their first try-on.
 */
export function CompleteStep({ onMarkComplete }: { onMarkComplete: () => void }) {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    onMarkComplete();
    let active = true;
    (async () => {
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
            : "processing";
      setSummary({
        items: items.length,
        processing: items.filter((i) => i.status === "processing").length,
        bodyModel,
      });
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = [
    {
      label: "Wardrobe",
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
      value: summary
        ? {
            ready: "Your styling double is ready",
            processing: "Generating your model…",
            mannequin: "Using a mannequin",
            none: "Not set up",
          }[summary.bodyModel]
        : "…",
    },
    { label: "First look", value: "Ready to create" },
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
        Your studio is ready. Here&apos;s what you&apos;ve set up. Let&apos;s style your
        first look.
      </p>

      <div className="mx-auto mt-8 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-paper text-left">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 px-5 py-4">
            <span className="text-sm text-muted">{row.label}</span>
            <span className="text-sm font-medium text-ink">{row.value}</span>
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
