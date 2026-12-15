import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBanners, registerBannerEvent } from "@/lib/public.actions";
import { cn } from "@/lib/utils";
import { selectSlotBanners, TOP_BANNER_WIDTH, TOP_BANNER_HEIGHT } from "@/lib/banner-layout";
import { useAnalyticsConsent } from "@/lib/cookie-consent";

type Banner = {
  id: string; image_url: string; mobile_image_url: string | null; link_url: string | null;
  alt_text: string; position: string; sort_order: number; is_sponsored: boolean; new_tab: boolean;
};

export function useLiveBanners() {
  return useQuery({
    queryKey: ["live-banners"],
    staleTime: 10 * 60_000,
    queryFn: async () => (await getBanners({ data: {} })) as Banner[],
  });
}

/**
 * Rules: only active banners inside their period are fetched (also enforced by RLS).
 * Top position shows up to three banners in order; other positions rotate at the lowest order.
 * One impression is counted per banner per browser session (sessionStorage) to avoid reload duplicates.
 */
export function BannerSlot({ position, className }: { position: string; className?: string }) {
  const { data } = useLiveBanners();
  const allowStats = useAnalyticsConsent();
  const [seed, setSeed] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const banners = useMemo(() => selectSlotBanners(data ?? [], position, broken, seed), [data, position, seed, broken]);

  useEffect(() => {
    setSeed(Math.random());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !allowStats) return;
    for (const banner of banners) {
      const key = `imp:${banner.id}`;
      if (sessionStorage.getItem(key)) continue;
      sessionStorage.setItem(key, "1");
      registerBannerEvent({ data: { bannerId: banner.id, kind: "impression" } }).catch(() => {});
    }
  }, [banners, mounted, allowStats]);

  if (!mounted || !banners.length) return null;
  const isTop = position === "topo";
  return (
    <div className={cn("banner-slot flex flex-col items-center", isTop ? "mt-2 mb-3 gap-1.5 lg:mb-5" : "my-6", className)}>
      {banners.map((banner) => {
        const img = (
    <picture className={cn("block", isTop && "w-full")}>
      {banner.mobile_image_url && <source media="(max-width: 640px)" srcSet={banner.mobile_image_url} />}
      <img src={banner.image_url} alt={banner.alt_text} className={isTop ? "block w-full object-contain" : "mx-auto h-auto max-h-[250px] w-auto max-w-full"}
        style={isTop ? { aspectRatio: `${TOP_BANNER_WIDTH} / ${TOP_BANNER_HEIGHT}` } : undefined}
        onError={() => setBroken((b) => ({ ...b, [banner.id]: true }))} />
    </picture>
  );
        return (
    <div key={banner.id} className="flex w-full flex-col items-center" style={isTop ? { maxWidth: TOP_BANNER_WIDTH } : undefined}>
      {banner.is_sponsored && <span className="mb-1 text-[0.6rem] uppercase tracking-widest text-muted-foreground">Publicidade</span>}
      {banner.link_url ? (
        <a className={cn(isTop && "block w-full")} href={banner.link_url} target={banner.new_tab ? "_blank" : undefined} rel="noopener sponsored"
          onClick={() => {if(allowStats)registerBannerEvent({ data: { bannerId: banner.id, kind: "click" } }).catch(() => {});}}>{img}</a>
      ) : img}
    </div>
        );
      })}
    </div>
  );
}


