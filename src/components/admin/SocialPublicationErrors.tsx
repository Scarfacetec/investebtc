import { AlertTriangle } from "lucide-react";
import type { AdminPost } from "@/lib/admin.functions";

type SocialStatus = Pick<AdminPost, "facebook_status" | "facebook_error" | "instagram_status" | "instagram_error">;
const failed = (status: string | null) => status === "failed" || status === "configuration_required";

export const hasSocialPublicationError = (post: SocialStatus) =>
  failed(post.facebook_status) || failed(post.instagram_status);

export function SocialPublicationErrors({ post }: {post: SocialStatus}) {
  if (!hasSocialPublicationError(post)) return null;
  return <div className="mt-2 space-y-1 text-xs font-normal">
    {(["facebook", "instagram"] as const).map(platform => {
      const status = post[`${platform}_status`];
      if (!failed(status)) return null;
      const label = platform === "facebook" ? "Facebook" : "Instagram";
      return <details key={platform} className="rounded border border-red-200 bg-red-50 p-2 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        <summary className="cursor-pointer font-semibold">
          <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          {label}: {status === "configuration_required" ? "configuração pendente" : "erro no envio"}
        </summary>
        <p className="mt-1 whitespace-pre-wrap break-words">{post[`${platform}_error`] || "O envio não foi concluído. Abra a notícia para conferir e tentar novamente."}</p>
      </details>;
    })}
  </div>;
}
