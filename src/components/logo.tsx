import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Buildemics Student Directory home">
      <span className="brand-gradient grid size-8 place-items-center rounded-lg text-sm font-extrabold text-white shadow-sm">B</span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-ink">Buildemics</span>
        <span className="hidden text-[11px] font-medium text-muted sm:block">Student Directory</span>
      </span>
    </Link>
  );
}
