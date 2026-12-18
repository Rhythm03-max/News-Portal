import Link from "next/link";
import { formatBanglaNumber } from "@/lib/format";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  extraQuery?: Record<string, string>;
}

function buildPages(page: number, totalPages: number): Array<number | "dots"> {
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
  const result: Array<number | "dots"> = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous && value - previous > 1) result.push("dots");
    result.push(value);
    previous = value;
  }
  return result;
}

export default function Pagination({
  page,
  totalPages,
  basePath,
  extraQuery,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const params = new URLSearchParams(extraQuery ?? {});
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const pages = buildPages(page, totalPages);
  const baseButton =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors";

  return (
    <nav
      aria-label="পৃষ্ঠা নেভিগেশন"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
    >
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className={`${baseButton} border-line bg-white text-ink hover:border-brand hover:text-brand`}
        >
          পূর্ববর্তী
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${baseButton} cursor-not-allowed border-line/70 bg-white/50 text-muted/50`}
        >
          পূর্ববর্তী
        </span>
      )}

      {pages.map((item, index) =>
        item === "dots" ? (
          <span
            key={`dots-${index}`}
            className="inline-flex h-9 w-7 items-center justify-center text-muted"
          >
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-current={item === page ? "page" : undefined}
            className={`${baseButton} ${
              item === page
                ? "border-brand bg-brand text-white"
                : "border-line bg-white text-ink hover:border-brand hover:text-brand"
            }`}
          >
            {formatBanglaNumber(item)}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          className={`${baseButton} border-line bg-white text-ink hover:border-brand hover:text-brand`}
        >
          পরবর্তী
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${baseButton} cursor-not-allowed border-line/70 bg-white/50 text-muted/50`}
        >
          পরবর্তী
        </span>
      )}
    </nav>
  );
}
