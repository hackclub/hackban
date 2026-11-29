"use client";

import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { confetti } from "~/app/_components/confetti";
import { Icon, Logo } from "~/app/_components/ui";

// Small toys sprinkled through the landing page. All of it is client-only state.

/** The nav logo: click it for a spin and a little burst. */
export function LogoToy() {
  const [spin, setSpin] = useState(0);
  return (
    <span
      role="presentation"
      onClick={(e) => {
        e.preventDefault();
        setSpin((s) => s + 1);
        confetti(e.currentTarget, 14);
      }}
      className="inline-flex transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.3,1.4)]"
      style={{ transform: `rotate(${spin * 360}deg)` }}
    >
      <Logo />
    </span>
  );
}

/**
 * The Hackban mark, big: it tilts toward the pointer, its two cards can be
 * dragged and spring home, and a tap swaps their heights like cards moving.
 */
export function HeroLogo() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const spring = { stiffness: 160, damping: 16 };
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [14, -14]), spring);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-16, 16]), spring);
  const gx = useTransform(mx, [-0.5, 0.5], ["15%", "85%"]);
  const gy = useTransform(my, [-0.5, 0.5], ["15%", "85%"]);
  const glare = useMotionTemplate`radial-gradient(55% 55% at ${gx} ${gy}, #ffffff38, transparent 70%)`;
  const [swapped, setSwapped] = useState(false);
  // Releasing a dragged card also ends a tap on the square; don't count that one.
  const dragged = useRef(false);
  const tall = "56.25%";
  const short = "34.375%";
  return (
    <div className="hidden shrink-0 select-none lg:block" style={{ perspective: 1000 }} aria-hidden>
      <motion.div animate={reduce ? undefined : { y: [0, -12, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
        <motion.div
          ref={ref}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            mx.set((e.clientX - r.left) / r.width - 0.5);
            my.set((e.clientY - r.top) / r.height - 0.5);
          }}
          onPointerLeave={() => {
            mx.set(0);
            my.set(0);
          }}
          onTap={() => {
            if (dragged.current) return;
            setSwapped((v) => !v);
            if (ref.current) confetti(ref.current, 26);
          }}
          whileTap={{ scale: 0.97 }}
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          className="relative h-[300px] w-[300px] cursor-pointer rounded-[56px] bg-[#ec3750] shadow-[0_50px_80px_-35px_#c8243bcc,0_24px_40px_-24px_#17171d66] xl:h-[340px] xl:w-[340px] xl:rounded-[64px]"
        >
          <motion.div className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: glare }} />
          {[
            { left: "18.75%", h: swapped ? short : tall },
            { left: "54.6875%", h: swapped ? tall : short },
          ].map((b, i) => (
            <motion.div
              key={i}
              drag
              dragSnapToOrigin
              onDragStart={() => (dragged.current = true)}
              onDragEnd={() => setTimeout(() => (dragged.current = false), 80)}
              dragElastic={0.5}
              dragTransition={{ bounceStiffness: 400, bounceDamping: 18 }}
              whileHover={{ scale: 1.04 }}
              whileDrag={{ scale: 1.08, rotate: i ? 5 : -5, boxShadow: "0 24px 40px -12px #17171d66" }}
              animate={{ height: b.h }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="absolute top-[18.75%] w-[26.5625%] cursor-grab rounded-[18px] bg-white shadow-[0_6px_14px_-6px_#8f1a2a99] active:cursor-grabbing xl:rounded-[21px]"
              style={{ left: b.left, z: 40 }}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

const KEYS = [
  ["e", "Quick edit", "#338eda"],
  ["d", "Done", "#33d6a6"],
  ["/", "Search", "#ff8c37"],
  ["q", "My cards", "#a633d6"],
  ["1", "Labels", "#ec3750"],
] as const;

/** Keycaps that press down when clicked or when you type the key. */
export function KeyCaps() {
  const [down, setDown] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const press = (k: string) => {
    setDown(k);
    setLast(k);
    setTimeout(() => setDown((d) => (d === k ? null : d)), 140);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.matches("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const r = ref.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) return;
      const k = /^[0-9]$/.test(e.key) ? "1" : e.key;
      if (KEYS.some(([x]) => x === k)) {
        if (k === "/") e.preventDefault();
        press(k);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const label = KEYS.find(([k]) => k === last)?.[1];
  return (
    <div ref={ref} className="flex flex-col items-center gap-6 p-8 sm:p-12">
      <div className="flex flex-wrap items-end justify-center gap-3">
        {KEYS.map(([k, name, color], i) => {
          const isDown = down === k;
          return (
            <button key={k} onClick={() => press(k)} className="flex flex-col items-center gap-2 focus-visible:outline-none" style={{ transform: `translateY(${[0, -10, 4, -6, 2][i]}px)` }}>
              <kbd
                className="grid h-16 min-w-16 place-items-center rounded-[14px] bg-white px-4 font-[family-name:var(--font-phantom)] text-2xl font-bold text-[#17171d] transition-[transform,box-shadow] duration-75"
                style={{
                  transform: isDown ? "translateY(4px)" : undefined,
                  boxShadow: isDown ? `0 0 0 ${color}, 0 2px 6px -2px #17171d40, 0 0 0 1px #17171d1a` : `0 4px 0 ${color}, 0 6px 14px -4px #17171d40, 0 0 0 1px #17171d1a`,
                }}
              >
                {k === "1" ? "1–0" : k}
              </kbd>
              <span className="text-xs font-semibold text-[#3c4858]">{name}</span>
            </button>
          );
        })}
      </div>
      <p className="h-5 text-sm text-[#3c4858]" aria-live="polite">
        {label ? (
          <motion.span key={`${last}${down}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="inline-block">
            <b className="text-[#17171d]">{label}</b>. Try it on the board up top.
          </motion.span>
        ) : (
          "Go on, press one."
        )}
      </p>
    </div>
  );
}

function Check({ done, onClick }: { done: boolean; onClick: (el: HTMLElement) => void }) {
  return (
    <button
      role="checkbox"
      aria-checked={done}
      aria-label={done ? "Mark incomplete" : "Mark complete"}
      onClick={(e) => onClick(e.currentTarget)}
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${done ? "animate-check-pop border-[#33d6a6] bg-[#33d6a6] text-white" : "border-[#8492a6] hover:border-[#17171d] hover:bg-[#17171d0a]"}`}
    >
      {done && (
        <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={3.5} aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

function Badge({ bg, fg, icon, children }: { bg: string; fg: string; icon?: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5" style={{ background: bg, color: fg }}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

const mini = "rounded-[12px] bg-white px-4 py-3 shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40]";
const miniTitle = "font-[family-name:var(--font-phantom)] text-base font-bold";

/** Blocked and repeating cards you can actually finish. */
export function BlockedToy() {
  const [swag, setSwag] = useState(false);
  const [handed, setHanded] = useState(false);
  const [plants, setPlants] = useState<"due" | "done">("due");
  const [weeks, setWeeks] = useState(0);
  return (
    <div className="relative mx-auto flex max-w-[22rem] flex-col gap-3 p-8 sm:p-12">
      <div className={mini}>
        <div className="flex items-center gap-2">
          <Check done={swag} onClick={(el) => { if (!swag) confetti(el); setSwag(!swag); if (swag) setHanded(false); }} />
          <span className={`${miniTitle} ${swag ? "text-[#8492a6] line-through" : ""}`}>Order the swag</span>
        </div>
        <div className="mt-2 flex h-6 text-xs font-semibold">
          <AnimatePresence>{!swag && <motion.span exit={{ opacity: 0, scale: 0.8 }}><Badge bg="#f1c40f" fg="#17171d" icon="blocked">Blocking</Badge></motion.span>}</AnimatePresence>
        </div>
      </div>
      <div className={`ml-6 h-5 w-px border-l-2 border-dashed transition-colors ${swag ? "border-[#33d6a6]" : "border-[#17171d33]"}`} aria-hidden />
      <div className={mini}>
        <div className="flex items-center gap-2">
          <Check done={handed} onClick={(el) => { if (!swag) return; if (!handed) confetti(el); setHanded(!handed); }} />
          <span className={`${miniTitle} ${handed ? "text-[#8492a6] line-through" : ""}`}>Hand out the swag</span>
        </div>
        <div className="mt-2 flex h-6 text-xs font-semibold">
          <AnimatePresence mode="wait">
            {swag ? (
              <motion.span key="ok" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}><Badge bg="#33d6a626" fg="#11785b" icon="checkCircle">Ready to go</Badge></motion.span>
            ) : (
              <motion.span key="no" exit={{ opacity: 0, scale: 0.8 }}><Badge bg="#ec3750" fg="#fff" icon="blocked">Blocked</Badge></motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className={`${mini} mt-4 rotate-[-2deg]`}>
        <div className="flex items-center gap-2">
          <Check
            done={plants === "done"}
            onClick={(el) => {
              if (plants === "done") return;
              confetti(el);
              setPlants("done");
              setTimeout(() => {
                setPlants("due");
                setWeeks((w) => w + 1);
              }, 1300);
            }}
          />
          <span className={miniTitle}>Water the plants</span>
        </div>
        <div className="mt-2 flex h-6 items-center gap-2 text-xs font-semibold">
          {plants === "done" ? (
            <Badge bg="#33d6a6" fg="#0b4a37" icon="check">Done! See you next week</Badge>
          ) : (
            <Badge bg="#338eda1f" fg="#1d5f99" icon="repeat">Every Friday</Badge>
          )}
          {weeks > 0 && <span className="text-[#3c4858]">{weeks} {weeks === 1 ? "week" : "weeks"} watered</span>}
        </div>
      </div>
      <p className="text-center text-xs text-[#3c4858]">{swag ? "Unblocked. That's the whole trick." : "Finish the swag to unblock check-in."}</p>
    </div>
  );
}

const CHATS = [
  ["Move everything due this week on Club Fair into Doing and assign me.", "Done. I moved 4 cards into Doing and added you to each one."],
  ["What's blocking the hackathon?", "Two cards: Book the venue (overdue by a day) and Order the swag, which is still blocking check-in."],
  ["Make a checklist for our first club meeting.", "Added a card to Up next with 6 items: room, snacks, intro slides, sign-up sheet, laptop chargers and a demo."],
  ["Archive everything in Done older than a month.", "Archived 11 cards. They're in the board's archive if you want any back. Nothing was deleted."],
] as const;

/** The MCP chat: click to ask the next question. */
export function ChatToy() {
  const [i, setI] = useState(0);
  const [typing, setTyping] = useState(false);
  const [q, a] = CHATS[i % CHATS.length]!;
  const next = () => {
    if (typing) return;
    setI((x) => x + 1);
    setTyping(true);
    setTimeout(() => setTyping(false), 1100);
  };
  return (
    <div className="mx-auto flex min-h-[19rem] max-w-[26rem] flex-col gap-3 p-8 text-[15px] leading-snug sm:p-12">
      <AnimatePresence mode="popLayout">
        <motion.p key={`q${i}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-[85%] self-end rounded-[20px] rounded-br-[6px] bg-[#1f6fb2] px-4 py-3 text-white shadow-[0_6px_14px_-6px_#1f6fb2]">
          {q}
        </motion.p>
        {typing ? (
          <motion.p key={`t${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="lp-typing flex w-fit gap-1 rounded-[20px] rounded-bl-[6px] bg-white px-4 py-4 shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40]" aria-label="Typing">
            <span className="h-2 w-2 rounded-full bg-[#8492a6]" />
            <span className="h-2 w-2 rounded-full bg-[#8492a6]" />
            <span className="h-2 w-2 rounded-full bg-[#8492a6]" />
          </motion.p>
        ) : (
          <motion.p key={`a${i}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-[85%] rounded-[20px] rounded-bl-[6px] bg-white px-4 py-3 text-[#17171d] shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40]">
            {a}
          </motion.p>
        )}
      </AnimatePresence>
      <button onClick={next} disabled={typing} className="mt-auto flex items-center gap-1.5 self-center rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#3c4858] shadow-[0_1px_2px_#17171d26] transition-transform hover:text-[#17171d] active:scale-95 disabled:opacity-60">
        <Icon name="comment" size={12} /> Ask another
      </button>
    </div>
  );
}

const CREW = [
  ["SB", "Sam", "#7a2ba0"],
  ["AK", "Ari", "#1f6fb2"],
  ["JR", "Jo", "#17171d"],
  ["TL", "Tal", "#1f845a"],
  ["MO", "Mo", "#c8243b"],
] as const;
const MOVES = ["moved this to Doing", "added a checklist", "set the due date", "joined this card", "added the Design label"];

/** Live updates: click the card and a teammate does something to it. */
export function LiveToy() {
  const [n, setN] = useState(0);
  const [joined, setJoined] = useState<number[]>([0]);
  const who = CREW[n % CREW.length]!;
  return (
    <div className="relative mx-auto max-w-[22rem] p-8 sm:p-12">
      <button
        onClick={(e) => {
          setN((x) => x + 1);
          const next = (n + 1) % CREW.length;
          setJoined((j) => (j.includes(next) ? j : [...j, next]));
          confetti(e.currentTarget, 10);
        }}
        className={`${mini} block w-full text-left transition-transform hover:-translate-y-0.5 active:scale-[0.98]`}
      >
        <span className={`${miniTitle} block`}>Pick a hackathon theme</span>
        <span className="mt-2 flex items-center text-xs font-semibold">
          <Badge bg="#33d6a626" fg="#11785b">
            <span className="lp-pulse h-1.5 w-1.5 rounded-full bg-[#33d6a6]" />
            Live
          </Badge>
          <span className="ml-auto flex -space-x-1.5">
            {joined.map((j) => (
              <motion.span key={j} initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-6 w-6 place-items-center rounded-full text-[9px] font-bold text-white ring-2 ring-white" style={{ background: CREW[j]![2] }}>
                {CREW[j]![0]}
              </motion.span>
            ))}
          </span>
        </span>
      </button>
      <AnimatePresence mode="wait">
        <motion.p
          key={n}
          initial={{ opacity: 0, y: 8, scale: 0.96, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4 }}
          className="mt-4 ml-auto flex w-fit items-center gap-2 rounded-full bg-[#17171d] py-1.5 pr-4 pl-1.5 text-[13px] text-white shadow-[0_10px_20px_-8px_#17171d80]"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold" style={{ background: who[2] }}>{who[0]}</span>
          {who[1]} {MOVES[n % MOVES.length]} · just now
        </motion.p>
      </AnimatePresence>
      <p className="mt-3 text-center text-xs text-[#3c4858]">Click the card to make something happen.</p>
    </div>
  );
}

const TRELLO = [
  ["Club fair", "#ec3750"],
  ["Order swag", "#33d6a6"],
  ["Fix the website", "#f1c40f"],
] as const;

/** Trello → Hackban: click Import and the cards hop across. */
export function ImportToy() {
  const [moved, setMoved] = useState(0);
  const run = () => {
    if (moved === TRELLO.length) return setMoved(0);
    TRELLO.forEach((_, i) => setTimeout(() => setMoved(i + 1), i * 260));
  };
  return (
    <div className="flex min-w-0 flex-col items-center gap-5">
      <div className="flex min-w-0 items-center justify-center gap-3 sm:gap-4">
        <div className="min-h-[124px] w-32 rotate-[-4deg] space-y-1.5 rounded-[14px] bg-[#ffffff26] p-2 ring-1 ring-[#ffffff4d] sm:w-40">
          {TRELLO.slice(moved).map(([t]) => (
            <motion.div layoutId={`imp-${t}`} key={t} className="rounded-[8px] bg-[#ffffff33] px-2 py-1.5 text-[12px] font-semibold text-[#e6f1fb]">{t}</motion.div>
          ))}
        </div>
        <Icon name="back" size={28} className={`shrink-0 rotate-180 transition-transform ${moved > 0 && moved < TRELLO.length ? "translate-x-1" : ""}`} />
        <div className="min-h-[124px] w-32 rotate-[3deg] space-y-1.5 rounded-[14px] bg-white p-2 shadow-[0_18px_30px_-10px_#0b3a66] sm:w-40">
          {TRELLO.slice(0, moved).map(([t, c]) => (
            <motion.div layoutId={`imp-${t}`} key={t} className="rounded-[8px] bg-[#f6f7fb] px-2 py-1.5">
              <span className="mb-1 block h-1.5 w-6 rounded-full" style={{ background: c }} />
              <span className="block font-[family-name:var(--font-phantom)] text-[12px] font-bold text-[#17171d]">{t}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <button onClick={run} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#1f6fb2] shadow-[0_6px_16px_-6px_#0b3a66] transition-transform hover:-translate-y-0.5 active:scale-95">
        <Icon name={moved === TRELLO.length ? "repeat" : "download"} size={14} />
        {moved === TRELLO.length ? "Run it again" : "Import"}
      </button>
    </div>
  );
}

/** Copy button for the setup snippet. */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async (e) => {
        const el = e.currentTarget;
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          confetti(el, 12);
          setTimeout(() => setCopied(false), 1600);
        } catch {}
      }}
      className="absolute top-4 right-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-[#e0e6ed] transition-colors hover:bg-white/20"
    >
      <Icon name={copied ? "check" : "copy"} size={12} />
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
