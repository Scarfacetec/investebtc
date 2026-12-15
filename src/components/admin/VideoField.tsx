import { useRef, useState } from "react";
import { toast } from "sonner";
import { Video, X } from "lucide-react";
import { uploadVideo } from "@/lib/upload";
import { Button } from "@/components/ui/button";

export function VideoField({ value, onChange, folder = "videos", label = "Enviar vídeo do computador" }: { value: string | null; onChange: (v: string | null) => void; folder?: string; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { onChange(await uploadVideo(f, folder)); } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return (
    <div>
      {value ? (
        <div className="relative">
          <video src={value} controls className="max-h-56 w-full rounded-sm border bg-muted" />
          <button type="button" onClick={() => onChange(null)} className="absolute right-2 top-2 rounded-full bg-background p-1 shadow" aria-label="Remover vídeo"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="h-20 w-full border-dashed" disabled={busy} onClick={() => ref.current?.click()}>
          <Video /> {busy ? "Enviando..." : label}
        </Button>
      )}
      <input ref={ref} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
