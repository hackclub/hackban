"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef, useState } from "react";

import { confetti } from "~/app/_components/confetti";
import { Icon, Logo } from "~/app/_components/ui";

// Demo content for the landing page board. Nothing here is saved anywhere.
type Card = {
  title: string;
  labels?: { name: string; color: string }[];
  badge?: "blocked" | "blocking" | "repeat" | "live";
  due?: string;
  who?: string[];
  hint?: boolean;
};

const C = { red: "#ec3750", orange: "#ff8c37", yellow: "#f1c40f", green: "#33d6a6", cyan: "#5bc0de", blue: "#338eda", purple: "#a633d6" };

const CARDS: Record<string, Card> = {
  drag: { title: "Drag this card to Done", hint: true, labels: [{ name: "Try me", color: C.red }] },
  import: { title: "Bring over your Trello boards", labels: [{ name: "Import", color: C.blue }], due: "Fri" },
  invite: { title: "Invite the team with a link", who: ["AK", "JR"] },
  live: { title: "Everyone sees changes live, no refresh", badge: "live", who: ["MO"] },
  blocked: { title: "Book the venue", badge: "blocked", labels: [{ name: "Hackathon", color: C.purple }], due: "Dec 4" },
  repeat: { title: "Weekly club check-in", badge: "repeat", who: ["AK", "SB", "TL"] },
  free: { title: "Unlimited boards, lists and cards", labels: [{ name: "Free", color: C.green }] },
  seats: { title: "No seats, no plans, no upgrade prompts", labels: [{ name: "Free", color: C.green }] },
  source: { title: "Source code on GitHub", labels: [{ name: "Open", color: C.yellow }], badge: "blocking" },
};

const LISTS = [
  { id: "next", name: "Up next", color: C.blue },
  { id: "doing", name: "Doing", color: C.orange },
  { id: "done", name: "Done", color: C.green },
] as const;

const INITIAL: Record<string, string[]> = {
  next: ["drag", "import", "invite"],
  doing: ["live", "blocked", "repeat"],
  done: ["free", "seats", "source"],
};

const AVATAR = ["#c8243b", "#1f6fb2", "#a633d6", "#17171d"]; // darker shades keep white initials ≥4.5:1

function CardFace({ card, lifted = false }: { card: Card; lifted?: boolean }) {
  return (
    <div
      className={`rounded-[10px] bg-white px-3 py-2.5 text-left transition-shadow ${
        lifted ? "rotate-[3deg] shadow-[0_18px_30px_-8px_#17171d55,0_0_1px_#17171d66]" : "shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40] group-hover:shadow-[0_6px_14px_-4px_#17171d33,0_0_1px_#17171d40]"
      } ${card.hint && !lifted ? "lp-nudge" : ""}`}
    >
      {card.labels && (
        <div className="mb-1.5 flex flex-wrap gap-1">
          {card.labels.map((l) => (
            <span key={l.name} className="rounded-full px-2 py-px text-[11px] font-semibold text-[#17171d]" style={{ background: `${l.color}38`, boxShadow: `inset 0 0 0 1px ${l.color}66` }}>
              {l.name}
            </span>
          ))}
        </div>
      )}
      <div className="font-[family-name:var(--font-phantom)] text-[15px] leading-[1.2] font-bold text-[#17171d]">{card.title}</div>
      {(card.badge ?? card.due ?? card.who) && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold">
          {card.badge === "blocked" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ec3750] px-2 py-px text-white">
              <Icon name="blocked" size={12} /> Blocked
            </span>
          )}
          {card.badge === "blocking" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1c40f] px-2 py-px text-[#17171d]">
              <Icon name="blocked" size={12} /> Blocking
            </span>
          )}
          {card.badge === "repeat" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#338eda1f] px-2 py-px text-[#1d5f99]">
              <Icon name="repeat" size={12} /> Every Monday
            </span>
          )}
          {card.badge === "live" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#33d6a626] px-2 py-px text-[#11785b]">
              <span className="lp-pulse h-1.5 w-1.5 rounded-full bg-[#33d6a6]" /> Live
            </span>
          )}
          {card.due && (
            <span className="inline-flex items-center gap-1 text-[#3c4858]">
              <Icon name="clock" size={12} /> {card.due}
            </span>
          )}
          {card.who && (
            <span className="ml-auto flex -space-x-1.5">
              {card.who.map((w, i) => (
                <span key={w} className="grid h-5 w-5 place-items-center rounded-full text-[9px] font-bold text-white ring-2 ring-white" style={{ background: AVATAR[(w.charCodeAt(0) + i) % AVATAR.length] }}>
                  {w}
                </span>
              ))}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function SortableCard({ id }: { id: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group cursor-grab touch-manipulation rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[#338eda] focus-visible:ring-offset-2 active:cursor-grabbing ${isDragging ? "opacity-35" : ""}`}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable card"
      data-card={id}
    >
      <CardFace card={CARDS[id]!} />
    </li>
  );
}

function List({ list, ids }: { list: (typeof LISTS)[number]; ids: string[] }) {
  const { setNodeRef } = useDroppable({ id: list.id });
  return (
    <section className="flex w-[264px] shrink-0 flex-col rounded-[16px] p-2 sm:w-auto sm:flex-1" style={{ background: `${list.color}2b` }} aria-label={list.name}>
      <header className="mb-2 flex items-center gap-2 px-1.5 pt-1">
        <h3 className="font-[family-name:var(--font-phantom)] text-base font-bold text-[#17171d]">{list.name}</h3>
        <span className="ml-auto min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-bold text-[#17171d] tabular-nums" style={{ background: list.color }}>{ids.length}</span>
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-24 flex-col gap-2">
          {ids.map((id) => (
            <SortableCard key={id} id={id} />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

export function LandingBoard() {
  const [cols, setCols] = useState(INITIAL);
  const [view, setView] = useState<"board" | "table">("board");
  const [active, setActive] = useState<string | null>(null);
  const startList = useRef<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const find = (id: string, c = cols) => (id in c ? id : Object.keys(c).find((k) => c[k]!.includes(id)));

  const onStart = ({ active }: DragStartEvent) => {
    setActive(String(active.id));
    startList.current = find(String(active.id)) ?? null;
  };

  const onOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setCols((c) => {
      const from = find(String(active.id), c);
      const to = find(String(over.id), c);
      if (!from || !to || from === to) return c;
      const dest = [...c[to]!];
      const at = over.id in c ? dest.length : dest.indexOf(String(over.id));
      dest.splice(at < 0 ? dest.length : at, 0, String(active.id));
      return { ...c, [from]: c[from]!.filter((x) => x !== active.id), [to]: dest };
    });
  };

  const onEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    setActive(null);
    if (!over) return;
    const to = find(String(over.id));
    if (to && to === find(id)) {
      const list = cols[to]!;
      const a = list.indexOf(id);
      const b = over.id in cols ? list.length - 1 : list.indexOf(String(over.id));
      if (a !== b && b >= 0) setCols((c) => ({ ...c, [to]: arrayMove(c[to]!, a, b) }));
    }
    if (to === "done" && startList.current !== "done") {
      // Fire after the drop settles so the burst comes from where the card landed.
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-card="${id}"]`);
        if (el) confetti(el, 30);
      });
    }
  };

  return (
    <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_30px_60px_-20px_#17171d66,0_0_1px_#17171d55]">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#17171d14] px-4 py-3">
        <Logo />
        <div className="min-w-0">
          <div className="truncate font-[family-name:var(--font-phantom)] text-base font-bold text-[#17171d]">Why Hackban?</div>
          <div className="text-xs text-[#3c4858]">A real board. Your changes stay in this tab.</div>
        </div>
        <div className="flex w-full rounded-full bg-[#eef0f5] p-1 sm:ml-auto sm:w-auto text-[13px] font-semibold" role="group" aria-label="View">
          {(["board", "table"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1 capitalize transition-colors ${view === v ? "bg-white text-[#17171d] shadow-[0_1px_2px_#17171d26]" : "text-[#3c4858] hover:text-[#17171d]"}`}
            >
              <Icon name={v === "board" ? "board" : "table"} size={14} />
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "board" ? (
        <DndContext id="landing-board" sensors={sensors} collisionDetection={closestCorners} onDragStart={onStart} onDragOver={onOver} onDragEnd={onEnd} onDragCancel={() => setActive(null)}>
          <div className="flex gap-3 overflow-x-auto p-3 sm:p-4">
            {LISTS.map((l) => (
              <List key={l.id} list={l} ids={cols[l.id]!} />
            ))}
          </div>
          <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>{active ? <CardFace card={CARDS[active]!} lifted /> : null}</DragOverlay>
        </DndContext>
      ) : (
        <div className="overflow-x-auto p-3 sm:p-4">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-[#3c4858]">
              <tr>
                <th className="px-3 py-2 font-semibold">Card</th>
                <th className="px-3 py-2 font-semibold">List</th>
                <th className="px-3 py-2 font-semibold">Labels</th>
                <th className="px-3 py-2 font-semibold">Due</th>
              </tr>
            </thead>
            <tbody>
              {LISTS.flatMap((l) =>
                cols[l.id]!.map((id) => (
                  <tr key={id} className="border-t border-[#17171d14]">
                    <td className="px-3 py-2 font-semibold text-[#17171d]">{CARDS[id]!.title}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[#3c4858]">
                        <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />
                        {l.name}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {CARDS[id]!.labels?.map((x) => (
                        <span key={x.name} className="mr-1 rounded-full px-2 py-px text-[11px] font-semibold text-[#17171d]" style={{ background: `${x.color}38`, boxShadow: `inset 0 0 0 1px ${x.color}66` }}>
                          {x.name}
                        </span>
                      ))}
                    </td>
                    <td className="px-3 py-2 text-[#3c4858] tabular-nums">{CARDS[id]!.due ?? ""}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
