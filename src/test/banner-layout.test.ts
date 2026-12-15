import { describe, expect, it } from "vitest";
import { selectSlotBanners, TOP_BANNER_COUNT, TOP_BANNER_HEIGHT, TOP_BANNER_WIDTH } from "@/lib/banner-layout";

const banners = [4, 2, 1, 3].map((order) => ({ id: String(order), position: "topo", sort_order: order }));

describe("Top advertising placement", () => {
  it("shows three stacked campaigns in display order", () => {
    expect(selectSlotBanners(banners, "topo", {}, 0).map((b) => b.id)).toEqual(["1", "2", "3"]);
  });
  it("replaces broken images with the next eligible campaign", () => {
    expect(selectSlotBanners(banners, "topo", { "2": true }, 0).map((b) => b.id)).toEqual(["1", "3", "4"]);
  });
  it("keeps the top strip at the agreed ad size", () => {
    expect(TOP_BANNER_COUNT).toBe(3);
    expect([TOP_BANNER_WIDTH, TOP_BANNER_HEIGHT]).toEqual([910, 112]);
  });
});