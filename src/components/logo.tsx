import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2" aria-label="Buildemics Student Directory home">
      <span className="grid size-7 place-items-center rounded-[9px] bg-accent font-display text-[14px] font-bold text-white transition-colors group-hover:bg-accent-strong">
        B
      </span>
      <span className="font-display text-[15px] font-semibold tracking-tight text-ink">Buildemics</span>
      <span className="hidden h-4 w-px bg-line sm:block" aria-hidden />
      <span className="hidden text-[14px] text-muted sm:block">Students</span>
    </Link>
  );
}
