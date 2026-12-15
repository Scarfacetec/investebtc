import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { z } from "zod";
import { searchPosts } from "@/lib/public.functions";
import { PostCard } from "@/components/site/PostCard";

export const Route = createFileRoute("/busca")({
  validateSearch: z.object({ q: z.string().max(120).catch("") }),
  head: () => ({
    meta: [
      { title: "Buscar notícias — InvesteBTC" },
      { name: "description", content: "Pesquise notícias e análises de mercado na InvesteBTC." },
      { property: "og:title", content: "Buscar notícias — InvesteBTC" },
      { property: "og:description", content: "Pesquise no acervo da InvesteBTC." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [term, setTerm] = useState(q);
  const { data, isFetching } = useQuery({
    queryKey: ["search", q],
    queryFn: () => searchPosts({ data: { q } }),
    enabled: q.length >= 2,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ to: "/busca", search: { q: term.trim() } });
        }}
        className="flex border-2 border-navy"
      >
        <input
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="O que você procura?"
          className="w-full px-4 py-3 text-lg outline-none"
        />
        <button className="bg-navy px-5 text-navy-foreground" aria-label="Buscar">
          <Search className="h-5 w-5" />
        </button>
      </form>
      {q.length >= 2 && (
        <p className="mt-6 text-sm text-muted-foreground">
          {isFetching ? "Buscando..." : `${data?.length ?? 0} resultado(s) para “${q}”`}
        </p>
      )}
      <div className="mt-2">
        {data?.map((p) => (
          <PostCard key={p.id} post={p} variant="row" />
        ))}
      </div>
    </div>
  );
}
