import Link from "next/link";

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="Everything by Whunmie, home">
      <span className="relative grid h-10 w-10 place-items-center border border-marigold/70 bg-deep font-display text-xl font-semibold text-marigold">
        W
      </span>
      <span className={`font-display text-[22px] font-semibold leading-[0.85] tracking-tight ${light ? "text-white" : "text-deep"}`}>
        Everything
        <span className={`mt-1 block font-sans text-[10px] font-medium uppercase tracking-[0.2em] ${light ? "text-glaze-sky" : "text-mute"}`}>by Whunmie</span>
      </span>
    </Link>
  );
}
