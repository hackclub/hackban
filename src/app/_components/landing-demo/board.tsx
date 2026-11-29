"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { confetti } from "~/app/_components/confetti";
import { AutoTextarea, Button, Icon, IconButton, MenuItem, MenuSep, Popover, dueState, dueStyles, inputCls, labelStyle, usePopoverState } from "~/app/_components/ui";

import { CardFace, CheckCircle, DemoAvatar, burst, dayAt, shortDate } from "./card";
import { BACKGROUNDS, COVERS, LABELS, ME, PEOPLE, TRIES, initialBoard, type DemoBoard, type DemoCard, type DemoList, type Try } from "./data";
import { CardModal, QuickEdit, type Actions } from "./panels";

type Filters = { q: string; members: string[]; labels: string[]; due: string[] };
const NO_FILTERS: Filters = { q: "", members: [], labels: [], due: [] };
const active = (f: Filters) => !!f.q || f.members.length + f.labels.length + f.due.length > 0;

type Toast = { id: number; who?: string; text: string; undo?: () => void };

// Server render and first client render share this "today", so hydration matches; the effect below swaps in the real date.
const FIXED_TODAY = Date.UTC(2026, 11, 1);
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** What teammate Sam does while you play, to show live updates. */
const SAM: { card: string; text: string; apply: (c: DemoCard) => DemoCard }[] = [
  {
    card: "swag",
    text: "checked off T-shirts on Order the swag",
    apply: (c) => ({ ...c, checklist: c.checklist.map((i) => (i.id === "s2" ? { ...i, done: true } : i)) }),
  },
  {
    card: "venue",
    text: "commented on Book the venue",
    apply: (c) => ({ ...c, comments: [{ id: "sam1", who: "sam", text: "Contract's signed. We have a venue!", when: "just now" }, ...c.comments] }),
  },
  {
    card: "site",
    text: "checked off Signup form on Redesign the club website",
    apply: (c) => ({ ...c, checklist: c.checklist.map((i) => (i.id === "w4" ? { ...i, done: true } : i)) }),
  },
];

export function DemoBoard() {
  const [board, setBoard] = useState<DemoBoard>(initialBoard);
  const [today, setToday] = useState(FIXED_TODAY);
  const [view, setView] = useState<"board" | "table">("board");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [labelsOpen, setLabelsOpen] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [quick, setQuick] = useState<{ id: string; rect: DOMRect } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tried, setTried] = useState<Set<Try>>(() => new Set());
  const [flash, setFlash] = useState<string | null>(null);
  const [composer, setComposer] = useState<{ list: string; at: "top" | "bottom" } | null>(null);
  const hovered = useRef<string | null>(null);
  const inside = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => setToday(startOfToday()), []);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4500);
  }, []);

  const tryIt = useCallback((t: Try) => {
    setTried((s) => {
      if (s.has(t)) return s;
      const n = new Set(s).add(t);
      if (n.size === TRIES.length && rootRef.current) {
        const r = rootRef.current.getBoundingClientRect();
        for (let i = 0; i < 5; i++) setTimeout(() => confetti({ x: r.left + (r.width * (i + 1)) / 6, y: r.top + 80 }, 36), i * 120);
      }
      return n;
    });
  }, []);

  const listOf = useCallback((id: string, b = board) => Object.keys(b.order).find((l) => b.order[l]!.includes(id)), [board]);

  const actions: Actions = useMemo(() => {
    const update = (id: string, fn: (c: DemoCard) => DemoCard) =>
      setBoard((b) => (b.cards[id] ? { ...b, cards: { ...b.cards, [id]: fn(b.cards[id]) } } : b));
    return {
      update,
      complete: (id, v, el) => {
        if (v) {
          burst(el ?? document.querySelector<HTMLElement>(`[data-demo-card="${id}"]`));
          tryIt("complete");
        }
        update(id, (c) => ({ ...c, done: v }));
        const c = board.cards[id];
        // Repeating cards read as done for a beat, then roll to next week like the real ones.
        if (v && c?.repeat && c.due !== undefined)
          setTimeout(() => update(id, (x) => (x.done ? { ...x, done: false, due: (x.due ?? 0) + 7 } : x)), 1500);
      },
      toggleLabel: (id, label) => update(id, (c) => ({ ...c, labels: c.labels.includes(label) ? c.labels.filter((l) => l !== label) : [...c.labels, label] })),
      toggleMember: (id, who) => update(id, (c) => ({ ...c, members: c.members.includes(who) ? c.members.filter((m) => m !== who) : [...c.members, who] })),
      moveTo: (id, to) =>
        setBoard((b) => {
          const from = Object.keys(b.order).find((l) => b.order[l]!.includes(id));
          if (!from || from === to) return b;
          if (to === "done") setTimeout(() => burst(document.querySelector<HTMLElement>(`[data-demo-card="${id}"]`), 30), 50);
          return { ...b, order: { ...b.order, [from]: b.order[from]!.filter((x) => x !== id), [to]: [...b.order[to]!, id] } };
        }),
      archive: (id) => {
        update(id, (c) => ({ ...c, archived: true }));
        toast({ text: "Card archived.", undo: () => update(id, (c) => ({ ...c, archived: false })) });
      },
      open: (id) => {
        setOpenId(id);
        if (id) tryIt("open");
      },
    };
  }, [board.cards, toast, tryIt]);

  // Board keyboard shortcuts, same keys as the real board (board-view.tsx).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.matches("input, textarea, select") || t.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("[data-popover]") || openId || quick || !inside.current) return;
      const done = (k: Try = "key") => {
        e.preventDefault();
        tryIt(k);
      };
      if (e.key === "q") {
        setFilters((f) => ({ ...f, members: f.members.includes(ME) ? f.members.filter((m) => m !== ME) : [...f.members, ME] }));
        done("filter");
        return;
      }
      if (e.key === "x") return setFilters(NO_FILTERS);
      const id = hovered.current;
      const card = id ? board.cards[id] : null;
      if (!card) return;
      const el = document.querySelector<HTMLElement>(`[data-demo-card="${card.id}"]`);
      if (e.key === "d") {
        actions.complete(card.id, !card.done, el);
        done();
      } else if (e.key === " ") {
        actions.toggleMember(card.id, ME);
        done();
      } else if (e.key === "c") {
        actions.archive(card.id);
        hovered.current = null;
        done();
      } else if (e.key === "e" && el) {
        setQuick({ id: card.id, rect: el.getBoundingClientRect() });
        tryIt("quick");
        done();
      } else if (e.key === "Enter") {
        actions.open(card.id);
        done();
      } else if (/^[0-9]$/.test(e.key)) {
        const label = LABELS[(Number(e.key) + 9) % 10];
        if (label) {
          actions.toggleLabel(card.id, label.id);
          done();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, board.cards, openId, quick, tryIt]);

  // Once you've started playing, Sam joins in now and then.
  const played = tried.size > 0;
  useEffect(() => {
    if (!played) return;
    let step = 0;
    const tick = setInterval(() => {
      const s = SAM[step++];
      if (!s) return clearInterval(tick);
      setBoard((b) => {
        const c = b.cards[s.card];
        return c && !c.archived ? { ...b, cards: { ...b.cards, [s.card]: s.apply(c) } } : b;
      });
      setFlash(s.card);
      setTimeout(() => setFlash(null), 1400);
      toast({ who: "sam", text: `Sam ${s.text}` });
    }, 13000);
    return () => clearInterval(tick);
  }, [played, toast]);

  const visible = useCallback(
    (c: DemoCard) => {
      if (c.archived) return false;
      if (!active(filters)) return true;
      if (filters.q && !c.title.toLowerCase().includes(filters.q.toLowerCase())) return false;
      if (filters.members.length && !filters.members.some((m) => (m === "none" ? c.members.length === 0 : c.members.includes(m)))) return false;
      if (filters.labels.length && !filters.labels.some((l) => (l === "none" ? c.labels.length === 0 : c.labels.includes(l)))) return false;
      if (filters.due.length) {
        const s = c.due === undefined ? "none" : c.done ? "complete" : c.due < 0 ? "overdue" : c.due <= 7 ? "week" : "later";
        if (!filters.due.includes(s)) return false;
      }
      return true;
    },
    [filters],
  );

  const listName = openId ? (board.lists.find((l) => l.id === listOf(openId))?.name ?? "") : "";
  const quickCard = quick ? board.cards[quick.id] : null;

  return (
    <div
      ref={rootRef}
      className="lp-demo"
      onMouseEnter={() => (inside.current = true)}
      onMouseLeave={() => {
        inside.current = false;
        hovered.current = null;
      }}
    >
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[14px] text-[var(--color-text)] shadow-[0_30px_60px_-20px_#17171d80,0_0_1px_#17171d55] transition-[background] duration-500 sm:h-[640px]" style={{ background: board.bg }}>
        <TopBar filters={filters} setFilters={setFilters} />
        <BoardBar board={board} setBoard={setBoard} filters={filters} setFilters={setFilters} view={view} setView={setView} tryIt={tryIt} />
        {view === "board" ? (
          <Lists
            board={board}
            setBoard={setBoard}
            today={today}
            visible={visible}
            labelsOpen={labelsOpen}
            toggleLabels={() => setLabelsOpen((v) => !v)}
            actions={actions}
            flash={flash}
            hovered={hovered}
            composer={composer}
            setComposer={setComposer}
            onQuick={(id, rect) => {
              setQuick({ id, rect });
              tryIt("quick");
            }}
            tryIt={tryIt}
          />
        ) : (
          <Table board={board} today={today} visible={visible} actions={actions} hovered={hovered} />
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                className="pointer-events-auto flex items-center gap-2 rounded-full bg-[#17171d] py-1.5 pr-2 pl-1.5 text-[13px] text-white shadow-[0_10px_20px_-8px_#17171d80]"
              >
                {t.who ? <DemoAvatar id={t.who} size={22} /> : <span className="w-1.5" />}
                <span className="pr-2">{t.text}</span>
                {t.undo && (
                  <button
                    onClick={() => {
                      t.undo?.();
                      setToasts((ts) => ts.filter((x) => x.id !== t.id));
                    }}
                    className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold hover:bg-white/25"
                  >
                    Undo
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <Tries tried={tried} onReset={() => { setBoard(initialBoard()); setFilters(NO_FILTERS); setTried(new Set()); }} />

      <CardModal card={openId ? (board.cards[openId] ?? null) : null} board={board} today={today} listName={listName} actions={actions} onClose={() => setOpenId(null)} />
      {quick && quickCard && <QuickEdit card={quickCard} board={board} rect={quick.rect} actions={actions} onClose={() => setQuick(null)} />}
    </div>
  );
}

// ---------- App bar (header.tsx) ----------

function TopBar({ filters, setFilters }: { filters: Filters; setFilters: (f: Filters) => void }) {
  const bell = usePopoverState();
  const btn = "flex h-8 items-center rounded-[3px] px-2.5 text-sm font-medium text-white transition-colors hover:bg-white/20";
  return (
    <div className="flex h-12 shrink-0 items-center gap-1 bg-black/40 px-2">
      <span className="flex h-8 items-center gap-1.5 rounded-[3px] px-1.5 text-[17px] font-bold text-white">
        <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden>
          <rect width="32" height="32" rx="6" fill="#ec3750" />
          <rect x="6" y="6" width="8.5" height="18" rx="2" fill="#fff" />
          <rect x="17.5" y="6" width="8.5" height="11" rx="2" fill="#fff" />
        </svg>
        Hackban
      </span>
      <span className={`${btn} max-sm:hidden`}>Recent <Icon name="chevronDown" size={14} /></span>
      <span className={`${btn} max-sm:hidden`}>Starred <Icon name="chevronDown" size={14} /></span>
      <span className="ml-1 flex h-8 items-center rounded-[3px] bg-white/20 px-3 text-sm font-medium text-white max-sm:hidden">Create</span>
      <div className="flex-1" />
      <label className="flex h-8 w-40 items-center gap-2 rounded-[4px] bg-white/20 px-2 text-sm text-white focus-within:bg-white focus-within:text-[#172b4d] sm:w-56">
        <Icon name="search" size={14} />
        <input
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          placeholder="Search"
          aria-label="Search cards"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-white/80 focus:placeholder:text-[#44546f]"
        />
      </label>
      <button onClick={bell.toggle} className="relative flex h-8 w-8 items-center justify-center rounded-full text-white hover:bg-white/20" aria-label="Notifications">
        <Icon name="bell" />
        <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#f87168]" />
      </button>
      <span className="ml-1 rounded-full p-0.5">
        <DemoAvatar id={ME} size={28} />
      </span>
      <Popover anchor={bell.anchor} open={bell.open} onClose={bell.close} title="Notifications" width={360}>
        {[
          ["jo", "Jo Reyes commented on Book the venue", "2 hours ago"],
          ["sam", "Sam Brooks added you to Redesign the club website", "yesterday"],
          ["ari", "Ari Kim moved Weekly club check-in to Doing", "2 days ago"],
        ].map(([who, text, when]) => (
          <div key={text} className="-mx-3 flex items-start gap-3 px-3 py-2 hover:bg-[var(--color-neutral)]">
            <DemoAvatar id={who!} size={28} />
            <div className="text-sm">
              {text}
              <div className="text-xs text-[var(--color-text-subtlest)]">{when}</div>
            </div>
          </div>
        ))}
      </Popover>
    </div>
  );
}

// ---------- Board header (board-header.tsx) ----------

const VIS = {
  private: { icon: "lock", label: "Private", desc: "Only board members can see this board." },
  workspace: { icon: "people", label: "Workspace", desc: "All members of the workspace can see and edit this board." },
  public: { icon: "globe", label: "Public", desc: "Anyone on the internet can see this board. Only board members can edit." },
} as const;

const hdrBtn = "flex h-8 shrink-0 items-center gap-1.5 rounded-[3px] px-2.5 text-sm font-medium text-white transition-colors hover:bg-white/20";

function BoardBar({
  board,
  setBoard,
  filters,
  setFilters,
  view,
  setView,
  tryIt,
}: {
  board: DemoBoard;
  setBoard: React.Dispatch<React.SetStateAction<DemoBoard>>;
  filters: Filters;
  setFilters: (f: Filters) => void;
  view: "board" | "table";
  setView: (v: "board" | "table") => void;
  tryIt: (t: Try) => void;
}) {
  const vis = usePopoverState();
  const filter = usePopoverState();
  const share = usePopoverState();
  const menu = usePopoverState();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(board.name);
  const [copied, setCopied] = useState(false);
  useEffect(() => setName(board.name), [board.name]);
  const mine = filters.members.includes(ME);
  const on = active(filters);
  const count = filters.members.length + filters.labels.length + filters.due.length + (filters.q ? 1 : 0);
  const save = () => {
    setEditing(false);
    const n = name.trim();
    if (n) setBoard((b) => ({ ...b, name: n }));
    else setName(board.name);
  };
  const tog = (k: "members" | "labels" | "due", v: string) => {
    setFilters({ ...filters, [k]: filters[k].includes(v) ? filters[k].filter((x) => x !== v) : [...filters[k], v] });
    if (k === "members" && v === ME) tryIt("filter");
  };
  const v = VIS[board.visibility];

  return (
    <div className="flex h-14 shrink-0 items-center gap-1 overflow-x-auto bg-black/30 px-3 [scrollbar-width:none]">
      {editing ? (
        <input
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          value={name}
          size={Math.max(4, name.length)}
          onChange={(e) => setName(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") {
              setName(board.name);
              setEditing(false);
            }
          }}
          className="h-8 rounded-[3px] bg-[var(--color-surface)] px-2.5 text-lg font-bold text-[var(--color-text)] shadow-[inset_0_0_0_2px_var(--color-focus)] outline-none"
        />
      ) : (
        <h3 onClick={() => setEditing(true)} className="h-8 shrink-0 cursor-pointer rounded-[3px] px-2.5 text-lg leading-8 font-bold whitespace-nowrap text-white hover:bg-white/20">
          {board.name}
        </h3>
      )}
      <button
        onClick={(e) => {
          if (!board.starred) burst(e.currentTarget, 12);
          setBoard((b) => ({ ...b, starred: !b.starred }));
        }}
        className={`${hdrBtn} w-8 justify-center px-0 ${board.starred ? "text-[#f5cd47]" : ""}`}
        aria-label={board.starred ? "Unstar board" : "Star board"}
        aria-pressed={board.starred}
      >
        <Icon name={board.starred ? "star" : "starOutline"} className="transition-transform active:scale-125" />
      </button>
      <button onClick={vis.toggle} className={`${hdrBtn} w-8 justify-center px-0`} title={v.label} aria-label={`Visibility: ${v.label}`}>
        <Icon name={v.icon} />
      </button>
      <div role="group" aria-label="View" className="ml-1 flex h-8 shrink-0 items-center rounded-[4px] bg-black/20 p-0.5">
        {(["board", "table"] as const).map((k) => (
          <button
            key={k}
            aria-pressed={view === k}
            onClick={() => setView(k)}
            className={`flex h-7 items-center gap-1.5 rounded-[3px] px-2 text-sm font-medium capitalize transition-colors ${view === k ? "bg-[#dcdfe4] text-[#172b4d]" : "text-white hover:bg-white/20"}`}
          >
            <Icon name={k} size={14} /> <span className="hidden md:inline">{k}</span>
          </button>
        ))}
      </div>
      <div className="flex-1" />
      {on && (
        <button onClick={() => setFilters(NO_FILTERS)} className={`${hdrBtn} animate-pop-in`}>
          Clear all
        </button>
      )}
      <button onClick={() => tog("members", ME)} className={`${hdrBtn} ${mine ? "bg-[#dcdfe4] text-[#172b4d]! hover:bg-white" : ""}`} title="Only show cards assigned to me (q)">
        <Icon name="user" /> <span className="max-sm:hidden">My cards</span>
      </button>
      <button onClick={filter.toggle} className={`${hdrBtn} ${on ? "bg-[#dcdfe4] text-[#172b4d]! hover:bg-white" : ""}`}>
        <Icon name="filter" /> <span className="max-sm:hidden">Filters</span>
        {on && <span className="rounded-full bg-[var(--color-brand)] px-1.5 text-xs text-[var(--color-on-brand)]">{count}</span>}
      </button>
      <span className="mx-1 h-5 w-px shrink-0 bg-white/30 max-md:hidden" />
      <div className="flex shrink-0 -space-x-1 max-md:hidden">
        {Object.keys(PEOPLE).map((id) => (
          <button key={id} onClick={() => tog("members", id)} className="relative rounded-full transition-transform hover:z-10 hover:-translate-y-0.5" title={`Filter to ${PEOPLE[id]!.name}`}>
            <DemoAvatar id={id} size={28} ring />
            {id === "sam" && <span className="lp-pulse absolute right-0 bottom-0 h-2 w-2 rounded-full bg-[#4bce97] ring-2 ring-white" title="Viewing now" />}
          </button>
        ))}
      </div>
      <button onClick={share.toggle} className="ml-2 flex h-8 shrink-0 items-center gap-1.5 rounded-[3px] bg-[var(--color-neutral-bold)] px-3 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)]">
        <Icon name="people" /> <span className="max-sm:hidden">Share</span>
      </button>
      <button onClick={menu.toggle} className={`${hdrBtn} w-8 justify-center px-0`} aria-label="Show menu">
        <Icon name="more" />
      </button>

      <Popover anchor={vis.anchor} open={vis.open} onClose={vis.close} title="Change visibility">
        {(Object.keys(VIS) as (keyof typeof VIS)[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              setBoard((b) => ({ ...b, visibility: k }));
              vis.close();
            }}
            className="-mx-3 block w-[calc(100%+24px)] px-3 py-2 text-left hover:bg-[var(--color-neutral)]"
          >
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Icon name={VIS[k].icon} size={14} /> {VIS[k].label} {board.visibility === k && "✓"}
            </span>
            <span className="block text-xs text-[var(--color-text-subtle)]">{VIS[k].desc}</span>
          </button>
        ))}
      </Popover>

      <Popover anchor={filter.anchor} open={filter.open} onClose={filter.close} title="Filter" width={320}>
        <div className="pb-1 text-sm">
          <input autoFocus className={inputCls} placeholder="Search cards…" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip on={mine} onClick={() => tog("members", ME)}>
              <Icon name="user" size={12} /> Assigned to me
            </Chip>
            <Chip on={filters.due.includes("overdue")} onClick={() => tog("due", "overdue")}>Overdue</Chip>
            <Chip on={filters.due.includes("week")} onClick={() => tog("due", "week")}>Due this week</Chip>
          </div>
          <h3 className="mt-3 mb-1 text-[11px] font-semibold tracking-wide text-[var(--color-text-subtle)] uppercase">Members</h3>
          {Object.values(PEOPLE).map((p) => (
            <label key={p.id} className="flex min-h-8 cursor-pointer items-center gap-2 rounded px-1 hover:bg-[var(--color-neutral)]">
              <input type="checkbox" checked={filters.members.includes(p.id)} onChange={() => tog("members", p.id)} className="h-4 w-4 accent-[var(--color-brand)]" />
              <DemoAvatar id={p.id} size={20} /> {p.name}
            </label>
          ))}
          <h3 className="mt-3 mb-1 text-[11px] font-semibold tracking-wide text-[var(--color-text-subtle)] uppercase">Labels</h3>
          <div className="flex flex-wrap gap-1.5">
            {LABELS.map((l) => (
              <button
                key={l.id}
                onClick={() => tog("labels", l.id)}
                className={`h-6 min-w-10 truncate rounded-[3px] px-2 text-xs font-medium transition ${filters.labels.includes(l.id) ? "ring-2 ring-[var(--color-focus)] ring-offset-1" : "opacity-80 hover:opacity-100"}`}
                style={labelStyle(l.color)}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <Popover anchor={share.anchor} open={share.open} onClose={() => { share.close(); setCopied(false); }} title="Share board" width={340}>
        <p className="mb-2 text-sm text-[var(--color-text-subtle)]">Anyone with the link joins as a board guest, without seeing the rest of your workspace.</p>
        <div className="flex gap-2">
          <input readOnly className={`${inputCls} text-xs`} value="hackban.hackclub.com/join/c1ub-h4ck" />
          <Button variant="primary" onClick={(e) => { setCopied(true); burst(e.currentTarget, 14); }}>{copied ? "Copied!" : "Copy"}</Button>
        </div>
        <p className="mt-2 text-xs text-[var(--color-text-subtlest)]">It&apos;s a demo, so the link doesn&apos;t go anywhere.</p>
      </Popover>

      <Popover anchor={menu.anchor} open={menu.open} onClose={menu.close} title="Change background">
        <div className="grid grid-cols-3 gap-2">
          {BACKGROUNDS.map((bg) => (
            <button
              key={bg}
              onClick={() => {
                setBoard((b) => ({ ...b, bg }));
                tryIt("bg");
              }}
              className={`h-14 rounded-[4px] transition-transform hover:scale-[1.03] active:scale-95 ${board.bg === bg ? "ring-2 ring-[var(--color-focus)] ring-offset-2" : ""}`}
              style={{ background: bg }}
              aria-label="Background"
            />
          ))}
        </div>
        <MenuSep />
        <MenuItem onClick={() => { setBoard(initialBoard()); menu.close(); }}>Reset the demo board</MenuItem>
      </Popover>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${on ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]" : "bg-[var(--color-neutral)] text-[var(--color-text)] hover:bg-[var(--color-neutral-hover)]"}`}
    >
      {children}
    </button>
  );
}

// ---------- Lists and cards (board-view.tsx, list-column.tsx) ----------

type ListsProps = {
  board: DemoBoard;
  setBoard: React.Dispatch<React.SetStateAction<DemoBoard>>;
  today: number;
  visible: (c: DemoCard) => boolean;
  labelsOpen: boolean;
  toggleLabels: () => void;
  actions: Actions;
  flash: string | null;
  hovered: React.MutableRefObject<string | null>;
  composer: { list: string; at: "top" | "bottom" } | null;
  setComposer: (c: { list: string; at: "top" | "bottom" } | null) => void;
  onQuick: (id: string, rect: DOMRect) => void;
  tryIt: (t: Try) => void;
};

function Lists(props: ListsProps) {
  const { board, setBoard, tryIt } = props;
  const [drag, setDrag] = useState<{ type: "card" | "list"; id: string } | null>(null);
  const startList = useRef<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const find = (id: string, o = board.order) => (id.startsWith("body:") ? id.slice(5) : Object.keys(o).find((l) => o[l]!.includes(id)));
  const raw = (id: string | number) => String(id).replace(/^card:/, "");

  // Lists only collide with lists; cards with cards and list bodies.
  const collide: CollisionDetection = (args) => {
    const type = args.active.data.current?.type as string;
    const pool = args.droppableContainers.filter((c) => (type === "list" ? String(c.id).startsWith("list:") : !String(c.id).startsWith("list:")));
    return (type === "list" ? closestCenter : closestCorners)({ ...args, droppableContainers: pool });
  };

  const onStart = ({ active }: DragStartEvent) => {
    const type = active.data.current?.type as "card" | "list";
    const id = type === "list" ? String(active.id).slice(5) : raw(active.id);
    setDrag({ type, id });
    startList.current = type === "card" ? (find(id) ?? null) : null;
  };

  const onOver = ({ active, over }: DragOverEvent) => {
    if (!over || active.data.current?.type !== "card") return;
    const id = raw(active.id);
    setBoard((b) => {
      const from = find(id, b.order);
      const to = find(raw(over.id), b.order);
      if (!from || !to || from === to) return b;
      const dest = [...b.order[to]!];
      const at = String(over.id).startsWith("body:") ? dest.length : dest.indexOf(raw(over.id));
      dest.splice(at < 0 ? dest.length : at, 0, id);
      return { ...b, order: { ...b.order, [from]: b.order[from]!.filter((x) => x !== id), [to]: dest } };
    });
  };

  const onEnd = ({ active, over }: DragEndEvent) => {
    setDrag(null);
    if (!over) return;
    if (active.data.current?.type === "list") {
      const a = board.lists.findIndex((l) => `list:${l.id}` === active.id);
      const b = board.lists.findIndex((l) => `list:${l.id}` === over.id);
      if (a >= 0 && b >= 0 && a !== b) setBoard((x) => ({ ...x, lists: arrayMove(x.lists, a, b) }));
      tryIt("drag");
      return;
    }
    const id = raw(active.id);
    const to = find(raw(over.id));
    if (to && to === find(id)) {
      const list = board.order[to]!;
      const a = list.indexOf(id);
      const b = String(over.id).startsWith("body:") ? list.length - 1 : list.indexOf(raw(over.id));
      if (a !== b && b >= 0) setBoard((x) => ({ ...x, order: { ...x.order, [to]: arrayMove(x.order[to]!, a, b) } }));
    }
    if (to === "done" && startList.current !== "done") {
      tryIt("drag");
      requestAnimationFrame(() => burst(document.querySelector<HTMLElement>(`[data-demo-card="${id}"]`), 30));
    }
  };

  const dragCard = drag?.type === "card" ? board.cards[drag.id] : null;
  const dragList = drag?.type === "list" ? board.lists.find((l) => l.id === drag.id) : null;

  return (
    <DndContext id="landing-board" sensors={sensors} collisionDetection={collide} onDragStart={onStart} onDragOver={onOver} onDragEnd={onEnd} onDragCancel={() => setDrag(null)}>
      <div className="board-scroll flex min-h-0 flex-1 items-start gap-3 overflow-x-auto overflow-y-hidden px-3 pt-3 pb-4">
        <SortableContext items={board.lists.map((l) => `list:${l.id}`)} strategy={horizontalListSortingStrategy}>
          {board.lists.map((l) => (
            <Column key={l.id} list={l} {...props} />
          ))}
        </SortableContext>
        <AddList onAdd={(name) => setBoard((b) => ({ ...b, seq: b.seq + 1, lists: [...b.lists, { id: `list${b.seq}`, name, color: null, collapsed: false }], order: { ...b.order, [`list${b.seq}`]: [] } }))} />
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>
        {dragCard ? (
          <div className="rotate-[3deg] cursor-grabbing rounded-lg shadow-[var(--shadow-raised)]">
            <CardFace card={dragCard} board={board} today={props.today} labelsOpen={props.labelsOpen} overlay />
          </div>
        ) : dragList ? (
          <div className="w-[272px] rotate-[2deg] cursor-grabbing rounded-xl bg-[var(--color-list)] p-2 opacity-95 shadow-[var(--shadow-raised)]">
            <h2 className="px-2 py-1.5 text-sm font-semibold">{dragList.name}</h2>
            <div className="flex flex-col gap-2">
              {board.order[dragList.id]!.map((id) => board.cards[id]).filter((c): c is DemoCard => !!c && props.visible(c)).map((c) => (
                <CardFace key={c.id} card={c} board={board} today={props.today} labelsOpen={props.labelsOpen} overlay />
              ))}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({ list, board, setBoard, today, visible, labelsOpen, toggleLabels, actions, flash, hovered, composer, setComposer, onQuick, tryIt }: ListsProps & { list: DemoList }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: `list:${list.id}`, data: { type: "list" } });
  const body = useDroppable({ id: `body:${list.id}` });
  const ids = board.order[list.id] ?? [];
  const cards = ids.map((id) => board.cards[id]).filter((c): c is DemoCard => !!c && !c.archived);
  const setList = (patch: Partial<DemoList>) => setBoard((b) => ({ ...b, lists: b.lists.map((l) => (l.id === list.id ? { ...l, ...patch } : l)) }));
  const style = { transform: CSS.Translate.toString(transform), transition };
  const strip = <div className="h-1.5 w-full shrink-0" style={list.color ? { background: labelStyle(list.color).background } : undefined} />;

  if (isDragging) return <div ref={setNodeRef} style={style} className="h-40 w-[272px] shrink-0 self-stretch rounded-xl bg-black/20" />;

  if (list.collapsed)
    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        onClick={() => setList({ collapsed: false })}
        className="flex w-12 shrink-0 cursor-pointer flex-col items-center gap-2 self-start overflow-hidden rounded-xl bg-[var(--color-list)] pb-3 shadow-[var(--shadow-card)] hover:bg-[var(--color-neutral-bold)]"
      >
        {strip}
        <Icon name="collapse" size={14} className="text-[var(--color-text-subtle)]" />
        <span className="text-sm font-semibold [writing-mode:vertical-rl]">{list.name}</span>
        <span className="text-xs text-[var(--color-text-subtle)] [writing-mode:vertical-rl]">{cards.length}</span>
      </div>
    );

  return (
    <div ref={setNodeRef} style={style} className="flex max-h-full w-[272px] shrink-0 flex-col self-start overflow-hidden rounded-xl bg-[var(--color-list)] pb-2 shadow-[var(--shadow-card)]">
      {strip}
      <div {...attributes} {...listeners} className="flex cursor-pointer items-start gap-1 px-2 pt-0.5 pb-1 outline-none">
        <ListTitle name={list.name} onSave={(name) => setList({ name })} />
        <span className="flex h-8 items-center px-1 text-sm text-[var(--color-text-subtle)] tabular-nums">{cards.length}</span>
        {cards.length > 1 && <ListSort cards={cards} onSort={(sorted) => setBoard((b) => ({ ...b, order: { ...b.order, [list.id]: [...sorted.map((c) => c.id), ...ids.filter((id) => b.cards[id]?.archived)] } }))} />}
        <IconButton className="text-[var(--color-text-subtle)]" onClick={() => setList({ collapsed: true })} aria-label="Collapse list" title="Collapse list">
          <Icon name="collapseIn" size={16} />
        </IconButton>
        <ListMenu list={list} board={board} setList={setList} setBoard={setBoard} onAdd={() => setComposer({ list: list.id, at: "top" })} />
      </div>
      <div ref={body.setNodeRef} className="list-scroll flex min-h-2 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto px-2 pt-0.5 pb-0.5">
        {composer?.list === list.id && composer.at === "top" && <Composer onAdd={(t) => add(t, "top")} onClose={() => setComposer(null)} />}
        <SortableContext items={cards.map((c) => `card:${c.id}`)} strategy={verticalListSortingStrategy}>
          {cards.map((c) => (
            <SortableCard
              key={c.id}
              card={c}
              hidden={!visible(c)}
              board={board}
              today={today}
              labelsOpen={labelsOpen}
              toggleLabels={toggleLabels}
              actions={actions}
              flash={flash === c.id}
              hovered={hovered}
              onQuick={onQuick}
            />
          ))}
        </SortableContext>
        {composer?.list === list.id && composer.at === "bottom" && <Composer onAdd={(t) => add(t, "bottom")} onClose={() => setComposer(null)} />}
      </div>
      {!(composer?.list === list.id && composer.at === "bottom") && (
        <div className="px-2 pt-2">
          <button
            onClick={() => setComposer({ list: list.id, at: "bottom" })}
            className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-[var(--color-text-subtle)] transition-colors hover:bg-[var(--color-neutral-hover)] hover:text-[var(--color-text)]"
          >
            <Icon name="plus" /> Add a card
          </button>
        </div>
      )}
    </div>
  );

  function add(title: string, at: "top" | "bottom") {
    tryIt("add");
    setBoard((b) => {
      const id = `new${b.seq}`;
      const c: DemoCard = { id, title, labels: [], members: [], done: false, desc: "", comments: [], attachments: 0, checklist: [], blockedBy: [], watching: false };
      const o = b.order[list.id]!;
      return { ...b, seq: b.seq + 1, cards: { ...b.cards, [id]: c }, order: { ...b.order, [list.id]: at === "top" ? [id, ...o] : [...o, id] } };
    });
  }
}

function SortableCard({
  card,
  hidden,
  board,
  today,
  labelsOpen,
  toggleLabels,
  actions,
  flash,
  hovered,
  onQuick,
}: {
  card: DemoCard;
  hidden: boolean;
  board: DemoBoard;
  today: number;
  labelsOpen: boolean;
  toggleLabels: () => void;
  actions: Actions;
  flash: boolean;
  hovered: React.MutableRefObject<string | null>;
  onQuick: (id: string, rect: DOMRect) => void;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: `card:${card.id}`, data: { type: "card" } });
  const [appear] = useState(() => card.id.startsWith("new"));
  if (hidden) return null;
  return (
    <div
      ref={setNodeRef}
      data-demo-card={card.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onMouseEnter={() => (hovered.current = card.id)}
      onMouseLeave={() => (hovered.current = null)}
      onClick={() => actions.open(card.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        onQuick(card.id, e.currentTarget.getBoundingClientRect());
      }}
      className={`outline-none ${appear ? "animate-pop-in" : ""}`}
    >
      <CardFace
        card={card}
        board={board}
        today={today}
        labelsOpen={labelsOpen}
        onToggleLabels={toggleLabels}
        onComplete={(v, el) => actions.complete(card.id, v, el)}
        dragging={isDragging}
        flash={flash}
      />
    </div>
  );
}

function ListTitle({ name, onSave }: { name: string; onSave: (n: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(name);
  useEffect(() => setV(name), [name]);
  const save = () => {
    setEditing(false);
    if (v.trim()) onSave(v.trim());
    else setV(name);
  };
  if (editing)
    return (
      <AutoTextarea
        autoFocus
        onFocus={(e) => e.currentTarget.select()}
        value={v}
        onChange={(e) => setV(e.target.value.replace(/\n/g, ""))}
        onBlur={save}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") {
            setV(name);
            setEditing(false);
          }
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="min-h-8 flex-1 rounded-[3px] bg-[var(--color-surface)] px-2 py-1.5 text-sm font-semibold shadow-[inset_0_0_0_2px_var(--color-focus)] outline-none"
      />
    );
  return (
    <h4 onClick={() => setEditing(true)} className="min-h-8 flex-1 cursor-pointer px-2 py-1.5 text-sm font-semibold break-words">
      {name}
    </h4>
  );
}

const SORTS: [string, (a: DemoCard, b: DemoCard) => number][] = [
  ["Due date (soonest first)", (a, b) => (a.due ?? 1e9) - (b.due ?? 1e9)],
  ["Name (A–Z)", (a, b) => a.title.localeCompare(b.title)],
  ["Name (Z–A)", (a, b) => b.title.localeCompare(a.title)],
  ["Most members first", (a, b) => b.members.length - a.members.length],
];

function ListSort({ cards, onSort }: { cards: DemoCard[]; onSort: (c: DemoCard[]) => void }) {
  const p = usePopoverState();
  return (
    <>
      <IconButton onClick={p.toggle} className="text-[var(--color-text-subtle)]" aria-label="Sort list" title="Sort list">
        <Icon name="sort" />
      </IconButton>
      <Popover anchor={p.anchor} open={p.open} onClose={p.close} title="Sort list">
        {SORTS.map(([label, cmp]) => (
          <MenuItem key={label} onClick={() => { onSort([...cards].sort(cmp)); p.close(); }}>{label}</MenuItem>
        ))}
      </Popover>
    </>
  );
}

function ListMenu({ list, board, setList, setBoard, onAdd }: { list: DemoList; board: DemoBoard; setList: (p: Partial<DemoList>) => void; setBoard: React.Dispatch<React.SetStateAction<DemoBoard>>; onAdd: () => void }) {
  const p = usePopoverState();
  const [pane, setPane] = useState<"main" | "color" | "move">("main");
  const close = () => {
    p.close();
    setPane("main");
  };
  return (
    <>
      <IconButton onClick={p.toggle} className="text-[var(--color-text-subtle)]" aria-label="List actions">
        <Icon name="more" />
      </IconButton>
      <Popover anchor={p.anchor} open={p.open} onClose={close} title={{ main: "List actions", color: "Change list color", move: "Move all cards in list" }[pane]} onBack={pane !== "main" ? () => setPane("main") : undefined}>
        {pane === "main" && (
          <>
            <MenuItem onClick={() => { onAdd(); close(); }}>Add card</MenuItem>
            <MenuItem onClick={() => setPane("color")}>Change list color</MenuItem>
            <MenuItem onClick={() => setPane("move")}>Move all cards in this list</MenuItem>
            <MenuSep />
            <MenuItem
              onClick={() => {
                setBoard((b) => ({ ...b, cards: Object.fromEntries(Object.entries(b.cards).map(([id, c]) => [id, b.order[list.id]!.includes(id) ? { ...c, archived: true } : c])) }));
                close();
              }}
            >
              Archive all cards in this list
            </MenuItem>
          </>
        )}
        {pane === "color" && (
          <>
            <div className="grid grid-cols-5 gap-2">
              {COVERS.map((c) => (
                <button key={c} onClick={() => setList({ color: c })} className={`h-8 rounded-[3px] ${list.color === c ? "ring-2 ring-[var(--color-focus)] ring-offset-1" : ""}`} style={{ background: labelStyle(c).background }} aria-label={c} title={c} />
              ))}
            </div>
            {list.color && <Button className="mt-3 w-full" onClick={() => setList({ color: null })}>Remove color</Button>}
          </>
        )}
        {pane === "move" &&
          board.lists.map((l) => (
            <MenuItem
              key={l.id}
              disabled={l.id === list.id}
              onClick={() => {
                setBoard((b) => ({ ...b, order: { ...b.order, [l.id]: [...b.order[l.id]!, ...b.order[list.id]!], [list.id]: [] } }));
                close();
              }}
            >
              {l.name} {l.id === list.id && "(current)"}
            </MenuItem>
          ))}
      </Popover>
    </>
  );
}

function Composer({ onAdd, onClose }: { onAdd: (t: string) => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const submit = (keepOpen = true) => {
    if (title.trim()) onAdd(title.trim());
    setTitle("");
    if (!keepOpen) onClose();
  };
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) submit(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.12 }}>
      <AutoTextarea
        autoFocus
        minRows={3}
        value={title}
        placeholder="Enter a title for this card…"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") onClose();
        }}
        className="block w-full rounded-lg bg-[var(--color-surface)] px-3 py-2 text-sm shadow-[var(--shadow-card)] outline-none"
      />
      <div className="mt-2 flex items-center gap-1">
        <Button variant="primary" onClick={() => submit()}>Add card</Button>
        <IconButton onClick={onClose} aria-label="Cancel"><Icon name="close" /></IconButton>
      </div>
    </motion.div>
  );
}

function AddList({ onAdd }: { onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const submit = () => {
    if (name.trim()) onAdd(name.trim());
    setName("");
  };
  return (
    <div className="w-[272px] shrink-0 self-start">
      {open ? (
        <div className="animate-pop-in rounded-xl bg-[var(--color-list)] p-2 shadow-[var(--shadow-card)]">
          <input
            autoFocus
            value={name}
            placeholder="Enter list title…"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") setOpen(false);
            }}
            className={`${inputCls} font-semibold`}
          />
          <div className="mt-2 flex items-center gap-1">
            <Button variant="primary" onClick={submit}>Add list</Button>
            <IconButton onClick={() => setOpen(false)} aria-label="Cancel"><Icon name="close" /></IconButton>
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="flex h-11 w-full items-center gap-2 rounded-xl bg-white/25 px-3 text-sm font-medium text-white transition-colors hover:bg-white/35">
          <Icon name="plus" /> Add another list
        </button>
      )}
    </div>
  );
}

// ---------- Table view (board-views.tsx) ----------

function Table({ board, today, visible, actions, hovered }: { board: DemoBoard; today: number; visible: (c: DemoCard) => boolean; actions: Actions; hovered: React.MutableRefObject<string | null> }) {
  const [sort, setSort] = useState<"title" | "due" | null>(null);
  const th = "sticky top-0 z-[1] bg-[var(--color-surface)] px-3 py-2 text-left text-xs font-semibold text-[var(--color-text-subtle)]";
  return (
    <div className="min-h-0 flex-1 overflow-auto p-3">
      <div className="overflow-hidden rounded-xl bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              <th className={th}>
                <button onClick={() => setSort(sort === "title" ? null : "title")} className="flex items-center gap-1 hover:text-[var(--color-text)]">Card {sort === "title" && <Icon name="chevronDown" size={12} />}</button>
              </th>
              <th className={th}>Members</th>
              <th className={th}>Labels</th>
              <th className={th}>
                <button onClick={() => setSort(sort === "due" ? null : "due")} className="flex items-center gap-1 hover:text-[var(--color-text)]">Due {sort === "due" && <Icon name="chevronDown" size={12} />}</button>
              </th>
            </tr>
          </thead>
          {board.lists.map((l) => {
            let cards = (board.order[l.id] ?? []).map((id) => board.cards[id]).filter((c): c is DemoCard => !!c && visible(c));
            if (sort === "title") cards = [...cards].sort((a, b) => a.title.localeCompare(b.title));
            if (sort === "due") cards = [...cards].sort((a, b) => (a.due ?? 1e9) - (b.due ?? 1e9));
            return (
              <tbody key={l.id}>
                <tr>
                  <td colSpan={4} className="bg-[var(--color-list)] px-3 py-1.5 text-xs font-semibold">
                    <span className="mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: l.color ? labelStyle(l.color).background : "var(--color-neutral-bold)" }} />
                    {l.name} <span className="font-normal text-[var(--color-text-subtle)]">{cards.length}</span>
                  </td>
                </tr>
                {cards.map((c) => {
                  const due = c.due !== undefined ? dayAt(today, c.due) : null;
                  const st = due ? dueState(new Date(due.getTime() + 23.9 * 36e5), c.done) : null;
                  return (
                    <tr
                      key={c.id}
                      data-demo-card={c.id}
                      onMouseEnter={() => (hovered.current = c.id)}
                      onMouseLeave={() => (hovered.current = null)}
                      className="group cursor-pointer border-t border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]"
                      onClick={() => actions.open(c.id)}
                    >
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-2">
                          <CheckCircle done={c.done} onChange={(v, el) => actions.complete(c.id, v, el)} />
                          <span className={c.done ? "text-[var(--color-text-subtle)] line-through" : ""}>{c.title}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="flex -space-x-1">{c.members.map((m) => <DemoAvatar key={m} id={m} size={22} ring />)}</span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="flex flex-wrap gap-1">
                          {LABELS.filter((x) => c.labels.includes(x.id)).map((x) => (
                            <span key={x.id} className="rounded-[3px] px-1.5 text-xs leading-4 font-medium" style={labelStyle(x.color)}>{x.name}</span>
                          ))}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {due && <span className={`rounded-[3px] px-1 text-xs ${st && st !== "later" ? dueStyles[st] : "text-[var(--color-text-subtle)]"}`}>{shortDate(due)}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}

// ---------- Things to try ----------

function Tries({ tried, onReset }: { tried: Set<Try>; onReset: () => void }) {
  const n = tried.size;
  const all = n === TRIES.length;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-[#3c4858]">
      <span className="mr-1 flex items-center gap-2 font-semibold text-[#17171d]">
        <span className="relative h-2 w-16 overflow-hidden rounded-full bg-[#17171d14]">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#33d6a6] transition-[width] duration-500" style={{ width: `${(n / TRIES.length) * 100}%` }} />
        </span>
        {all ? "You tried everything!" : `Things to try · ${n}/${TRIES.length}`}
      </span>
      {TRIES.map(([k, label]) => {
        const done = tried.has(k);
        return (
          <span
            key={k}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${done ? "bg-[#33d6a626] text-[#11785b]" : "bg-white shadow-[0_1px_2px_#17171d1a,0_0_0_1px_#17171d14]"}`}
          >
            {done && <Icon name="checkCircle" size={13} className="animate-check-pop" />}
            {label}
          </span>
        );
      })}
      {n > 0 && (
        <button onClick={onReset} className="ml-auto rounded-full px-3 py-1 text-[13px] font-medium underline-offset-4 hover:text-[#17171d] hover:underline">
          Reset the board
        </button>
      )}
    </div>
  );
}
