export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-16">
      <div className="panel p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-muted">{subtitle}</p>
        {children}
        {aside}
      </div>
      <div className="brand-gradient hidden flex-col justify-between rounded-2xl p-8 text-white md:flex">
        <p className="text-sm font-semibold tracking-wide text-white/80 uppercase">How it works</p>
        <ol className="space-y-5">
          {[
            ["Sign in", "Create an account with your email."],
            ["Opt in", "Choose to appear in the public directory. You can switch it off any time."],
            ["Upload", "Add your resume PDF and any projects."],
            ["Review", "AI drafts your card. Edit anything, hide what you like."],
            ["Publish", "Your card goes live with its own shareable link."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-sm font-bold">{i + 1}</span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className="text-sm text-white/80">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-white/70">Your uploaded files are read once to draft your card and are not stored.</p>
      </div>
    </div>
  );
}
