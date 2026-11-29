"use client";

import { format } from "date-fns";

import { confetti } from "~/app/_components/confetti";
import { Icon, coverColor, dueState, dueStyles, labelStyle } from "~/app/_components/ui";

import { LABELS, PEOPLE, type DemoBoard, type DemoCard } from "./data";

export const dayAt = (today: number, offset: number) => new Date(today + offset * 864e5);
export const shortDate = (d: Date) => format(d, "MMM d");

export function DemoAvatar({ id, size = 24, ring = false }: { id: string; size?: number; ring?: boolean }) {
  const p = PEOPLE[id];
  if (!p) return null;
  return (
    <span
      title={p.name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none ${ring ? "ring-2 ring-[var(--color-surface)]" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.38, background: p.color }}
    >
      {p.initials}
    </span>
  );
}

/** Open blockers keep a card Blocked; a done card stops Blocking. */
export function blockState(board: DemoBoard, card: DemoCard) {
  const blockers = card.blockedBy.map((id) => board.cards[id]).filter((c) => c && !c.done && !c.archived);
  const blocking = card.done
    ? []
    : Object.values(board.cards).filter((c) => !c.archived && c.blockedBy.includes(card.id));
  return { blockers, blocking };
}

/** A copy of the real card front (board/card-front.tsx), driven by demo state. */
export function CardFace({
  card,
  board,
  today,
  labelsOpen,
  onToggleLabels,
  onComplete,
  dragging,
  overlay,
  flash,
}: {
  card: DemoCard;
  board: DemoBoard;
  today: number;
  labelsOpen: boolean;
  onToggleLabels?: () => void;
  onComplete?: (v: boolean, el: HTMLElement) => void;
  dragging?: boolean;
  overlay?: boolean;
  flash?: boolean;
}) {
  const { blockers, blocking } = blockState(board, card);
  const due = card.due !== undefined ? dayAt(today, card.due) : null;
  const state = due ? dueState(new Date(due.getTime() + 23.9 * 36e5), card.done) : null;
  const checkDone = card.checklist.filter((i) => i.done).length;
  const labels = LABELS.filter((l) => card.labels.includes(l.id));
  const cls = dragging
    ? "pointer-events-none opacity-35 shadow-none! saturate-50 transition-opacity duration-150"
    : overlay
      ? ""
      : "hover:outline-2 hover:outline-[var(--color-focus)]";

  return (
    <div className={`group relative cursor-pointer overflow-hidden rounded-lg bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-card)] ${cls} ${flash ? "lp-flash" : ""}`}>
      {card.cover && <div className="h-9" style={{ background: coverColor(card.cover) }} />}
      <div className="px-3 pt-1.5 pb-1">
        {labels.length > 0 && (
          <div className="mt-0.5 mb-1 flex flex-wrap gap-1">
            {labels.map((l) => (
              <button
                key={l.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLabels?.();
                }}
                title={l.name}
                className={`overflow-hidden rounded-[4px] text-left text-xs font-medium transition-all duration-150 hover:brightness-90 ${labelsOpen ? "h-4 max-w-full min-w-6 truncate px-1.5 text-center leading-4" : "h-2 w-10"}`}
                style={labelStyle(l.color)}
              >
                {labelsOpen ? l.name : null}
              </button>
            ))}
          </div>
        )}
        <div className="relative pr-6 text-sm break-words">
          <span className={`absolute top-0 left-0 flex h-5 items-center transition-opacity duration-150 ${card.done ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}>
            <CheckCircle done={card.done} onChange={onComplete && !overlay ? onComplete : undefined} />
          </span>
          <span className={`block transition-transform duration-200 ease-out ${card.done ? "translate-x-[22px]" : "group-hover:translate-x-[22px]"}`}>{card.title}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 pb-0.5 text-xs text-[var(--color-text-subtle)]">
          {blockers.length > 0 && (
            <span className="flex h-6 items-center gap-1 rounded-[3px] bg-[var(--color-danger)] px-1 text-white" title={`Blocked by: ${blockers.map((b) => b!.title).join(", ")}`}>
              <Icon name="blocked" size={14} /> Blocked
            </span>
          )}
          {blocking.length > 0 && (
            <span className="flex h-6 items-center gap-1 rounded-[3px] bg-[var(--color-warning)] px-1 text-[#172b4d]" title={`Blocking: ${blocking.map((b) => b.title).join(", ")}`}>
              <Icon name="blocked" size={14} /> Blocking {blocking.length}
            </span>
          )}
          {card.watching && (
            <span className="flex h-6 items-center px-1" title="You are watching this card.">
              <Icon name="eye" size={16} />
            </span>
          )}
          {due && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onComplete?.(!card.done, e.currentTarget);
              }}
              className={`group/due flex h-6 items-center gap-1 rounded-[3px] px-1 ${state ? dueStyles[state] : ""} ${state === "later" ? "hover:bg-[var(--color-neutral)]" : ""}`}
            >
              <span className="group-hover/due:hidden">
                <Icon name="clock" size={14} />
              </span>
              <span className="hidden group-hover/due:inline">
                <Icon name="check" size={14} />
              </span>
              {card.start !== undefined && `${shortDate(dayAt(today, card.start))} - `}
              {shortDate(due)}
              {card.repeat && (
                <span title="Repeats weekly">
                  <Icon name="repeat" size={12} />
                </span>
              )}
            </button>
          )}
          {card.desc && (
            <span className="flex h-6 items-center px-1" title="This card has a description.">
              <Icon name="desc" size={14} />
            </span>
          )}
          {card.comments.length > 0 && (
            <span className="flex h-6 items-center gap-1 px-1" title="Comments">
              <Icon name="comment" size={14} />
              {card.comments.length}
            </span>
          )}
          {card.attachments > 0 && (
            <span className="flex h-6 items-center gap-1 px-1" title="Attachments">
              <Icon name="attach" size={14} />
              {card.attachments}
            </span>
          )}
          {card.checklist.length > 0 && (
            <span className={`flex h-6 items-center gap-1 rounded-[3px] px-1 ${checkDone === card.checklist.length ? "bg-[#1f845a] text-white" : ""}`} title="Checklist items">
              <Icon name="check" size={14} />
              {checkDone}/{card.checklist.length}
            </span>
          )}
          {card.members.length > 0 && (
            <span className="ml-auto flex flex-row-reverse gap-0.5 py-0.5">
              {[...card.members].reverse().map((m) => (
                <DemoAvatar key={m} id={m} />
              ))}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function CheckCircle({ done, onChange, size = 16 }: { done: boolean; onChange?: (v: boolean, el: HTMLElement) => void; size?: number }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? "Mark incomplete" : "Mark complete"}
      title={done ? "Mark incomplete" : "Mark complete"}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onChange?.(!done, e.currentTarget);
      }}
      className={`flex shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${
        done ? "animate-check-pop border-[var(--color-success)] bg-[var(--color-success)] text-white" : "border-[var(--color-text-subtle)] hover:border-[var(--color-text)] hover:bg-[var(--color-neutral)]"
      }`}
      style={{ width: size, height: size }}
    >
      {done && (
        <svg viewBox="0 0 24 24" width={size - 4} height={size - 4} fill="none" stroke="currentColor" strokeWidth={3.5} aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

/** Confetti from wherever the click happened, the same burst the real board uses. */
export const burst = (el: HTMLElement | null, n?: number) => el && confetti(el, n);
