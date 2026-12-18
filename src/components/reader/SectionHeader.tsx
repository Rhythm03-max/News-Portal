import Link from "next/link";

interface SectionHeaderProps {
  title: string;
  href?: string;
  linkLabel?: string;
  subtitle?: string;
}

export default function SectionHeader({
  title,
  href,
  linkLabel = "সব খবর",
  subtitle,
}: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
      <div className="flex items-center gap-2.5">
        <span className="h-6 w-1.5 shrink-0 rounded-sm bg-brand" />
        <div>
          <h2 className="font-serif text-[1.45rem] font-bold leading-tight text-ink sm:text-[1.65rem]">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 text-xs text-muted">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {href ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand-dark"
        >
          {linkLabel}
          <span aria-hidden="true">→</span>
        </Link>
      ) : null}
    </div>
  );
}
