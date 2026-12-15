import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { uploadImage, type EditorialPortal } from "@/lib/upload";
import { Button } from "@/components/ui/button";

export function ImageField({ value, onChange, folder, label = "Enviar imagem", portal }: { value: string | null; onChange: (v: string | null) => void; folder?: string; label?: string; portal?: EditorialPortal }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { onChange(await uploadImage(f, folder, portal)); } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return (
    <div>
      {value ? (
        <div className="relative">
          <img src={value} alt="" className="max-h-56 w-full rounded-sm border object-contain bg-muted" />
          <button type="button" onClick={() => onChange(null)} className="absolute right-2 top-2 rounded-full bg-background p-1 shadow" aria-label="Remover imagem"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="h-28 w-full border-dashed" disabled={busy} onClick={() => ref.current?.click()}>
          <ImagePlus /> {busy ? "Enviando..." : label}
        </Button>
      )}
      <input ref={ref} type="file" accept={folder === "parceiros" ? "image/jpeg,image/png,image/webp,image/gif,image/svg+xml" : "image/jpeg,image/png,image/webp,image/gif"} hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
