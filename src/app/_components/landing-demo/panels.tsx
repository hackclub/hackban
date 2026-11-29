"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { AutoTextarea, Button, Icon, IconButton, Popover, coverColor, dueState, dueStyles, inputCls, labelStyle } from "~/app/_components/ui";

import { CheckCircle, DemoAvatar, blockState, dayAt, shortDate } from "./card";
import { COVERS, LABELS, ME, PEOPLE, type DemoBoard, type DemoCard } from "./data";

export type Actions = {
  update: (id: string, fn: (c: DemoCard) => DemoCard) => void;
  complete: (id: string, v: boolean, el?: HTMLElement | null) => void;
  toggleLabel: (id: string, label: string) => void;
  toggleMember: (id: string, who: string) => void;
  moveTo: (id: string, listId: string) => void;
  archive: (id: string) => void;
  open: (id: string | null) => void;
};

export type PickKind = "labels" | "members" | "cover" | "dates" | "move";

const TITLES: Record<PickKind, string> = { labels: "Labels", members: "Members", cover: "Cover", dates: "Dates", move: "Move card" };

/** The card popovers (board/card-popovers.tsx), trimmed to what the demo can do. */
export function Picker({ kind, el, card, board, actions, onClose }: { kind: PickKind | null; el: HTMLElement | null; card: DemoCard; board: DemoBoard; actions: Actions; onClose: () => void }) {
  const row = "-mx-3 flex w-[calc(100%+24px)] items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-[var(--color-neutral)]";
  return (
    <Popover anchor={kind && el ? { el } : null} open={!!kind && !!el} onClose={onClose} title={kind ? TITLES[kind] : ""}>
      {kind === "labels" && (
        <div className="flex flex-col gap-1">
          {LABELS.map((l, i) => (
            <label key={l.id} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={card.labels.includes(l.id)} onChange={() => actions.toggleLabel(card.id, l.id)} />
              <span className="h-8 flex-1 truncate rounded-[3px] px-3 text-sm leading-8 font-medium hover:brightness-95" style={labelStyle(l.color)}>{l.name}</span>
              <kbd className="w-4 text-center text-[11px] text-[var(--color-text-subtlest)]">{(i + 1) % 10}</kbd>
            </label>
          ))}
        </div>
      )}
      {kind === "members" &&
        Object.values(PEOPLE).map((p) => (
          <button key={p.id} className={row} onClick={() => actions.toggleMember(card.id, p.id)}>
            <DemoAvatar id={p.id} size={28} />
            <span className="flex-1">{p.name}</span>
            {card.members.includes(p.id) && <Icon name="check" size={14} />}
          </button>
        ))}
      {kind === "cover" && (
        <>
          <div className="grid grid-cols-5 gap-2">
            {COVERS.map((c) => (
              <button
                key={c}
                aria-label={c}
                title={c}
                onClick={() => actions.update(card.id, (x) => ({ ...x, cover: c }))}
                className={`h-8 rounded-[3px] transition-transform active:scale-95 ${card.cover === c ? "ring-2 ring-[var(--color-focus)] ring-offset-1" : ""}`}
                style={{ background: coverColor(c) }}
              />
            ))}
          </div>
          {card.cover && (
            <Button className="mt-3 w-full" onClick={() => actions.update(card.id, (x) => ({ ...x, cover: undefined }))}>
              Remove cover
            </Button>
          )}
        </>
      )}
      {kind === "dates" &&
        ([
          ["Today", 0],
          ["Tomorrow", 1],
          ["In 3 days", 3],
          ["Next week", 7],
          ["Last week", -7],
        ] as const).map(([label, d]) => (
          <button key={label} className={row} onClick={() => { actions.update(card.id, (x) => ({ ...x, due: d, done: false })); onClose(); }}>
            <Icon name="clock" size={14} /> {label}
          </button>
        ))}
      {kind === "dates" && card.due !== undefined && (
        <Button className="mt-2 w-full" onClick={() => { actions.update(card.id, (x) => ({ ...x, due: undefined, start: undefined, repeat: undefined })); onClose(); }}>
          Remove dates
        </Button>
      )}
      {kind === "move" &&
        board.lists.map((l) => {
          const here = board.order[l.id]?.includes(card.id);
          return (
            <button key={l.id} disabled={here} className={`${row} disabled:opacity-50`} onClick={() => { actions.moveTo(card.id, l.id); onClose(); }}>
              {l.name} {here && "(current)"}
            </button>
          );
        })}
    </Popover>
  );
}

function SideButton({ icon, children, onClick, className = "" }: { icon: string; children: React.ReactNode; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; className?: string }) {
  return (
    <button onClick={onClick} className={`flex h-8 w-full items-center gap-2 rounded-[3px] bg-[var(--color-neutral)] px-3 text-left text-sm font-medium transition-colors hover:bg-[var(--color-neutral-hover)] ${className}`}>
      <Icon name={icon} size={14} />
      {children}
    </button>
  );
}

/** Trello's quick card editor (board/quick-edit.tsx). */
export function QuickEdit({ card, board, rect, actions, onClose }: { card: DemoCard; board: DemoBoard; rect: DOMRect; actions: Actions; onClose: () => void }) {
  const [title, setTitle] = useState(card.title);
  const [pick, setPick] = useState<{ kind: PickKind; el: HTMLElement } | null>(null);
  const save = () => {
    const t = title.trim();
    if (t && t !== card.title) actions.update(card.id, (c) => ({ ...c, title: t }));
    onClose();
  };
  const flipLeft = rect.right + 200 > window.innerWidth;
  const pop = (kind: PickKind) => (e: React.MouseEvent<HTMLButtonElement>) => setPick({ kind, el: e.currentTarget });
  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.1 }}
      className="fixed inset-0 z-40 bg-black/60 text-[var(--color-text)]"
      onMouseDown={(e) => e.target === e.currentTarget && save()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="absolute" style={{ top: Math.min(rect.top, window.innerHeight - 300), left: Math.max(8, rect.left), width: rect.width }}>
        <AutoTextarea
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          minRows={4}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            }
            if (e.key === "Escape") onClose();
          }}
          className="block w-full rounded-lg bg-[var(--color-surface)] px-3 py-2 text-sm shadow-[var(--shadow-card)] outline-none"
        />
        <Button variant="primary" className="mt-2" onClick={save}>Save</Button>
        <motion.div
          initial={{ opacity: 0, x: flipLeft ? 8 : -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.12, delay: 0.03 }}
          className={`absolute top-0 flex w-max flex-col gap-1 ${flipLeft ? "right-full mr-2 items-end" : "left-full ml-2 items-start"} max-sm:static max-sm:mt-2 max-sm:items-start`}
        >
          {(
            [
              ["card", "Open card", () => { onClose(); actions.open(card.id); }],
              ["check", card.done ? "Mark incomplete" : "Mark complete", (e) => { actions.complete(card.id, !card.done, e.currentTarget); onClose(); }],
              ["label", "Edit labels", pop("labels")],
              ["user", "Change members", pop("members")],
              ["cover", "Change cover", pop("cover")],
              ["clock", "Edit dates", pop("dates")],
              ["move", "Move", pop("move")],
              ["archive", "Archive", () => { actions.archive(card.id); onClose(); }],
            ] as [string, string, (e: React.MouseEvent<HTMLButtonElement>) => void][]
          ).map(([icon, label, fn]) => (
            <SideButton key={label} icon={icon} onClick={fn} className="w-auto bg-[#000000b3]! text-white transition-transform hover:translate-x-1 hover:bg-black!">
              {label}
            </SideButton>
          ))}
        </motion.div>
      </div>
      <Picker kind={pick?.kind ?? null} el={pick?.el ?? null} card={board.cards[card.id] ?? card} board={board} actions={actions} onClose={() => setPick(null)} />
    </motion.div>,
    document.body,
  );
}

/** The card back (board/card-modal.tsx): title, members, labels, dates, description, checklist and comments. */
export function CardModal({ card, board, today, listName, actions, onClose }: { card: DemoCard | null; board: DemoBoard; today: number; listName: string; actions: Actions; onClose: () => void }) {
  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[data-popover]")) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {card && (
        <motion.div
          key="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 text-[var(--color-text)]"
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ y: 12, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ duration: 0.16, ease: [0.2, 0.9, 0.3, 1] }}
            className="pointer-events-none mx-auto my-12 flex w-[768px] max-w-[calc(100vw-16px)] justify-center"
          >
            <ModalBody card={card} board={board} today={today} listName={listName} actions={actions} onClose={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Section({ icon, title, children, right }: { icon: string; title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="mb-6">
      <div className="relative mb-2 flex min-h-8 items-center gap-2">
        <Icon name={icon} className="absolute -left-10 text-[var(--color-text-subtle)] max-md:hidden" />
        <h3 className="flex-1 text-base font-semibold">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function ModalBody({ card, board, today, listName, actions, onClose }: { card: DemoCard; board: DemoBoard; today: number; listName: string; actions: Actions; onClose: () => void }) {
  const [title, setTitle] = useState(card.title);
  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState(card.desc);
  const [item, setItem] = useState("");
  const [addingItem, setAddingItem] = useState(false);
  const [comment, setComment] = useState("");
  const [pick, setPick] = useState<{ kind: PickKind; el: HTMLElement } | null>(null);
  const pop = (kind: PickKind) => (e: React.MouseEvent<HTMLButtonElement>) => setPick({ kind, el: e.currentTarget });
  const up = (fn: (c: DemoCard) => DemoCard) => actions.update(card.id, fn);
  const due = card.due !== undefined ? dayAt(today, card.due) : null;
  const state = due ? dueState(new Date(due.getTime() + 23.9 * 36e5), card.done) : null;
  const doneItems = card.checklist.filter((i) => i.done).length;
  const pct = card.checklist.length ? Math.round((doneItems / card.checklist.length) * 100) : 0;
  const { blockers, blocking } = blockState(board, card);
  const joined = card.members.includes(ME);
  const head = "mb-1.5 text-xs font-semibold text-[var(--color-text-subtle)]";

  const saveTitle = () => {
    const t = title.trim();
    if (t && t !== card.title) up((c) => ({ ...c, title: t }));
    else setTitle(card.title);
  };
  const addItem = () => {
    const t = item.trim();
    if (t) up((c) => ({ ...c, checklist: [...c.checklist, { id: `i${Date.now()}`, text: t, done: false }] }));
    setItem("");
  };

  return (
    <div className="pointer-events-auto relative w-full overflow-hidden rounded-xl bg-[var(--color-list)] shadow-[var(--shadow-overlay)]">
      {card.cover && <div className="h-[116px]" style={{ background: coverColor(card.cover) }} />}
      <IconButton className="absolute top-2 right-2 z-10 h-10 w-10 rounded-full bg-black/5 hover:bg-black/15" onClick={onClose} aria-label="Close">
        <Icon name="close" />
      </IconButton>
      <div className="relative px-4 pt-6 pb-2 pl-14">
        <span className="absolute top-7 left-5 text-[var(--color-text-subtle)]">
          <CheckCircle done={card.done} size={20} onChange={(v, el) => actions.complete(card.id, v, el)} />
        </span>
        <AutoTextarea
          value={title}
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, ""))}
          onBlur={saveTitle}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
          className="-ml-2 w-full resize-none rounded-[3px] bg-transparent px-2 py-1 text-xl font-semibold outline-none focus:bg-[var(--color-surface)] focus:shadow-[inset_0_0_0_2px_var(--color-focus)]"
        />
        <p className="mt-0.5 text-sm text-[var(--color-text-subtle)]">
          in list <span className="underline">{listName}</span>
          {card.watching && <Icon name="eye" size={14} className="ml-2 inline" />}
          {card.repeat && <span className="ml-2 inline-flex items-center gap-1 rounded bg-[var(--color-neutral)] px-1.5 py-0.5 text-xs font-medium"><Icon name="repeat" size={12} /> Repeats weekly</span>}
        </p>
      </div>

      <div className="flex flex-col gap-4 px-4 pb-6 md:flex-row">
        <div className="min-w-0 flex-1 md:pl-10">
          <div className="mb-6 flex flex-wrap gap-x-6 gap-y-3">
            {card.members.length > 0 && (
              <div>
                <h3 className={head}>Members</h3>
                <div className="flex gap-1">
                  {card.members.map((m) => (
                    <button key={m} onClick={() => actions.toggleMember(card.id, m)} className="rounded-full transition-shadow hover:ring-2 hover:ring-[var(--color-focus)]" title={`Remove ${PEOPLE[m]?.name}`}>
                      <DemoAvatar id={m} size={32} />
                    </button>
                  ))}
                  <button onClick={pop("members")} className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-neutral)] hover:bg-[var(--color-neutral-hover)]" aria-label="Add member">
                    <Icon name="plus" />
                  </button>
                </div>
              </div>
            )}
            {card.labels.length > 0 && (
              <div>
                <h3 className={head}>Labels</h3>
                <div className="flex flex-wrap gap-1">
                  {LABELS.filter((l) => card.labels.includes(l.id)).map((l) => (
                    <button key={l.id} onClick={pop("labels")} className="h-8 max-w-[200px] min-w-12 truncate rounded-[3px] px-3 text-sm font-medium hover:brightness-95" style={labelStyle(l.color)}>
                      {l.name}
                    </button>
                  ))}
                  <button onClick={pop("labels")} className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[var(--color-neutral)] hover:bg-[var(--color-neutral-hover)]" aria-label="Add label">
                    <Icon name="plus" />
                  </button>
                </div>
              </div>
            )}
            {due && (
              <div>
                <h3 className={head}>{card.start !== undefined ? "Dates" : "Due date"}</h3>
                <div className="flex items-center gap-1.5">
                  <input type="checkbox" checked={card.done} onChange={(e) => actions.complete(card.id, e.target.checked, e.currentTarget)} className="h-4 w-4 accent-[var(--color-success)]" aria-label="Complete" />
                  <button onClick={pop("dates")} className="flex h-8 items-center gap-2 rounded-[3px] bg-[var(--color-neutral)] px-3 text-sm font-medium hover:bg-[var(--color-neutral-hover)]">
                    {card.start !== undefined && `${shortDate(dayAt(today, card.start))} - `}
                    {shortDate(due)}
                    {state && state !== "later" && (
                      <span className={`rounded-[3px] px-1 text-xs ${dueStyles[state]}`}>
                        {{ complete: "Complete", overdue: "Overdue", late: "Overdue", soon: "Due soon" }[state]}
                      </span>
                    )}
                    <Icon name="chevronDown" size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {(blockers.length > 0 || blocking.length > 0) && (
            <Section icon="blocked" title="Dependencies">
              {blockers.map((b) => (
                <p key={b!.id} className="mb-1 flex items-center gap-2 text-sm"><span className="rounded-[3px] bg-[var(--color-danger)] px-1.5 text-xs text-white">Blocked by</span>{b!.title}</p>
              ))}
              {blocking.map((b) => (
                <p key={b.id} className="mb-1 flex items-center gap-2 text-sm"><span className="rounded-[3px] bg-[var(--color-warning)] px-1.5 text-xs text-[#172b4d]">Blocking</span>{b.title}</p>
              ))}
            </Section>
          )}

          <Section icon="desc" title="Description" right={card.desc && !editDesc ? <Button onClick={() => { setDesc(card.desc); setEditDesc(true); }}>Edit</Button> : undefined}>
            {editDesc ? (
              <>
                <AutoTextarea autoFocus minRows={4} className={inputCls} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Add a more detailed description…" />
                <div className="mt-2 flex gap-1">
                  <Button variant="primary" onClick={() => { up((c) => ({ ...c, desc: desc.trim() })); setEditDesc(false); }}>Save</Button>
                  <Button variant="subtle" onClick={() => setEditDesc(false)}>Cancel</Button>
                </div>
              </>
            ) : card.desc ? (
              <div onClick={() => { setDesc(card.desc); setEditDesc(true); }} className="cursor-pointer space-y-2 text-sm whitespace-pre-wrap">{card.desc}</div>
            ) : (
              <button onClick={() => { setDesc(""); setEditDesc(true); }} className="block min-h-14 w-full rounded-[3px] bg-[var(--color-neutral)] px-3 py-2 text-left text-sm font-medium hover:bg-[var(--color-neutral-hover)]">
                Add a more detailed description…
              </button>
            )}
          </Section>

          {(card.checklist.length > 0 || addingItem) && (
            <Section icon="check" title="Checklist" right={card.checklist.some((i) => i.done) ? <Button onClick={() => up((c) => ({ ...c, checklist: c.checklist.filter((i) => !i.done) }))}>Delete checked</Button> : undefined}>
              <div className="mb-2 flex items-center gap-2">
                <span className="w-8 text-xs text-[var(--color-text-subtle)] tabular-nums">{pct}%</span>
                <div className="h-2 flex-1 overflow-hidden rounded bg-[var(--color-neutral)]">
                  <div className={`h-full rounded transition-[width,background-color] duration-300 ${pct === 100 ? "bg-[var(--color-success)]" : "bg-[var(--color-brand)]"}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              {card.checklist.map((i) => (
                <label key={i.id} className="group flex cursor-pointer items-center gap-3 rounded-[3px] px-1 py-1.5 text-sm hover:bg-[var(--color-neutral)]">
                  <input
                    type="checkbox"
                    checked={i.done}
                    onChange={() => up((c) => ({ ...c, checklist: c.checklist.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)) }))}
                    className="h-4 w-4 accent-[var(--color-success)]"
                  />
                  <span className={i.done ? "text-[var(--color-text-subtle)] line-through" : ""}>{i.text}</span>
                </label>
              ))}
              {addingItem ? (
                <div className="mt-1">
                  <input
                    autoFocus
                    className={inputCls}
                    placeholder="Add an item"
                    value={item}
                    onChange={(e) => setItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addItem();
                      if (e.key === "Escape") setAddingItem(false);
                    }}
                  />
                  <div className="mt-2 flex gap-1">
                    <Button variant="primary" onClick={addItem}>Add</Button>
                    <Button variant="subtle" onClick={() => setAddingItem(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button className="mt-1" onClick={() => setAddingItem(true)}>Add an item</Button>
              )}
            </Section>
          )}

          <Section icon="activity" title="Activity">
            <div className="mb-4 flex items-start gap-2">
              <DemoAvatar id={ME} size={32} />
              <div className="flex-1">
                <AutoTextarea
                  className={inputCls}
                  placeholder="Write a comment…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && comment.trim()) {
                      e.preventDefault();
                      up((c) => ({ ...c, comments: [{ id: `m${Date.now()}`, who: ME, text: comment.trim(), when: "just now" }, ...c.comments] }));
                      setComment("");
                    }
                  }}
                />
                {comment.trim() && <p className="mt-1 text-xs text-[var(--color-text-subtlest)]">Press Enter to save</p>}
              </div>
            </div>
            {card.comments.map((c) => (
              <div key={c.id} className="animate-pop-in mb-3 flex items-start gap-2">
                <DemoAvatar id={c.who} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-semibold">{PEOPLE[c.who]?.name}</span> <span className="text-xs text-[var(--color-text-subtlest)]">{c.when}</span>
                  </p>
                  <p className="mt-1 rounded-lg bg-[var(--color-surface)] px-3 py-2 text-sm shadow-[var(--shadow-card)]">{c.text}</p>
                </div>
              </div>
            ))}
          </Section>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-2 md:w-[168px]">
          <h3 className="text-xs font-semibold text-[var(--color-text-subtle)]">Add to card</h3>
          <SideButton icon="user" onClick={() => actions.toggleMember(card.id, ME)}>{joined ? "Leave" : "Join"}</SideButton>
          <SideButton icon="people" onClick={pop("members")}>Members</SideButton>
          <SideButton icon="label" onClick={pop("labels")}>Labels</SideButton>
          <SideButton icon="check" onClick={() => setAddingItem(true)}>Checklist</SideButton>
          <SideButton icon="clock" onClick={pop("dates")}>Dates</SideButton>
          <SideButton icon="cover" onClick={pop("cover")}>Cover</SideButton>
          <h3 className="mt-2 text-xs font-semibold text-[var(--color-text-subtle)]">Actions</h3>
          <SideButton icon="move" onClick={pop("move")}>Move</SideButton>
          <SideButton icon="eye" onClick={() => up((c) => ({ ...c, watching: !c.watching }))}>
            {card.watching ? "Watching" : "Watch"}
            {card.watching && <span className="ml-auto rounded-[3px] bg-[var(--color-success)] px-1 text-white"><Icon name="check" size={12} /></span>}
          </SideButton>
          <SideButton icon="archive" onClick={() => { actions.archive(card.id); onClose(); }}>Archive</SideButton>
        </aside>
      </div>
      <Picker kind={pick?.kind ?? null} el={pick?.el ?? null} card={card} board={board} actions={actions} onClose={() => setPick(null)} />
    </div>
  );
}
