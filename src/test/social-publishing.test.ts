import { describe, expect, it, vi } from "vitest";
import { instagramCaption, instagramHashtags, instagramUsername, plainArticleText,createInstagramWithCollaborators,MetaApiError } from "../lib/social-publishing.server";

const post = {
  id: "queue-1",
  platform: "instagram" as const,
  post_id: "post-1",
  title: "Bitcoin avança com força no mercado",
  excerpt: null,
  content: "<p>O mercado de Bitcoin avançou &amp; ganhou força.</p><p>Investidores acompanham os próximos dados.</p>",
  cover_url: null,
  slug: "bitcoin-avanca-mercado",
  published_at: "2026-11-04T12:00:00Z",
  category_name: "Criptomoedas",
  tag: null,
};

describe("social publishing", () => {
  it("normalizes an Instagram profile URL into a safe username", () => {
    expect(instagramUsername("https://www.instagram.com/erick.monteiro/")).toBe("erick.monteiro");
    expect(instagramUsername("https://example.com/erick")).toBeNull();
  });

  it("turns article HTML into readable caption text", () => {
    expect(plainArticleText(post.content)).toBe(
      "O mercado de Bitcoin avançou & ganhou força.\n\nInvestidores acompanham os próximos dados.",
    );
    expect(instagramCaption(post)).not.toContain("@erick.monteiro");
    expect(instagramCaption(post)).toContain("#Bitcoin");
    expect(instagramHashtags(post)).toHaveLength(5);
  });

  it("keeps Instagram captions inside the platform limit", () => {
    const caption = instagramCaption({ ...post, content: `<p>${"texto ".repeat(1_000)}</p>` });
    expect(caption.length).toBeLessThanOrEqual(2_200);
  });
  it("preserves accepted collaboration invites when Meta rejects one profile",async()=>{
    const create=vi.fn(async(handles:string[])=>{
      if(handles.includes("invalid.profile"))throw new MetaApiError("Invalid user id",110);
      return {id:handles.join("+")||"no-invites"};
    });
    const result=await createInstagramWithCollaborators(["good.one","invalid.profile","good.two"],create);
    expect(result.media.id).toBe("good.one+good.two");
    expect(result.warning).toContain("@invalid.profile");
    expect(result.warning).not.toContain("@good.one");
    expect(create).not.toHaveBeenCalledWith([]);
  });
  it("publishes without invites only when all requested profiles are rejected",async()=>{
    const create=vi.fn(async(handles:string[])=>{
      if(handles.length)throw new MetaApiError("Invalid user id",110);
      return {id:"no-invites"};
    });
    const result=await createInstagramWithCollaborators(["invalid.profile"],create);
    expect(result.media.id).toBe("no-invites");
    expect(result.warning).toContain("Publicado sem colaboradores");
  });
  it("does not retry expired tokens as if they were collaborator errors",async()=>{
    const create=vi.fn().mockRejectedValue(new MetaApiError("Token expired",190));
    await expect(createInstagramWithCollaborators(["profile"],create)).rejects.toThrow("Token expired");
    expect(create).toHaveBeenCalledTimes(1);
  });
});
