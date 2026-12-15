import { useInfiniteQuery } from "@tanstack/react-query";
import { getListing, type CardPost } from "@/lib/public.functions";
import { PostCard } from "./PostCard";
import { BannerSlot } from "./BannerSlot";
import { Button } from "@/components/ui/button";

export function Listing({ kind, slug, title, initial, hasMore }: { kind: "categoria" | "cidade"; slug: string; title: string; initial: CardPost[]; hasMore: boolean }) {
  const q = useInfiniteQuery({
    queryKey: ["listing", kind, slug],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getListing({ data: { kind, slug, page: pageParam } }),
    getNextPageParam: (last, all) => (last.hasMore ? all.length : undefined),
    initialData: { pages: [{ entity: { id: "", name: title, slug }, posts: initial, hasMore }], pageParams: [0] },
    staleTime: 2 * 60_000,
    refetchOnWindowFocus: false,
  });
  const posts = q.data.pages.flatMap((p) => p.posts);
  const [lead, ...rest] = posts;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <BannerSlot position="topo" />
      <h1 className="headline border-b-[3px] border-navy pb-3 text-3xl uppercase text-navy md:text-4xl"><span className="mr-2 inline-block h-6 w-2 bg-accent" />{title}</h1>
      {!lead && <p className="py-16 text-center text-muted-foreground">Ainda não há notícias publicadas aqui.</p>}
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div>
          {lead && <PostCard post={lead} />}
          <div className="mt-4">{rest.map((p) => <PostCard key={p.id} post={p} variant="row" />)}</div>
          {q.hasNextPage && <Button variant="navy" className="mt-6 w-full" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>Carregar mais notícias</Button>}
        </div>
        <aside><BannerSlot position="lateral" className="lg:sticky lg:top-4" /></aside>
      </div>
    </div>
  );
}
