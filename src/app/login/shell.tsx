import { Logo } from "~/app/_components/ui";

/** The centered card around the login pages. */
export function LoginShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-full flex-col items-center justify-center bg-[var(--color-modal)] px-4">
      <div className="w-full max-w-[400px] rounded-[3px] bg-[var(--color-surface)] px-10 py-8 text-center shadow-[var(--shadow-overlay)]">
        <div className="mb-6 flex items-center justify-center gap-2 text-[28px] font-bold text-[var(--color-text)]">
          <Logo />
          Hackban
        </div>
        <h1 className="mb-6 text-base font-semibold text-[var(--color-text-subtle)]">{title}</h1>
        {children}
      </div>
    </main>
  );
}
