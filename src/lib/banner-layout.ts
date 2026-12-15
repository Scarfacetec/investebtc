export const TOP_BANNER_WIDTH = 910;
export const TOP_BANNER_HEIGHT = 112;
export const TOP_BANNER_COUNT = 3;

export function selectSlotBanners<T extends { id: string; position: string; sort_order: number }>(
  banners: T[], position: string, broken: Record<string, boolean>, seed: number,
): T[] {
  const list = banners.filter((b) => b.position === position && !broken[b.id])
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
  if (position === "topo") return list.slice(0, TOP_BANNER_COUNT);
  const first = list[0];
  if (!first) return [];
  const top = list.filter((b) => b.sort_order === first.sort_order);
  const selected = top[Math.floor(seed * top.length)];
  return selected ? [selected] : [];
}