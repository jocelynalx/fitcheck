"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  easeInOut,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";
import {
  Bag,
  Coat,
  Dress,
  Hat,
  Jeans,
  Knit,
  Sneaker,
  Tee,
} from "./garments";

/* The story plays out in held beats while the section is pinned:
   pile → digital wardrobe → look 01 → look 02 → try-on. Every element
   interpolates through the same global breakpoints so the stage moves as
   one. Garment artwork is swappable: drop a photo into
   /public/landing/<id>.png and set `src` on the item below. */
const BP = [0, 0.13, 0.27, 0.4, 0.5, 0.58, 0.66, 0.78, 0.9, 1];
const FLIPS = [0, 0, 360, 360, 360, 360, 360, 360, 720, 720];

type Pose = { x: number; y: number; r?: number; s?: number; o?: number };

type ItemDef = {
  id: string;
  El: (props: { className?: string }) => React.ReactNode;
  src?: string;
  width: string;
  front?: boolean;
  pile: Pose;
  slot: Pose;
  a: Pose;
  b: Pose;
};

/* Wardrobe grid geometry shared by the items and the slot cards. */
const GRID = {
  desktop: { xs: [33.5, 44.5, 55.5, 66.5], rows: [44.5, 68], cellW: 10, cellH: 21 },
  mobile: { xs: [20, 40, 60, 80], rows: [47, 66], cellW: 18, cellH: 16 },
};

/* Where everything converges in the final beat. */
const PHONE = {
  desktop: { x: 50, y: 56 },
  mobile: { x: 50, y: 58 },
};

const DESKTOP: ItemDef[] = [
  {
    id: "coat",
    El: Coat,
    width: "clamp(84px, 10.5vw, 158px)",
    pile: { x: 19, y: 40, r: -18, s: 1.1 },
    slot: { x: GRID.desktop.xs[0], y: GRID.desktop.rows[0], s: 0.82 },
    a: { x: 63, y: 47, r: 8, s: 1.08 },
    b: { x: 89, y: 84, r: 14, s: 0.9, o: 0.14 },
  },
  {
    id: "dress",
    El: Dress,
    width: "clamp(80px, 10vw, 148px)",
    pile: { x: 71, y: 82, r: 12, s: 1.05 },
    slot: { x: GRID.desktop.xs[1], y: GRID.desktop.rows[0], s: 0.84 },
    a: { x: 11, y: 84, r: -14, s: 0.9, o: 0.14 },
    b: { x: 50, y: 50, r: 0, s: 1.18 },
  },
  {
    id: "knit",
    El: Knit,
    width: "clamp(74px, 9vw, 134px)",
    pile: { x: 81, y: 30, r: 11, s: 1 },
    slot: { x: GRID.desktop.xs[2], y: GRID.desktop.rows[0], s: 0.92 },
    a: { x: 89, y: 15, r: 10, s: 0.85, o: 0.14 },
    b: { x: 89, y: 15, r: 10, s: 0.85, o: 0.14 },
  },
  {
    id: "tee",
    El: Tee,
    width: "clamp(72px, 8.5vw, 126px)",
    pile: { x: 33, y: 21, r: -12, s: 1 },
    slot: { x: GRID.desktop.xs[3], y: GRID.desktop.rows[0], s: 0.92 },
    a: { x: 50, y: 36, r: 0, s: 1.08 },
    b: { x: 11, y: 19, r: -10, s: 0.85, o: 0.14 },
  },
  {
    id: "jeans",
    El: Jeans,
    width: "clamp(64px, 8vw, 116px)",
    pile: { x: 85, y: 64, r: 20, s: 1.1 },
    slot: { x: GRID.desktop.xs[0], y: GRID.desktop.rows[1], s: 0.86 },
    a: { x: 50, y: 59, r: 0, s: 1.12 },
    b: { x: 10, y: 80, r: 12, s: 0.9, o: 0.14 },
  },
  {
    id: "sneaker",
    El: Sneaker,
    width: "clamp(66px, 8vw, 120px)",
    front: true,
    pile: { x: 34, y: 84, r: -20, s: 0.95 },
    slot: { x: GRID.desktop.xs[1], y: GRID.desktop.rows[1], s: 0.92 },
    a: { x: 50, y: 78, r: 0, s: 0.9 },
    b: { x: 50, y: 78, r: 0, s: 0.85 },
  },
  {
    id: "bag",
    El: Bag,
    width: "clamp(60px, 7.5vw, 110px)",
    front: true,
    pile: { x: 13, y: 71, r: 9, s: 0.95 },
    slot: { x: GRID.desktop.xs[2], y: GRID.desktop.rows[1], s: 0.92 },
    a: { x: 90, y: 82, r: -8, s: 0.85, o: 0.14 },
    b: { x: 62, y: 62, r: 8, s: 0.88 },
  },
  {
    id: "hat",
    El: Hat,
    width: "clamp(60px, 7.5vw, 112px)",
    front: true,
    pile: { x: 57, y: 15, r: -8, s: 0.85 },
    slot: { x: GRID.desktop.xs[3], y: GRID.desktop.rows[1], s: 0.88 },
    a: { x: 10, y: 15, r: 12, s: 0.8, o: 0.14 },
    b: { x: 50, y: 21, r: -6, s: 0.82 },
  },
];

const MOBILE: ItemDef[] = [
  {
    id: "coat",
    El: Coat,
    width: "clamp(74px, 21vw, 104px)",
    pile: { x: 10, y: 32, r: -18, s: 1 },
    slot: { x: GRID.mobile.xs[0], y: GRID.mobile.rows[0], s: 0.7 },
    a: { x: 70, y: 44, r: 8, s: 0.95 },
    b: { x: 92, y: 88, r: 14, s: 0.8, o: 0.14 },
  },
  {
    id: "dress",
    El: Dress,
    width: "clamp(70px, 20vw, 100px)",
    pile: { x: 84, y: 80, r: 12, s: 0.95 },
    slot: { x: GRID.mobile.xs[1], y: GRID.mobile.rows[0], s: 0.72 },
    a: { x: 6, y: 88, r: -14, s: 0.8, o: 0.14 },
    b: { x: 50, y: 52, r: 0, s: 1.12 },
  },
  {
    id: "knit",
    El: Knit,
    width: "clamp(64px, 18vw, 92px)",
    pile: { x: 89, y: 28, r: 11, s: 0.9 },
    slot: { x: GRID.mobile.xs[2], y: GRID.mobile.rows[0], s: 0.8 },
    a: { x: 92, y: 14, r: 10, s: 0.75, o: 0.14 },
    b: { x: 92, y: 14, r: 10, s: 0.75, o: 0.14 },
  },
  {
    id: "tee",
    El: Tee,
    width: "clamp(60px, 17vw, 88px)",
    pile: { x: 16, y: 14, r: -12, s: 0.9 },
    slot: { x: GRID.mobile.xs[3], y: GRID.mobile.rows[0], s: 0.8 },
    a: { x: 50, y: 38, r: 0, s: 0.95 },
    b: { x: 8, y: 18, r: -10, s: 0.75, o: 0.14 },
  },
  {
    id: "jeans",
    El: Jeans,
    width: "clamp(54px, 15vw, 80px)",
    pile: { x: 91, y: 60, r: 20, s: 1 },
    slot: { x: GRID.mobile.xs[0], y: GRID.mobile.rows[1], s: 0.74 },
    a: { x: 50, y: 57, r: 0, s: 1 },
    b: { x: 8, y: 82, r: 12, s: 0.8, o: 0.14 },
  },
  {
    id: "sneaker",
    El: Sneaker,
    width: "clamp(56px, 16vw, 84px)",
    front: true,
    pile: { x: 22, y: 87, r: -20, s: 0.85 },
    slot: { x: GRID.mobile.xs[1], y: GRID.mobile.rows[1], s: 0.8 },
    a: { x: 50, y: 73, r: 0, s: 0.8 },
    b: { x: 50, y: 74, r: 0, s: 0.75 },
  },
  {
    id: "bag",
    El: Bag,
    width: "clamp(50px, 14vw, 74px)",
    front: true,
    pile: { x: 7, y: 70, r: 9, s: 0.85 },
    slot: { x: GRID.mobile.xs[2], y: GRID.mobile.rows[1], s: 0.8 },
    a: { x: 94, y: 84, r: -8, s: 0.72, o: 0.14 },
    b: { x: 66, y: 63, r: 8, s: 0.75 },
  },
  {
    id: "hat",
    El: Hat,
    width: "clamp(50px, 14vw, 76px)",
    front: true,
    pile: { x: 72, y: 11, r: -8, s: 0.75 },
    slot: { x: GRID.mobile.xs[3], y: GRID.mobile.rows[1], s: 0.75 },
    a: { x: 6, y: 14, r: 12, s: 0.68, o: 0.14 },
    b: { x: 50, y: 27, r: -6, s: 0.7 },
  },
];

const GHOST_WORDS: { word: string; window: [number, number] }[] = [
  { word: "the mess", window: [0, 0.18] },
  { word: "the wardrobe", window: [0.18, 0.47] },
  { word: "styled", window: [0.47, 0.78] },
  { word: "the look", window: [0.78, 1] },
];

const STAGE_LABELS = ["The pile", "Wardrobe", "Styled", "The look"];

/* -------------------------------------------------------------- Story --- */

export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const p = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.5,
    restDelta: 0.0008,
  });
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();

  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setStage(v < 0.2 ? 0 : v < 0.47 ? 1 : v < 0.78 ? 2 : 3);
  });

  /* hero copy: centred, exits up as the pile organises */
  const heroOpacity = useTransform(p, [0, 0.09, 0.17], [1, 1, 0]);
  const heroY = useTransform(p, [0, 0.17], [0, -70]);
  const heroScale = useTransform(p, [0, 0.17], [1, 0.94]);
  const heroEvents = useTransform(heroOpacity, (v) =>
    v > 0.5 ? ("auto" as const) : ("none" as const),
  );

  /* a slight whole-stage breath + tilt through each transition */
  const stageScale = useTransform(
    p,
    [0, 0.13, 0.2, 0.27, 0.4, 0.45, 0.5, 0.58, 0.62, 0.66, 0.78, 0.84, 0.9, 1],
    [1, 1, 1.06, 1, 1, 1.05, 1, 1, 1.05, 1, 1, 1.06, 1, 1],
  );
  const stageRotate = useTransform(
    p,
    [0, 0.13, 0.2, 0.27, 0.4, 0.45, 0.5, 0.58, 0.62, 0.66, 0.78, 0.84, 0.9, 1],
    [0, 0, 1.4, 0, 0, -1.2, 0, 0, 1.2, 0, 0, -1.4, 0, 0],
  );

  /* scroll-velocity skew so fast scrolling visibly drags the stage */
  const velocity = useVelocity(scrollYProgress);
  const skewY = useSpring(useTransform(velocity, [-1.5, 1.5], [4, -4]), {
    stiffness: 220,
    damping: 28,
  });

  /* wardrobe panel */
  const panelOpacity = useTransform(p, [0.18, 0.25, 0.4, 0.47], [0, 1, 1, 0]);
  const panelScale = useTransform(p, [0.18, 0.25, 0.4, 0.47], [0.9, 1, 1, 0.95]);

  /* look chips */
  const lookAOpacity = useTransform(p, [0.49, 0.53, 0.56, 0.6], [0, 1, 1, 0]);
  const lookBOpacity = useTransform(p, [0.64, 0.68, 0.74, 0.78], [0, 1, 1, 0]);

  /* phone finale */
  const phoneOpacity = useTransform(p, [0.78, 0.86], [0, 1]);
  const phoneScale = useTransform(p, [0.78, 0.88], [0.8, 1]);
  const renderingOpacity = useTransform(p, [0.8, 0.84, 0.88, 0.91], [0, 1, 1, 0]);
  const shimmerX = useTransform(p, [0.86, 0.96], ["-120%", "220%"]);
  const resultOpacity = useTransform(p, [0.89, 0.94], [0, 1]);
  const resultScale = useTransform(p, [0.89, 0.96], [1.08, 1]);
  const resultBarY = useTransform(p, [0.93, 0.97], [64, 0]);
  const resultBarOpacity = useTransform(p, [0.93, 0.97], [0, 1]);

  /* background tint drifts warmer through the story */
  const bgColor = useTransform(
    p,
    [0, 0.3, 0.6, 0.85, 1],
    ["#faf8f3", "#f8f3ea", "#f7efe6", "#faf6ef", "#faf8f3"],
  );

  const cueOpacity = useTransform(p, [0, 0.06], [1, 0]);

  const layout = isDesktop ? "desktop" : "mobile";
  const items = isDesktop ? DESKTOP : MOBILE;
  const grid = GRID[layout];
  const phone = PHONE[layout];

  if (reduceMotion) return <StaticHero />;

  return (
    <section
      ref={ref}
      className="relative -mt-16 h-[560vh]"
      aria-label="How FitCheck works"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden [perspective:1200px]">
        <motion.div
          aria-hidden
          style={{ backgroundColor: bgColor }}
          className="absolute inset-0"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 right-0 h-[30rem] w-[30rem] rounded-full bg-clay/10 blur-3xl"
        />

        {/* gigantic ghost word per beat, sliding sideways as you scroll */}
        {GHOST_WORDS.map(({ word, window: w }) => (
          <GhostWord key={word} p={p} word={word} window={w} />
        ))}

        {/* the moving stage: items, wardrobe, phone */}
        <motion.div
          style={{ scale: stageScale, rotate: stageRotate, skewY }}
          className="absolute inset-0"
        >
          {/* wardrobe panel + slot cards */}
          <motion.div
            aria-hidden
            style={{ opacity: panelOpacity, scale: panelScale }}
            className="absolute inset-0 z-[4]"
          >
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-line bg-paper px-4 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-clay shadow-sm"
              style={{
                left: "50%",
                top: isDesktop ? "85%" : "82%",
              }}
            >
              My digital wardrobe
            </div>
            {items.map((def) => (
              <div
                key={def.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-paper shadow-[0_18px_44px_-28px_rgba(27,26,23,0.4)]"
                style={{
                  left: `${def.slot.x}%`,
                  top: `${def.slot.y}%`,
                  width: `${grid.cellW}%`,
                  height: `${grid.cellH}%`,
                }}
              />
            ))}
          </motion.div>

          {/* the FitCheck app the wardrobe flows into, where the saved
              pieces get composed into one styled look — no faked person */}
          <motion.div
            style={{
              left: `${phone.x}%`,
              top: `${phone.y}%`,
              opacity: phoneOpacity,
              scale: phoneScale,
              x: "-50%",
              y: "-50%",
            }}
            className="absolute z-[6] aspect-[9/19] h-[58svh] max-h-[620px] rounded-[2.6rem] border-[6px] border-ink bg-ink shadow-[0_50px_100px_-40px_rgba(27,26,23,0.55)]"
          >
            <div className="relative h-full w-full overflow-hidden rounded-[2.2rem] bg-ivory">
              {/* brief styling state, before the look resolves */}
              <motion.div
                style={{ opacity: renderingOpacity }}
                className="absolute inset-0 z-[7] flex flex-col items-center justify-center gap-3"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-clay-soft text-clay">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-xs font-medium text-muted">
                  Styling your look…
                </span>
              </motion.div>

              {/* the composed look: the saved pieces, arranged into an outfit */}
              <motion.div
                style={{ opacity: resultOpacity, scale: resultScale }}
                className="absolute inset-0"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-paper to-ivory" />
                <span
                  aria-hidden
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[3.6rem] italic leading-none text-clay/[0.07]"
                >
                  the look
                </span>
                <OutfitComposition p={p} />
              </motion.div>

              {/* notch + app header */}
              <div className="absolute left-1/2 top-2 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-ink" />
              <div className="absolute inset-x-0 top-0 z-[8] flex h-12 items-end justify-between px-4 pb-1.5">
                <span className="font-display text-[0.78rem] italic text-ink">
                  FitCheck
                </span>
                <span className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted">
                  Your look
                </span>
              </div>

              {/* result bar */}
              <motion.div
                style={{ y: resultBarY, opacity: resultBarOpacity }}
                className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between rounded-2xl bg-ink/85 px-4 py-3 backdrop-blur"
              >
                <div className="flex flex-col">
                  <span className="font-display text-sm italic text-ivory">
                    Everyday look
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[0.65rem] font-medium text-ivory/80">
                    <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-clay">
                      <svg width="7" height="7" viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path
                          d="M5 12l5 5L19 7"
                          stroke="#faf8f3"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    6 pieces · styled for you
                  </span>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-ivory/15 text-ivory">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 20s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 7.8 3.7 3.7 0 0 1 19 10.7c0 5-7 9.3-7 9.3Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </motion.div>

              {/* shimmer sweep as the look snaps together */}
              <motion.div
                aria-hidden
                style={{ x: shimmerX }}
                className="absolute inset-y-0 z-[6] w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-paper/50 to-transparent"
              />
            </div>
          </motion.div>

          {/* the wardrobe itself */}
          {items.map((def, i) => (
            <StoryItem key={def.id} p={p} def={def} phone={phone} index={i} />
          ))}
        </motion.div>

        {/* soft scrim so captions stay readable while items fly beneath */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-[35] h-[26svh] bg-ivory/40 backdrop-blur-[2px] [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
        />

        {/* hero copy: dead centre, above everything, the clothes orbit it */}
        <motion.div
          style={{
            opacity: heroOpacity,
            y: heroY,
            scale: heroScale,
            pointerEvents: heroEvents,
          }}
          className="absolute left-1/2 top-1/2 z-40 w-full max-w-3xl -translate-x-1/2 -translate-y-1/2 px-6 text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/90 px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-clay" />
            Virtual try on, powered by AI
          </span>
          <h1 className="mt-6 font-display text-5xl leading-[1.02] tracking-tight text-ink sm:text-7xl lg:text-[5.5rem]">
            See it on <span className="italic text-clay">you</span>,
            <br /> before you buy.
          </h1>
          <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-muted sm:text-lg">
            With an image of you and any piece of clothing, FitCheck generates a realistic try-on so you can see how it fits and looks on your body.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
              >
                Start trying on for free
              </Link>
            </motion.span>
            <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <a
                href="#features"
                className="inline-flex items-center justify-center rounded-full border border-line bg-paper px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
              >
                Explore features
              </a>
            </motion.span>
          </div>
          <p className="mt-5 text-xs text-muted">
            No credit card required · Your photos stay private.
          </p>
        </motion.div>

        {/* beat captions, centred at the top */}
        <Caption
          p={p}
          window={[0.19, 0.25, 0.36, 0.43]}
          kicker="01 — Your digital wardrobe"
          title="Every piece, snapped into place."
          body="Upload what you own, or capture items from any store. Your whole closet, organised."
        />
        <Caption
          p={p}
          window={[0.47, 0.53, 0.72, 0.78]}
          kicker="02 — Mix & match"
          title="Style outfits in seconds."
          body="Swap tops, bottoms and shoes freely — build looks you'd never risk buying blind."
        />
        <Caption
          p={p}
          window={[0.84, 0.9, 2, 2]}
          kicker="03 — Your look"
          title="It all comes together."
          body="Every piece you saved, styled into one cohesive outfit."
          cta
        />

        {/* look chips during mix & match */}
        <LookChip p={p} opacity={lookAOpacity} label="Look 01 — Everyday" />
        <LookChip p={p} opacity={lookBOpacity} label="Look 02 — The dress" />

        {/* stage rail */}
        <div className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-5 lg:flex">
          {STAGE_LABELS.map((label, i) => (
            <div key={label} className="flex items-center justify-end gap-2.5">
              <span
                className={`text-[0.65rem] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${
                  stage === i ? "text-ink" : "text-muted/40"
                }`}
              >
                {label}
              </span>
              <span
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  stage === i ? "w-6 bg-clay" : "w-1.5 bg-line"
                }`}
              />
            </div>
          ))}
        </div>

        {/* scroll cue */}
        <motion.div
          style={{ opacity: cueOpacity }}
          className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5 text-muted"
        >
          <span className="text-[0.65rem] font-medium uppercase tracking-[0.2em]">
            Scroll
          </span>
          <motion.svg
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        </motion.div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Story item --- */

function StoryItem({
  p,
  def,
  phone,
  index,
}: {
  p: MotionValue<number>;
  def: ItemDef;
  phone: { x: number; y: number };
  index: number;
}) {
  /* final beat: everything is absorbed into the phone */
  const t: Pose = { x: phone.x, y: phone.y, r: 0, s: 0.18, o: 0 };
  const seq = [
    def.pile,
    def.pile,
    def.slot,
    def.slot,
    def.a,
    def.a,
    def.b,
    def.b,
    t,
    t,
  ];

  const left = useTransform(p, BP, seq.map((s) => `${s.x}%`), { ease: easeInOut });
  const top = useTransform(p, BP, seq.map((s) => `${s.y}%`), { ease: easeInOut });
  const rotate = useTransform(p, BP, seq.map((s) => s.r ?? 0), { ease: easeInOut });
  const scale = useTransform(p, BP, seq.map((s) => s.s ?? 1), { ease: easeInOut });
  const opacity = useTransform(p, BP, [
    ...seq.slice(0, 8).map((s) => s.o ?? 1),
    0,
    0,
  ]);
  const rotateY = useTransform(p, BP, FLIPS, { ease: easeInOut });

  return (
    <motion.div
      style={{
        left,
        top,
        rotate,
        scale,
        opacity,
        rotateY,
        x: "-50%",
        y: "-50%",
        width: def.width,
      }}
      className={`absolute will-change-transform ${def.front ? "z-30" : "z-[5]"}`}
    >
      {/* idle drift keeps the stage alive even between beats */}
      <motion.div
        animate={{ y: [0, -9, 0], rotate: [0, index % 2 ? 2.5 : -2.5, 0] }}
        transition={{
          duration: 4 + index * 0.7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {def.src ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={def.src}
            alt=""
            className="h-auto w-full mix-blend-multiply drop-shadow-[0_18px_28px_rgba(27,26,23,0.18)]"
          />
        ) : (
          <def.El className="h-auto w-full drop-shadow-[0_18px_28px_rgba(27,26,23,0.18)]" />
        )}
      </motion.div>
    </motion.div>
  );
}

/* ---------------------------------------------------- Outfit composition --- */

/* The finale: the saved pieces arrange themselves into one styled flat-lay
   inside the app — a tidy "look", never a faked person. Coordinates are
   percentages of the phone screen; each piece eases in on a staggered window
   as the scroll resolves. */
type OutfitPieceDef = {
  El: (props: { className?: string }) => React.ReactNode;
  x: number;
  y: number;
  w: string;
  r: number;
  z: number;
  win: [number, number];
};

const OUTFIT: OutfitPieceDef[] = [
  { El: Hat, x: 27, y: 19, w: "32%", r: -8, z: 8, win: [0.945, 0.985] },
  { El: Knit, x: 74, y: 30, w: "33%", r: 9, z: 6, win: [0.9, 0.94] },
  { El: Coat, x: 46, y: 43, w: "50%", r: -4, z: 5, win: [0.89, 0.93] },
  { El: Bag, x: 23, y: 59, w: "26%", r: -10, z: 7, win: [0.93, 0.97] },
  { El: Jeans, x: 47, y: 67, w: "26%", r: -3, z: 4, win: [0.91, 0.95] },
  { El: Sneaker, x: 69, y: 74, w: "42%", r: 6, z: 9, win: [0.92, 0.96] },
];

function OutfitComposition({ p }: { p: MotionValue<number> }) {
  return (
    <div className="absolute inset-0">
      {OUTFIT.map((piece, i) => (
        <OutfitPiece key={i} p={p} {...piece} />
      ))}
    </div>
  );
}

function OutfitPiece({
  p,
  El,
  x,
  y,
  w,
  r,
  z,
  win,
}: OutfitPieceDef & { p: MotionValue<number> }) {
  const opacity = useTransform(p, [win[0], win[0] + 0.02], [0, 1]);
  const ty = useTransform(p, win, [20, 0]);
  const scale = useTransform(p, win, [0.8, 1]);

  return (
    <motion.div
      style={{ left: `${x}%`, top: `${y}%`, width: w, x: "-50%", y: "-50%", zIndex: z }}
      className="absolute"
    >
      <motion.div style={{ opacity, y: ty, scale, rotate: r }}>
        <El className="h-auto w-full drop-shadow-[0_14px_24px_rgba(27,26,23,0.16)]" />
      </motion.div>
    </motion.div>
  );
}

/* Same composition, fully resolved — for the reduced-motion fallback. */
function StaticOutfit() {
  const done = useMotionValue(1);
  return <OutfitComposition p={done} />;
}

/* --------------------------------------------------------- Ghost word --- */

function GhostWord({
  p,
  word,
  window: w,
}: {
  p: MotionValue<number>;
  word: string;
  window: [number, number];
}) {
  const fadeIn = w[0] === 0 ? 0 : w[0] + 0.04;
  const fadeOut = w[1] >= 1 ? 1 : w[1] - 0.04;
  const opacity = useTransform(
    p,
    [w[0], fadeIn, fadeOut, w[1]],
    [w[0] === 0 ? 1 : 0, 1, 1, w[1] >= 1 ? 1 : 0],
  );
  const x = useTransform(p, w, ["6%", "-6%"]);

  return (
    <motion.div
      aria-hidden
      style={{ opacity, x }}
      className="pointer-events-none absolute left-1/2 top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[15vw] italic leading-none text-clay/[0.06] lg:text-[11vw]"
    >
      {word}
    </motion.div>
  );
}

/* ------------------------------------------------------------ Caption --- */

function Caption({
  p,
  window: w,
  kicker,
  title,
  body,
  cta = false,
}: {
  p: MotionValue<number>;
  window: [number, number, number, number];
  kicker: string;
  title: string;
  body: string;
  cta?: boolean;
}) {
  const opacity = useTransform(p, w, [0, 1, 1, 0]);
  const y = useTransform(p, w, [34, 0, 0, -34]);
  const pointerEvents = useTransform(opacity, (v) =>
    v > 0.5 ? ("auto" as const) : ("none" as const),
  );

  return (
    <motion.div
      style={{ opacity, y, pointerEvents }}
      className="absolute inset-x-6 top-[6svh] z-40 mx-auto max-w-xl text-center"
    >
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
        {kicker}
      </p>
      <h2 className="mt-2.5 font-display text-3xl leading-tight text-ink sm:text-5xl">
        {title}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
        {body}
      </p>
      {cta && (
        <motion.span
          className="mt-5 inline-block"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.98 }}
        >
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            Start trying on for free
          </Link>
        </motion.span>
      )}
    </motion.div>
  );
}

/* ----------------------------------------------------------- Look chip -- */

function LookChip({
  opacity,
  label,
}: {
  p?: MotionValue<number>;
  opacity: MotionValue<number>;
  label: string;
}) {
  return (
    <motion.div
      style={{ opacity }}
      className="absolute bottom-[7svh] left-1/2 z-20 -translate-x-1/2 rounded-full border border-line bg-paper px-5 py-2 font-display text-sm italic text-ink shadow-sm"
    >
      {label}
    </motion.div>
  );
}

/* ---------------------------------------------- Reduced-motion fallback -- */

function StaticHero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-3xl px-6 py-20 text-center lg:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-clay" />
          Virtual try on, powered by AI
        </span>
        <h1 className="mt-6 font-display text-5xl leading-[1.05] tracking-tight text-ink sm:text-7xl">
          See it on <span className="italic text-clay">you</span>, before you
          buy.
        </h1>
        <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-muted">
          FitCheck turns your closet into a digital wardrobe, then styles it into
          cohesive outfits you’ll actually wear — before you ever check out.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            Start trying on for free
          </Link>
          <a
            href="#features"
            className="inline-flex items-center justify-center rounded-full border border-line bg-paper px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
          >
            Explore features
          </a>
        </div>
        <div className="relative mx-auto mt-14 aspect-[9/19] w-full max-w-[260px] overflow-hidden rounded-[2.4rem] border-[6px] border-ink bg-ivory shadow-[0_40px_80px_-40px_rgba(27,26,23,0.5)]">
          <div className="absolute inset-0 bg-gradient-to-b from-paper to-ivory" />
          <span
            aria-hidden
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[3.4rem] italic leading-none text-clay/[0.07]"
          >
            the look
          </span>
          <StaticOutfit />
          <div className="absolute left-1/2 top-2 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-ink" />
          <div className="absolute inset-x-0 top-0 z-[8] flex h-12 items-end justify-between px-4 pb-1.5">
            <span className="font-display text-[0.78rem] italic text-ink">
              FitCheck
            </span>
            <span className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted">
              Your look
            </span>
          </div>
          <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between rounded-2xl bg-ink/85 px-4 py-3 backdrop-blur">
            <div className="flex flex-col">
              <span className="font-display text-sm italic text-ivory">
                Everyday look
              </span>
              <span className="mt-0.5 text-[0.65rem] font-medium text-ivory/80">
                6 pieces · styled for you
              </span>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ivory/15 text-ivory">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M12 20s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 7.8 3.7 3.7 0 0 1 19 10.7c0 5-7 9.3-7 9.3Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Hooks --- */

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}
