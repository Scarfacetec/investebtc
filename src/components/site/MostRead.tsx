import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { getMostRead } from "@/lib/public.actions";
import type { CardPost } from "@/lib/public.functions";
import { cn } from "@/lib/utils";

const PERIODS = [
  { d: 1, l: "24h" },
  { d: 7, l: "7 dias" },
  { d: 30, l: "30 dias" },
];

/** Real view data only. With no views yet it falls back to the editorial highlight selection (no numbers shown). */
export function MostRead({ fallback }: { fallback: CardPost[] }) {
  const [days, setDays] = useState(7);
  const { data } = useQuery({
    queryKey: ["most-read", days],
    queryFn: async () => getMostRead({ data: { days, limit: 5 } }),
    staleTime: 24 * 60 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  const list = data && data.length ? data.map((p) => ({ slug: p.slug, title: p.title })) : null;
  const items = list ?? fallback.slice(0, 5).map((p) => ({ slug: p.slug, title: p.title }));
  return (
    <div>
      <h2 className="section-title">{list ? "Mais lidas" : "Seleção da redação"}</h2>
      {list !== null || (data && data.length === 0) ? (
        <div className="mt-3 flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.d}
              onClick={() => setDays(p.d)}
              className={cn(
                "px-2 py-1 font-display text-xs font-bold uppercase",
                days === p.d ? "bg-navy text-navy-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {p.l}
            </button>
          ))}
        </div>
      ) : null}
      {items.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Ainda não há leituras registradas neste período.
        </p>
      )}
      <ol className="mt-2">
        {items.map((p, i) => (
          <li key={p.slug} className="flex gap-3 border-b py-3 last:border-0">
            <span className="headline text-3xl text-accent">{i + 1}</span>
            <Link
              to="/noticias/$slug"
              params={{ slug: p.slug }}
              className="headline text-base text-navy hover:text-primary"
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
