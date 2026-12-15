import {z} from "zod";
export const contactSchema=z.object({
  kind:z.enum(["contato","denuncia","sugestao","publicidade"]),
  name:z.string().trim().min(2,"Informe seu nome").max(120),
  message:z.string().trim().min(10,"Escreva sua mensagem (mín. 10 caracteres)").max(5000),
});
export const CONTACT_KINDS={contato:"Contato",denuncia:"Denúncia",sugestao:"Sugestão de pauta",publicidade:"Publicidade"};
export function contactWhatsAppMessage(data:z.infer<typeof contactSchema>) {
  return `Olá, InvesteBTC!\nAssunto: ${CONTACT_KINDS[data.kind]}\nNome: ${data.name}\n\n${data.message}`;
}
