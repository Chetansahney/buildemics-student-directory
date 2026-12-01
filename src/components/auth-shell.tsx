export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-12 px-5 py-14 sm:px-8 md:grid-cols-[minmax(0,26rem)_1fr] md:gap-20 md:py-24">
      <div>
        <h1 className="text-[28px] font-semibold">{title}</h1>
        <p className="mt-1.5 mb-8 text-[15px] text-muted">{subtitle}</p>
        <div className="panel p-6">{children}</div>
        {aside}
      </div>
      <div className="hidden pt-16 md:block">
        <p className="eyebrow">How it works</p>
        <ol className="mt-6 space-y-6">
          {[
            ["Sign in", "Create an account with your email."],
            ["Opt in", "Choose to appear in the public directory. Switch it off any time."],
            ["Upload", "Add your resume PDF and any projects."],
            ["Review", "AI drafts your profile. Edit anything, hide what you like."],
            ["Publish", "Your card goes live with its own shareable link."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="font-display text-[13px] font-semibold text-accent tabular">0{i + 1}</span>
              <span>
                <span className="block text-[15px] font-medium text-ink">{t}</span>
                <span className="text-[14px] text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-xs text-[13px] text-subtle">Uploaded files are read once to draft your profile and are never stored.</p>
      </div>
    </div>
  );
}
