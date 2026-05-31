import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { SiteFooter } from "@/app/components/site-footer";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <ValueStrip />
        <Problem />
        <HowItWorks />
        <Features />
        <ClosingCTA />
      </main>
      <SiteFooter />
    </>
  );
}

/* ---------------------------------------------------------------- Hero --- */

function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* soft accent glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-0 h-[28rem] w-[28rem] rounded-full bg-clay/10 blur-3xl"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-16 lg:grid-cols-2 lg:gap-10 lg:pb-28 lg:pt-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-clay" />
            AI-powered virtual try-on
          </span>

          <h1 className="mt-6 font-display text-[2.75rem] leading-[1.05] tracking-tight text-ink sm:text-6xl">
            See it on <span className="italic text-clay">you</span>,
            <br className="hidden sm:block" /> before you buy.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
            FitCheck lets you upload a photo of yourself and any clothing item,
            then generates a realistic preview of the outfit on you — so online
            shopping finally comes with a fitting room.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
            >
              Start trying on — free
            </Link>
            <a
              href="#how"
              className="inline-flex items-center justify-center rounded-full border border-line bg-paper px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              See how it works
            </a>
          </div>

          <p className="mt-5 text-xs text-muted">
            No credit card required · Your photos stay private.
          </p>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Main editorial frame */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-line bg-gradient-to-b from-clay-soft to-paper shadow-[0_40px_80px_-50px_rgba(27,26,23,0.5)]">
        <div className="absolute left-6 top-6 text-xs uppercase tracking-[0.2em] text-ink/40">
          FitCheck — Look 01
        </div>

        {/* line-art figure */}
        <svg
          viewBox="0 0 200 280"
          fill="none"
          className="absolute inset-0 m-auto h-[78%] w-auto text-ink/55"
          aria-hidden
        >
          <circle cx="100" cy="46" r="20" stroke="currentColor" strokeWidth="2" />
          <path
            d="M100 66v16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M64 96c10-9 22-14 36-14s26 5 36 14l-8 34h-56l-8-34Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M72 130c-6 38-10 70-10 96 12 6 26 9 38 9s26-3 38-9c0-26-4-58-10-96"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M70 100 52 150M130 100l18 50"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute bottom-5 left-6 rounded-full bg-ink/85 px-4 py-1.5 text-xs font-medium text-ivory backdrop-blur">
          Generated on you
        </div>
      </div>

      {/* floating item chip */}
      <div className="absolute -right-3 top-10 w-44 rotate-2 rounded-2xl border border-line bg-paper p-3 shadow-[0_20px_45px_-28px_rgba(27,26,23,0.55)] sm:-right-6">
        <div className="grid h-20 place-items-center rounded-xl bg-ivory text-ink/60">
          <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden>
            <path
              d="M16 10l8 4 8-4 6 6-5 5v17H15V21l-5-5 6-6Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="text-xs font-medium text-ink">Camel coat</span>
          <span className="rounded-full bg-clay-soft px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-clay">
            Try on
          </span>
        </div>
      </div>

      {/* floating sparkle badge */}
      <div className="absolute -bottom-4 -left-3 flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2.5 shadow-[0_20px_45px_-28px_rgba(27,26,23,0.55)] sm:-left-6">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-clay text-ivory">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="text-xs font-medium text-ink">Ready in seconds</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- Value strip --- */

function ValueStrip() {
  const items = [
    {
      title: "Buy with confidence",
      body: "Know how something looks on you before it arrives at your door.",
    },
    {
      title: "Skip the return queue",
      body: "Fewer surprises means fewer refunds, repacks and trips to the post office.",
    },
    {
      title: "Discover your style",
      body: "Experiment freely with looks you’d never have risked buying blind.",
    },
  ];
  return (
    <section className="border-y border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.title}>
            <h3 className="font-display text-lg text-ink">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {item.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Problem --- */

function Problem() {
  return (
    <section id="why" className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            The problem
          </p>
          <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Online shopping is convenient — until the parcel arrives.
          </h2>
        </div>
        <div className="space-y-5 text-lg leading-relaxed text-muted">
          <p>
            When you buy clothes online, you can’t see how they’ll actually look
            on you. So you take a chance — and too often the fit, the cut or the
            colour isn’t what you imagined.
          </p>
          <p>
            That uncertainty leads to hesitation, regretful purchases and the
            tedious cycle of returns and refunds.{" "}
            <span className="text-ink">
              FitCheck removes the guesswork
            </span>{" "}
            by letting you try anything on, virtually, in seconds.
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- How it works --- */

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Upload your photo",
      body: "Add one full-length photo of yourself. That becomes your personal fitting room.",
    },
    {
      n: "02",
      title: "Add any clothing item",
      body: "Upload a clothing image or grab it straight from a store with our browser extension.",
    },
    {
      n: "03",
      title: "See it on you",
      body: "Our AI generates a realistic preview of the outfit on you — ready to share or shop.",
    },
  ];
  return (
    <section id="how" className="border-t border-line bg-paper">
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            How it works
          </p>
          <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Your fitting room, in three steps.
          </h2>
        </div>

        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="bg-paper p-8">
              <span className="font-display text-2xl italic text-clay">
                {step.n}
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Features --- */

function Features() {
  const features = [
    {
      title: "AI Virtual Try-On",
      body: "Generate true-to-life images of any item worn by you — the heart of FitCheck.",
      icon: <IconSparkle />,
    },
    {
      title: "Capture from any store",
      body: "A browser extension lets you pull clothing straight from the sites you already shop.",
      icon: <IconBrowser />,
    },
    {
      title: "Travel Outfit Advisor",
      body: "Get outfit suggestions for your destination and its weather, so you pack right.",
      icon: <IconCompass />,
    },
    {
      title: "Community Outfit Feed",
      body: "Browse looks shared by others, with links to shop the pieces you love.",
      icon: <IconUsers />,
    },
    {
      title: "Outfit Planner",
      body: "Plan combinations for the week, an event, or a trip — all in one place.",
      icon: <IconCalendar />,
    },
    {
      title: "Save your favourites",
      body: "Favourite the looks you adore and revisit them whenever inspiration strikes.",
      icon: <IconHeart />,
    },
  ];
  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
      <div className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Features
        </p>
        <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
          A complete wardrobe companion.
        </h2>
        <p className="mt-4 text-muted">
          From the first try-on to a feed full of inspiration — everything you
          need for a more confident, more personal way to shop.
        </p>
      </div>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <article
            key={feature.title}
            className="group rounded-2xl border border-line bg-paper p-7 transition-shadow hover:shadow-[0_18px_50px_-30px_rgba(27,26,23,0.45)]"
          >
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-clay-soft text-clay transition-colors group-hover:bg-clay group-hover:text-ivory">
              {feature.icon}
            </span>
            <h3 className="mt-5 font-display text-xl text-ink">
              {feature.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {feature.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Closing CTA -- */

function ClosingCTA() {
  return (
    <section className="px-6 pb-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink px-8 py-16 text-center sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-clay/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-clay/20 blur-3xl"
        />
        <h2 className="relative font-display text-4xl leading-tight text-ivory sm:text-5xl">
          Stop guessing.
          <br />
          <span className="italic text-clay-soft">Start trying on.</span>
        </h2>
        <p className="relative mx-auto mt-5 max-w-md text-ivory/70">
          Create your free account and see your next outfit on you before you
          ever check out.
        </p>
        <Link
          href="/signup"
          className="relative mt-9 inline-flex items-center justify-center rounded-full bg-ivory px-8 py-3.5 text-sm font-medium text-ink transition-colors hover:bg-clay hover:text-ivory"
        >
          Get started — it’s free
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Icons -- */

function IconSparkle() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconBrowser() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <rect
        x="3.5"
        y="5"
        width="17"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M3.5 9h17M7 7h.01M9.5 7h.01"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconCompass() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="m15.5 8.5-2 5-5 2 2-5 5-2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.2a3 3 0 0 1 0 5.6M16.5 14.2A5.5 5.5 0 0 1 20.5 19"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <rect
        x="4"
        y="5"
        width="16"
        height="15"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M4 9h16M8 3v4M16 3v4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconHeart() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 20s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 7.8 3.7 3.7 0 0 1 19 10.7c0 5-7 9.3-7 9.3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
