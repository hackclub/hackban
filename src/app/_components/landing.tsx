import localFont from "next/font/local";
import Link from "next/link";

import { ANNOUNCEMENTS } from "~/app/_components/announcements";
import { LandingBoard } from "~/app/_components/landing-board";
import { Icon, Logo } from "~/app/_components/ui";
import { signIn } from "~/server/auth";

// Hack Club's own display face, self-hosted from assets.hackclub.com.
const phantom = localFont({
  src: [
    { path: "../_fonts/PhantomSans-Regular.woff2", weight: "400" },
    { path: "../_fonts/PhantomSans-Bold.woff2", weight: "700" },
  ],
  variable: "--font-phantom",
  display: "swap",
});

const REPO = "https://github.com/hackclub/hackban";

const GITHUB =
  "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z";

function GitHubIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d={GITHUB} />
    </svg>
  );
}

const display = "font-[family-name:var(--font-phantom)] font-bold tracking-[-0.03em] text-balance";
const pill = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-[transform,background-color,box-shadow] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#338eda]";
const redPill = `${pill} bg-[#d62a42] text-white shadow-[0_6px_16px_-6px_#d62a42cc] hover:bg-[#c0223a]`;
const whitePill = `${pill} bg-white text-[#17171d] shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40] hover:shadow-[0_6px_14px_-4px_#17171d33,0_0_1px_#17171d40]`;

// Signed-in visitors (on /about) get a plain link back to their boards instead.
function SignIn({ className, children, signedIn }: { className: string; children: React.ReactNode; signedIn: boolean }) {
  if (signedIn) return <Link href="/" className={className}>{children}</Link>;
  return (
    <form
      action={async () => {
        "use server";
        await signIn("hackclub", { redirectTo: "/" });
      }}
    >
      <button className={className}>{children}</button>
    </form>
  );
}

// Days between two ISO dates, for the "shipped in N weeks" line.
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const shortDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const EXTRAS = [
  "Labels and label shortcuts",
  "Checklists",
  "Attachments and covers",
  "Comments and activity",
  "Start and due dates",
  "Watching cards",
  "Copy and move anything",
  "Archive and restore",
  "Sort lists, color lists",
  "Workspaces with roles",
  "Board guests and invite links",
  "Invite by email",
  "Photo and color backgrounds",
  "Light and dark themes",
  "Installable as an app",
  "Hackban for Mac and Raycast",
];

const FAQ: [string, React.ReactNode][] = [
  ["Is it really free?", "Yes. Hack Club is a nonprofit, and Hackban has no paid plans, seat limits or add-ons. Nothing is waiting behind an upgrade button."],
  [
    "Who can use hackban.hackclub.com?",
    <>
      It&apos;s run for the Hack Club community: sign in with your Hack Club account. Not a Hack Clubber? The whole app is{" "}
      <a href={REPO} className="font-semibold text-[#17171d] underline decoration-[#ec3750] decoration-2 underline-offset-4">on GitHub</a>, so you can run your own copy.
    </>,
  ],
  ["Can I bring my Trello boards?", "Yes. The importer brings over boards with their lists, cards, labels, checklists and attachments, using a Trello API key or a JSON export. On hackban.hackclub.com, ask in #hackban on Slack and we'll turn import on for you."],
  ["Does it work on my phone?", "It runs in any modern browser, and you can install it as an app from your browser's install button. There's also Hackban for Mac and a Raycast extension."],
  ["Is there AI in it?", "Only if you bring it. Hackban doesn't add AI to your boards, but you can connect Claude, Cursor or another MCP app and let it work with your cards, with exactly your permissions. Nothing can be deleted over MCP."],
];

export function Landing({ signedIn = false }: { signedIn?: boolean }) {
  // shortcut: hides entries about the paused Roadmap view by keyword; drop the filter once it's back.
  const latest = ANNOUNCEMENTS.filter((a) => !/roadmap/i.test(a.title + a.body)).slice(0, 5);
  const first = ANNOUNCEMENTS.at(-1)!.date;
  const weeks = Math.max(1, Math.round(days(first, ANNOUNCEMENTS[0]!.date) / 7));

  return (
    <div className={`${phantom.variable} lp min-h-full bg-[#f6f7fb] text-[#17171d]`} style={{ colorScheme: "light" }}>
      {/* Nav */}
      <header className="mx-auto flex max-w-[1200px] items-center gap-3 px-5 py-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-[#338eda]">
          <Logo />
          <span className={`${display} text-[22px] tracking-[-0.02em]`}>Hackban</span>
        </a>
        <nav className="ml-6 hidden gap-6 text-[15px] font-medium text-[#3c4858] md:flex">
          <a href="#features" className="hover:text-[#17171d]">Features</a>
          <a href="#open-source" className="hover:text-[#17171d]">Open source</a>
          <a href="#faq" className="hover:text-[#17171d]">FAQ</a>
        </nav>
        <a href={REPO} className="ml-auto grid h-10 w-10 place-items-center rounded-full text-[#3c4858] hover:bg-white hover:text-[#17171d]" aria-label="Hackban on GitHub">
          <GitHubIcon size={20} />
        </a>
        <SignIn className="inline-flex h-10 items-center rounded-full bg-[#17171d] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#3c4858] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#338eda]" signedIn={signedIn}>{signedIn ? "Your boards" : "Log in"}</SignIn>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-[1200px] px-5 pt-8 sm:px-8 sm:pt-12">
          <h1 className={`${display} max-w-[14ch] text-[clamp(3rem,7.4vw,6rem)] leading-[0.95]`}>
            All the kanban. <span className="text-[#ec3750]">None of the paywall.</span>
          </h1>
          <div className="mt-8 flex max-w-[38rem] flex-col gap-8">
            <p className="text-lg leading-relaxed text-[#3c4858] sm:text-xl">
              Hackban is the free, open-source Trello alternative from Hack Club. Boards, lists and cards work the way your hands already
              know, plus table view, blocked and repeating cards, live updates and an AI connector. No upgrade prompts, ever.
            </p>
            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap gap-3">
                <SignIn className={redPill} signedIn={signedIn}>{signedIn ? "Open your boards" : "Continue with Hack Club"}</SignIn>
                <a href={REPO} className={whitePill}>
                  <GitHubIcon /> View the source
                </a>
              </div>
              <p className="text-sm text-[#3c4858]">Free for Hack Clubbers. Everyone else can host their own.</p>
            </div>
          </div>
        </section>

        <section aria-label="Try the board" className="relative mx-auto mt-10 max-w-[1280px] px-3 sm:mt-14 sm:px-6">
          <div className="lp-field rounded-[28px] px-4 py-6 sm:p-10 lg:p-14">
            <div className="mx-auto max-w-[1040px]">
              <LandingBoard />
            </div>
          </div>
        </section>

        {/* Why */}
        <section className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32">
          <div className="grid gap-10 md:grid-cols-[1fr_1.15fr] md:gap-16">
            <h2 className={`${display} text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1]`}>Why Hack Club built its own.</h2>
            <div className="space-y-5 text-lg leading-relaxed text-[#3c4858]">
              <p>
                Hack Club plans everything on boards: hackathons, programs, club events, this page. We wanted those boards on a tool we build
                and host ourselves, so we made one.
              </p>
              <p>
                Hackban keeps the board, list and card you already know by heart, then keeps adding the things you&apos;d normally pay extra for.
                Hack Club is a nonprofit, so there&apos;s no plan to upgrade to and nothing to upsell.
              </p>
              <p className="text-[#17171d]">It&apos;s free for Hack Clubbers, and the code is public so anyone can run their own.</p>
            </div>
          </div>
        </section>

        {/* Shipping log */}
        <section className="bg-white py-24 sm:py-28">
          <div className="mx-auto grid max-w-[1200px] gap-12 px-5 sm:px-8 md:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className={`${display} text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1]`}>
                {ANNOUNCEMENTS.length} updates in {weeks} weeks.
              </h2>
              <p className="mt-5 max-w-[30rem] text-lg leading-relaxed text-[#3c4858]">
                Name a kanban app that got noticeably better this month. Here&apos;s what we shipped most recently, straight from Hackban&apos;s What&apos;s new feed.
              </p>
            </div>
            <ol className="divide-y divide-[#17171d14] border-y border-[#17171d14]">
              {latest.map((a) => (
                <li key={a.id} className="grid gap-1 py-5 sm:grid-cols-[5.5rem_1fr] sm:gap-6">
                  <time dateTime={a.date} className="pt-0.5 text-sm font-semibold text-[#3c4858] tabular-nums">{shortDate(a.date)}</time>
                  <div>
                    <h3 className={`${display} text-xl tracking-[-0.015em]`}>{a.title}</h3>
                    <p className="mt-1 max-w-[62ch] leading-relaxed text-[#3c4858]">{a.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-[1200px] scroll-mt-8 px-5 py-24 sm:px-8 sm:py-32">
          <h2 className={`${display} max-w-[18ch] text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1]`}>The good stuff is all included.</h2>

          <div className="mt-16 space-y-24">
            <Feature
              tint="#338eda"
              title="Your keyboard knows the way."
              body="Hover a card and press e to quick-edit it, d to mark it done, 1 through 0 to toggle labels. Press / to search everything and q to see only your cards."
            >
              <div className="flex flex-wrap items-end justify-center gap-3 p-8 sm:p-12">
                {[
                  ["e", "Quick edit", "#338eda"],
                  ["d", "Done", "#33d6a6"],
                  ["/", "Search", "#ff8c37"],
                  ["q", "My cards", "#a633d6"],
                  ["1–0", "Labels", "#ec3750"],
                ].map(([k, label, color], i) => (
                  <div key={k} className="flex flex-col items-center gap-2" style={{ transform: `translateY(${[0, -10, 4, -6, 2][i]}px)` }}>
                    <kbd
                      className="grid h-16 min-w-16 place-items-center rounded-[14px] bg-white px-4 font-[family-name:var(--font-phantom)] text-2xl font-bold text-[#17171d]"
                      style={{ boxShadow: `0 4px 0 ${color}, 0 6px 14px -4px #17171d40, 0 0 0 1px #17171d1a` }}
                    >
                      {k}
                    </kbd>
                    <span className="text-xs font-semibold text-[#3c4858]">{label}</span>
                  </div>
                ))}
              </div>
            </Feature>

            <Feature
              flip
              tint="#ec3750"
              title="Cards that know what's in the way."
              body="Mark a card as blocked by another and both get a badge until the blocker is done. Set a card to repeat on a schedule and it comes back on its own, with a little confetti each time you finish it."
            >
              <div className="relative mx-auto flex max-w-[22rem] flex-col gap-3 p-8 sm:p-12">
                <MiniCard title="Order the swag" badge={<Badge bg="#f1c40f" fg="#17171d" icon="blocked">Blocking</Badge>} />
                <div className="ml-6 h-5 w-px border-l-2 border-dashed border-[#17171d33]" aria-hidden />
                <MiniCard title="Hand out the swag" badge={<Badge bg="#ec3750" fg="#fff" icon="blocked">Blocked</Badge>} />
                <MiniCard className="mt-4 rotate-[-2deg]" title="Water the plants" badge={<Badge bg="#338eda1f" fg="#1d5f99" icon="repeat">Every Friday</Badge>} />
              </div>
            </Feature>

            <Feature
              tint="#a633d6"
              title="Let your AI move the cards."
              body="Hackban has a built-in MCP server, so Claude, Cursor and other AI apps can search, create, move and comment on cards, with exactly the access you have. Nothing gets deleted over MCP."
            >
              <div className="mx-auto flex max-w-[26rem] flex-col gap-3 p-8 text-[15px] leading-snug sm:p-12">
                <p className="max-w-[85%] self-end rounded-[20px] rounded-br-[6px] bg-[#1f6fb2] px-4 py-3 text-white shadow-[0_6px_14px_-6px_#1f6fb2]">
                  Move everything due this week on Club Fair into Doing and assign me.
                </p>
                <p className="max-w-[85%] rounded-[20px] rounded-bl-[6px] bg-white px-4 py-3 text-[#17171d] shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40]">
                  Done. I moved 4 cards into Doing and added you to each one.
                </p>
                <span className="self-center text-xs text-[#3c4858]">Example conversation</span>
              </div>
            </Feature>

            <Feature
              flip
              tint="#33d6a6"
              title="Everyone's on the same page. Live."
              body="Move a card and it moves for everyone looking at the board, no refresh. Edits show up the instant you make them, and the whole thing installs as an app from your browser."
            >
              <div className="relative mx-auto max-w-[22rem] p-8 sm:p-12">
                <MiniCard title="Pick a hackathon theme" badge={<Badge bg="#33d6a626" fg="#11785b"><span className="lp-pulse h-1.5 w-1.5 rounded-full bg-[#33d6a6]" />Live</Badge>} />
                <p className="lp-toast mt-4 ml-auto flex w-fit items-center gap-2 rounded-full bg-[#17171d] py-1.5 pr-4 pl-1.5 text-[13px] text-white shadow-[0_10px_20px_-8px_#17171d80]">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[#a633d6] text-[10px] font-bold">SB</span>
                  Sam moved this to Doing · just now
                </p>
              </div>
            </Feature>
          </div>

          <div className="mt-28">
            <h3 className={`${display} text-2xl tracking-[-0.02em]`}>And all the little things.</h3>
            <ul className="mt-6 grid gap-x-8 gap-y-3 text-[15px] text-[#3c4858] sm:grid-cols-2 lg:grid-cols-4">
              {EXTRAS.map((x, i) => (
                <li key={x} className="flex items-center gap-2.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ["#ec3750", "#ff8c37", "#f1c40f", "#33d6a6", "#5bc0de", "#338eda", "#a633d6"][i % 7] }} />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Import */}
        <section className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid items-center gap-10 rounded-[28px] bg-[#1f6fb2] px-6 py-12 text-white sm:px-12 md:grid-cols-[1.2fr_1fr] md:py-16">
            <div>
              <h2 className={`${display} text-[clamp(2rem,4vw,3.25rem)] leading-[1]`}>Moving from Trello? Bring it all.</h2>
              <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-[#e6f1fb]">
                Import your boards with their lists, cards, labels, checklists and attachments, from a Trello API key or a JSON export. Your team picks up exactly where it left off.
              </p>
            </div>
            <div className="flex min-w-0 items-center justify-center gap-3 sm:gap-4" aria-hidden>
              <div className="w-32 rotate-[-4deg] space-y-1.5 rounded-[14px] bg-[#ffffff26] p-2 ring-1 ring-[#ffffff4d] sm:w-40">
                {["Club fair", "Order swag", "Fix the website"].map((t) => (
                  <div key={t} className="rounded-[8px] bg-[#ffffff33] px-2 py-1.5 text-[12px] font-semibold text-[#e6f1fb]">{t}</div>
                ))}
              </div>
              <Icon name="back" size={28} className="shrink-0 rotate-180" />
              <div className="w-32 rotate-[3deg] space-y-1.5 rounded-[14px] bg-white p-2 shadow-[0_18px_30px_-10px_#0b3a66] sm:w-40">
                {([["Club fair", "#ec3750"], ["Order swag", "#33d6a6"], ["Fix the website", "#f1c40f"]] as const).map(([t, c]) => (
                  <div key={t} className="rounded-[8px] bg-[#f6f7fb] px-2 py-1.5">
                    <span className="mb-1 block h-1.5 w-6 rounded-full" style={{ background: c }} />
                    <span className="block font-[family-name:var(--font-phantom)] text-[12px] font-bold text-[#17171d]">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Open source */}
        <section id="open-source" className="mx-auto max-w-[1200px] scroll-mt-8 px-5 py-24 sm:px-8 sm:py-32">
          <div className="grid gap-10 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-16">
            <div>
              <h2 className={`${display} text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1]`}>One more thing: it&apos;s open source.</h2>
              <p className="mt-5 max-w-[32rem] text-lg leading-relaxed text-[#3c4858]">
                Every line of Hackban is on GitHub. Run your own copy with a Postgres database and a Hack Club Auth app, read how it works, or send us a pull request.
              </p>
              <a href={REPO} className={`${whitePill} mt-8`}>
                <GitHubIcon /> hackclub/hackban
              </a>
            </div>
            <pre className="overflow-x-auto rounded-[18px] bg-[#17171d] p-6 text-[14px] leading-[1.9] text-[#e0e6ed] shadow-[0_30px_60px_-24px_#17171d99] sm:p-8">
              <code className="font-mono">
                <span className="text-[#8492a6]"># grab the code</span>
                {"\n"}
                <span className="text-[#33d6a6]">git</span> clone {REPO}
                {"\n"}
                <span className="text-[#33d6a6]">cd</span> hackban && <span className="text-[#33d6a6]">bun</span> install
                {"\n\n"}
                <span className="text-[#8492a6]"># point .env at Postgres, then</span>
                {"\n"}
                <span className="text-[#33d6a6]">bun</span> run db:push && <span className="text-[#33d6a6]">bun</span> dev
              </code>
            </pre>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-8 bg-white py-24 sm:py-28">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 md:grid-cols-[1fr_1.6fr]">
            <h2 className={`${display} text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1]`}>Questions, answered.</h2>
            <div className="divide-y divide-[#17171d14] border-y border-[#17171d14]">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#338eda] [&::-webkit-details-marker]:hidden">
                    {q}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f6f7fb] text-[#3c4858] transition-transform duration-200 group-open:rotate-45">
                      <Icon name="plus" size={16} />
                    </span>
                  </summary>
                  <p className="mt-3 max-w-[62ch] leading-relaxed text-[#3c4858]">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Close */}
        <section className="mx-auto max-w-[1200px] px-5 py-24 text-center sm:px-8 sm:py-32">
          <h2 className={`${display} mx-auto max-w-[16ch] text-[clamp(2.75rem,6.5vw,5.25rem)] leading-[0.95]`}>
            Make a board. <span className="text-[#ec3750]">It&apos;s on us.</span>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <SignIn className={redPill} signedIn={signedIn}>{signedIn ? "Open your boards" : "Continue with Hack Club"}</SignIn>
            <a href={REPO} className={whitePill}>
              <GitHubIcon /> Host your own
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#17171d14]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-8 text-sm text-[#3c4858] sm:px-8">
          <span className="flex items-center gap-2">
            <Logo /> Made by <a href="https://hackclub.com" className="font-semibold text-[#17171d] hover:underline">Hack Club</a>
          </span>
          <a href={REPO} className="hover:text-[#17171d]">GitHub</a>
          <Link href={signedIn ? "/" : "/login"} className="hover:text-[#17171d]">{signedIn ? "Your boards" : "Log in"}</Link>
        </div>
      </footer>
    </div>
  );
}

function Feature({ title, body, flip, tint, children }: { title: string; body: string; flip?: boolean; tint: string; children: React.ReactNode }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className={flip ? "md:order-2" : ""}>
        <h3 className={`${display} text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05]`}>{title}</h3>
        <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-[#3c4858]">{body}</p>
      </div>
      <div className="rounded-[24px]" style={{ background: `${tint}24` }}>{children}</div>
    </div>
  );
}

function MiniCard({ title, badge, className = "" }: { title: string; badge: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[12px] bg-white px-4 py-3 shadow-[0_1px_2px_#17171d26,0_0_1px_#17171d40] ${className}`}>
      <div className="font-[family-name:var(--font-phantom)] text-base font-bold">{title}</div>
      <div className="mt-2 flex text-xs font-semibold">{badge}</div>
    </div>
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
