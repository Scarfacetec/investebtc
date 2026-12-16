import {createFileRoute} from "@tanstack/react-router";
import {useEffect,useState} from "react";
import {z} from "zod";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Label} from "@/components/ui/label";
import {absoluteUrl,SITE,whatsappUrl} from "@/lib/format";
import {contactSchema,contactWhatsAppMessage,CONTACT_KINDS} from "@/lib/contact";
import {SocialIcon} from "@/components/site/SocialIcon";
import {trackPublicEvent} from '@/lib/cookie-consent';
import {socialPreviewMeta} from "@/lib/social-preview";

export const Route=createFileRoute("/contato")({
  validateSearch:(search)=>z.object({assunto:z.enum(["contato","denuncia","sugestao","publicidade"]).catch("contato")}).parse(search),
  head:()=>({meta:[{title:"Contato pelo WhatsApp — InvesteBTC"},{name:"description",content:"Fale com a InvesteBTC pelo WhatsApp: contato, sugestões de pauta, denúncias e propostas de publicidade."},...socialPreviewMeta({abc:false,title:"Fale com a InvesteBTC pelo WhatsApp",description:"Contato com a redação e publicidade pelo WhatsApp (11) 95852-4242.",path:"/contato"})],links:[{rel:"canonical",href:absoluteUrl("/contato")}]}),
  component:Contact,
});
export function Contact(){
  const {assunto}=Route.useSearch();
  const [f,setF]=useState({kind:assunto,name:"",message:""});
  useEffect(()=>setF(current=>({...current,kind:assunto})),[assunto]);
  return <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[minmax(0,1fr)_300px]">
    <div className="min-w-0">
      <span className="kicker">Contato da redação</span><h1 className="headline mt-2 text-4xl text-navy">Fale com a InvesteBTC</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">Envie sua sugestão, mensagem ou proposta comercial pelo WhatsApp <strong>{SITE.whatsappLabel}</strong>.</p>
      <form action={SITE.whatsapp} method="get" target="_blank" rel="noopener noreferrer" aria-label="Contato pelo WhatsApp" className="mt-6 space-y-4" onSubmit={event=>{const result=contactSchema.safeParse(f);if(!result.success){event.preventDefault();toast.error(result.error.issues[0]?.message??"Verifique os campos.");}else{trackPublicEvent("contact_request_prepared","whatsapp");}}}>
        <input type="hidden" name="text" value={contactWhatsAppMessage(f)}/>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Assunto">{Object.entries(CONTACT_KINDS).map(([value,label])=><button key={value} type="button" aria-pressed={f.kind===value} onClick={()=>setF({...f,kind:value as typeof f.kind})} className={`rounded-sm px-3 py-2 font-display text-xs font-bold ${f.kind===value?"bg-accent text-accent-foreground":"bg-muted text-navy"}`}>{label}</button>)}</div>
        <div><Label htmlFor="contact-name">Nome</Label><Input id="contact-name" required minLength={2} maxLength={120} autoComplete="name" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></div>
        <div><Label htmlFor="contact-message">Mensagem</Label><Textarea id="contact-message" required minLength={10} maxLength={5000} rows={6} value={f.message} onChange={e=>setF({...f,message:e.target.value})}/></div>
        <p className="text-xs leading-relaxed text-muted-foreground">O formulário abre o WhatsApp com o texto preenchido. Você confirma o envio no aplicativo; esta página não registra a mensagem no banco do portal. Veja a <a className="text-accent underline" href="/pagina/privacidade">Política de Privacidade</a>.</p>
        <Button type="submit" variant="accent" size="lg"><SocialIcon platform="whatsapp" className="h-5 w-5"/>Abrir conversa no WhatsApp</Button>
      </form>
    </div>
    <aside className="min-w-0 space-y-5">
      <a href={whatsappUrl("Olá, InvesteBTC! Gostaria de falar com a redação.")} target="_blank" rel="noopener noreferrer" className="block rounded-sm border border-accent/50 bg-muted p-5"><SocialIcon platform="whatsapp" className="h-7 w-7 text-accent"/><h2 className="headline mt-3 text-xl text-navy">WhatsApp</h2><p className="mt-2 text-accent">{SITE.whatsappLabel}</p><p className="mt-2 text-sm text-muted-foreground">Prefere conversar diretamente? Abra o atendimento aqui.</p></a>
      <a href="/pagina/publicidade" className="block border border-border p-5"><h2 className="headline text-xl text-navy">Anuncie na InvesteBTC</h2><p className="mt-2 text-sm text-muted-foreground">Conheça os espaços e solicite uma proposta.</p></a>
    </aside>
  </div>;
}
