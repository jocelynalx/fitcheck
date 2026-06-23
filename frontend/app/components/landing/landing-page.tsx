"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ScrollStory } from "./scroll-story";

const EASE: [number, number, number, number] = [0.21, 0.65, 0.36, 1];

export function LandingPage() {
  return (
    <main className="flex-1">
      <ScrollStory />
      <Marquee />
      <Problem />
      <HowItWorks />
      <Features />
      <ClosingCTA />
    </main>
  );
}

/* ------------------------------------------------------------- Marquee --- */

const MARQUEE_ITEMS = [
  "Buy with confidence",
  "Skip the return queue",
  "Discover your style",
  "Your photos stay private",
  "Ready in seconds",
];

function Marquee() {
  const reduceMotion = useReducedMotion();

  const row = (
    <div className="flex shrink-0 items-center">
      {MARQUEE_ITEMS.map((item) => (
        <span key={item} className="flex items-center">
          <span className="px-6 font-display text-lg italic text-ink sm:text-xl">
            {item}
          </span>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-clay" />
        </span>
      ))}
    </div>
  );

  return (
    <section className="overflow-hidden border-y border-line bg-paper py-5">
      {reduceMotion ? (
        <div className="flex justify-center">{row}</div>
      ) : (
        <motion.div
          className="flex w-max"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 30, ease: "linear", repeat: Infinity }}
        >
          {row}
          <div aria-hidden>{row}</div>
        </motion.div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------- Problem --- */

function Problem() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [80, -80]);

  return (
    <section
      ref={ref}
      id="why"
      className="relative mx-auto max-w-6xl scroll-mt-20 overflow-hidden px-6 py-20 lg:py-28"
    >
      <motion.div
        aria-hidden
        style={{ y: glowY }}
        className="pointer-events-none absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-clay/10 blur-3xl"
      />
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            The problem
          </p>
          <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Online shopping is convenient, until the parcel arrives.
          </h2>
        </Reveal>
        <Reveal delay={0.12} className="space-y-5 text-lg leading-relaxed text-muted">
          <p>
            When you buy clothes online, you can’t see how they’ll actually look
            on you. So you take a chance, and too often the fit, the cut or the
            colour isn’t what you imagined.
          </p>
          <p>
            That uncertainty leads to hesitation, regretful purchases and the
            tedious cycle of returns and refunds.{" "}
            <span className="text-ink">FitCheck removes the guesswork</span> by
            letting you try anything on, virtually, in seconds.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- How it works --- */

const STEPS = [
  {
    n: "01",
    title: "Upload your photo",
    body: "Add one full length photo of yourself. That becomes your personal fitting room.",
  },
  {
    n: "02",
    title: "Add any clothing item",
    body: "Upload a clothing image or grab it straight from a store with our browser extension.",
  },
  {
    n: "03",
    title: "See it on you",
    body: "Our AI generates a realistic preview of the outfit on you, ready to share or shop.",
  },
];

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-line bg-paper">
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            How it works
          </p>
          <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
            Your fitting room, in three steps.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.12}>
              <TiltCard className="h-full rounded-2xl border border-line bg-ivory p-8">
                <span className="font-display text-3xl italic text-clay">
                  {step.n}
                </span>
                <h3 className="mt-4 font-display text-xl text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {step.body}
                </p>
              </TiltCard>
            </Reveal>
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
      title: "AI Virtual Try On",
      body: "Generate true to life images of any item worn by you, the heart of FitCheck.",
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
      body: "Plan combinations for the week, an event, or a trip, all in one place.",
      icon: <IconCalendar />,
    },
    {
      title: "Save your favourites",
      body: "Favourite the looks you adore and revisit them whenever inspiration strikes.",
      icon: <IconHeart />,
    },
  ];
  return (
    <section
      id="features"
      className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20 lg:py-28"
    >
      <Reveal className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Features
        </p>
        <h2 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-4xl">
          A complete wardrobe companion.
        </h2>
        <p className="mt-4 text-muted">
          From the first try on to a feed full of inspiration, everything you
          need for a more confident, more personal way to shop.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, i) => (
          <Reveal key={feature.title} delay={(i % 3) * 0.1}>
            <TiltCard className="group h-full rounded-2xl border border-line bg-paper p-7">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-clay-soft text-clay transition-colors group-hover:bg-clay group-hover:text-ivory">
                {feature.icon}
              </span>
              <h3 className="mt-5 font-display text-xl text-ink">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {feature.body}
              </p>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Closing CTA -- */

function ClosingCTA() {
  return (
    <section className="px-6 pb-24">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink px-8 py-16 text-center sm:py-24">
          <motion.div
            aria-hidden
            animate={{ x: [0, 35, 0], y: [0, -25, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-clay/25 blur-3xl"
          />
          <motion.div
            aria-hidden
            animate={{ x: [0, -30, 0], y: [0, 20, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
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
          <motion.span
            className="relative mt-9 inline-block"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              href="/signup"
              className="inline-flex items-center justify-center rounded-full bg-ivory px-8 py-3.5 text-sm font-medium text-ink transition-colors hover:bg-clay hover:text-ivory"
            >
              Get started for free
            </Link>
          </motion.span>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------- Helpers -- */

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* A card that tilts in 3D toward the pointer. */
function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(y, [0, 1], [7, -7]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-7, 7]), {
    stiffness: 180,
    damping: 22,
  });

  return (
    <div className="h-full [perspective:900px]">
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          x.set((e.clientX - rect.left) / rect.width);
          y.set((e.clientY - rect.top) / rect.height);
        }}
        onMouseLeave={() => {
          x.set(0.5);
          y.set(0.5);
        }}
        className={`transition-shadow hover:shadow-[0_24px_60px_-32px_rgba(27,26,23,0.5)] ${className ?? ""}`}
      >
        <div className="[transform:translateZ(24px)]">{children}</div>
      </motion.div>
    </div>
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
