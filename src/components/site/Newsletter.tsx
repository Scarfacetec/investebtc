import { whatsappUrl } from "@/lib/format";
import { SocialIcon } from "./SocialIcon";

export function Newsletter() {
  return <section className="bg-primary text-primary-foreground">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-9">
      <div><h2 className="headline text-2xl md:text-3xl">Converse com a InvesteBTC</h2><p className="mt-2 max-w-xl text-sm text-primary-foreground/85">Sugestões de pauta, dúvidas e informações sobre o portal pelo WhatsApp.</p></div>
      <a href={whatsappUrl("Olá, InvesteBTC! Gostaria de conversar com a redação e saber como acompanhar as novidades do portal.")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 rounded-sm bg-accent px-5 py-3 font-bold text-accent-foreground"><SocialIcon platform="whatsapp" className="h-5 w-5"/>Falar no WhatsApp</a>
    </div>
  </section>;
}
