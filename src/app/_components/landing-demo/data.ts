// Demo content for the landing page board. Nothing here is saved anywhere:
// every change lives in React state and is gone when the tab closes.

export type Person = { id: string; name: string; initials: string; color: string };
export type Label = { id: string; name: string; color: string };
export type CheckItem = { id: string; text: string; done: boolean };
export type Comment = { id: string; who: string; text: string; when: string };

export type DemoCard = {
  id: string;
  title: string;
  labels: string[];
  members: string[];
  /** Days from today; dates are computed in the browser so they never go stale. */
  due?: number;
  start?: number;
  done: boolean;
  desc: string;
  comments: Comment[];
  attachments: number;
  checklist: CheckItem[];
  blockedBy: string[];
  cover?: string;
  watching: boolean;
  repeat?: "week";
  archived?: boolean;
};

export type DemoList = { id: string; name: string; color: string | null; collapsed: boolean };

export type DemoBoard = {
  name: string;
  starred: boolean;
  visibility: "private" | "workspace" | "public";
  bg: string;
  lists: DemoList[];
  order: Record<string, string[]>;
  cards: Record<string, DemoCard>;
  seq: number;
};

export const ME = "me";

export const PEOPLE: Record<string, Person> = {
  me: { id: "me", name: "You", initials: "YO", color: "#c8243b" },
  sam: { id: "sam", name: "Sam Brooks", initials: "SB", color: "#7a2ba0" },
  ari: { id: "ari", name: "Ari Kim", initials: "AK", color: "#1f6fb2" },
  jo: { id: "jo", name: "Jo Reyes", initials: "JR", color: "#17171d" },
  tal: { id: "tal", name: "Tal Levi", initials: "TL", color: "#1f845a" },
};

// Same order as the board's 1–0 label shortcuts.
export const LABELS: Label[] = [
  { id: "hack", name: "Hackathon", color: "purple" },
  { id: "urgent", name: "Urgent", color: "red" },
  { id: "swag", name: "Swag", color: "yellow" },
  { id: "club", name: "Club", color: "green" },
  { id: "web", name: "Website", color: "blue" },
  { id: "design", name: "Design", color: "pink" },
  { id: "try", name: "Try me", color: "orange" },
];

export const COVERS = ["green", "yellow", "orange", "red", "purple", "blue", "sky", "lime", "pink", "black"];

export const BACKGROUNDS = [
  "radial-gradient(60% 80% at 10% 0%, #ff8c37 0%, transparent 60%), radial-gradient(60% 90% at 95% 10%, #a633d6 0%, transparent 65%), #ec3750",
  "linear-gradient(135deg, #0c66e4 0%, #37b4c3 100%)",
  "linear-gradient(135deg, #5e4db2 0%, #e774bb 100%)",
  "linear-gradient(135deg, #e34935 0%, #faa53d 100%)",
  "linear-gradient(135deg, #1f845a 0%, #7ee2b8 100%)",
  "linear-gradient(135deg, #172b4d 0%, #44546f 100%)",
  "#0079bf",
  "#519839",
  "#89609e",
];

const card = (c: Partial<DemoCard> & Pick<DemoCard, "id" | "title">): DemoCard => ({
  labels: [],
  members: [],
  done: false,
  desc: "",
  comments: [],
  attachments: 0,
  checklist: [],
  blockedBy: [],
  watching: false,
  ...c,
});

const CARDS: DemoCard[] = [
  card({
    id: "drag",
    title: "Drag me to Done",
    labels: ["try"],
    desc: "Cards move between lists the way your hands expect. Lists move too: grab one by its title.\n\nWhile you're here, hover any card and press d to complete it.",
  }),
  card({
    id: "keys",
    title: "Hover a card, then press 1–7 to toggle labels",
    labels: ["try"],
    desc: "Every board has keyboard shortcuts: e to quick edit, d for done, space to assign yourself, c to archive, q for your cards, x to clear filters.",
  }),
  card({ id: "quick", title: "Right-click me for the quick editor", cover: "sky" }),
  card({
    id: "swag",
    title: "Order the swag",
    labels: ["swag"],
    members: ["sam"],
    due: 2,
    checklist: [
      { id: "s1", text: "Stickers", done: true },
      { id: "s2", text: "T-shirts", done: false },
      { id: "s3", text: "Ship to the venue", done: false },
    ],
    desc: "Blocking the check-in card until it's done. Complete this one and watch the Blocked badge go away.",
  }),
  card({
    id: "venue",
    title: "Book the venue",
    labels: ["hack", "urgent"],
    members: ["ari", "jo"],
    due: -1,
    attachments: 1,
    comments: [
      { id: "v1", who: "jo", text: "The library said yes for Saturday, waiting on the contract.", when: "2 hours ago" },
      { id: "v2", who: "ari", text: "I'll sign it as soon as it lands.", when: "1 hour ago" },
    ],
  }),
  card({ id: "checkin", title: "Hand out swag at check-in", labels: ["hack"], members: ["tal"], blockedBy: ["swag"], due: 6 }),
  card({
    id: "weekly",
    title: "Weekly club check-in",
    labels: ["club"],
    members: ["ari", "sam", "tal"],
    due: 0,
    repeat: "week",
    desc: "Repeats every week. Complete it and it rolls over to next week on its own.",
  }),
  card({
    id: "site",
    title: "Redesign the club website",
    labels: ["web", "design"],
    members: ["me", "sam"],
    cover: "blue",
    start: -4,
    due: 9,
    watching: true,
    attachments: 3,
    desc: "New homepage, a signup form and a page for past projects.",
    checklist: [
      { id: "w1", text: "Wireframes", done: true },
      { id: "w2", text: "Pick fonts and colors", done: true },
      { id: "w3", text: "Build the homepage", done: true },
      { id: "w4", text: "Signup form", done: false },
      { id: "w5", text: "Past projects page", done: false },
    ],
    comments: [{ id: "c1", who: "sam", text: "Homepage is live on the preview link!", when: "yesterday" }],
  }),
  card({ id: "import", title: "Import our old Trello boards", labels: ["club"], members: ["jo"], due: -3, done: true }),
  card({ id: "invite", title: "Invite the team with a link", members: ["me", "ari", "jo", "tal"], done: false }),
  card({ id: "free", title: "Unlimited boards, lists and cards. Free.", labels: ["club"] }),
];

export function initialBoard(): DemoBoard {
  return {
    name: "Club Hackathon",
    starred: false,
    visibility: "workspace",
    bg: BACKGROUNDS[0]!,
    lists: [
      { id: "ideas", name: "Try these", color: "orange", collapsed: false },
      { id: "next", name: "Up next", color: "blue", collapsed: false },
      { id: "doing", name: "Doing", color: "yellow", collapsed: false },
      { id: "done", name: "Done", color: "green", collapsed: false },
    ],
    order: {
      ideas: ["drag", "keys", "quick"],
      next: ["swag", "venue", "checkin"],
      doing: ["weekly", "site"],
      done: ["import", "invite", "free"],
    },
    cards: Object.fromEntries(CARDS.map((c) => [c.id, c])),
    seq: 0,
  };
}

/** Things a visitor can discover; ticking one off fills the "Things to try" meter. */
export const TRIES = [
  ["drag", "Drag a card to Done"],
  ["complete", "Complete a card"],
  ["open", "Open a card"],
  ["quick", "Quick edit a card"],
  ["key", "Use a keyboard shortcut"],
  ["add", "Add a card"],
  ["filter", "Filter to My cards"],
  ["bg", "Change the background"],
] as const;
export type Try = (typeof TRIES)[number][0];
