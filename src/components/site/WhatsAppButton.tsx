import { MessageCircle } from "lucide-react";
import { SITE } from "@/lib/format";

export function WhatsAppButton() {
  return (
    <a
      href={SITE.whatsapp}
      target="_blank"
      rel="noopener"
      aria-label={`Fale conosco no WhatsApp ${SITE.whatsappLabel}`}
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-chart-2 px-4 py-3 font-display text-sm font-bold text-navy-foreground shadow-lg transition-transform hover:scale-105 md:bottom-6 md:right-6"
    >
      <MessageCircle className="h-6 w-6" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
