import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=> (options:unknown)=>({...options as object,useSearch:()=>({assunto:'publicidade'})})}));
import {Contact} from '../routes/contato';
import {contactSchema,contactWhatsAppMessage} from '../lib/contact';
import {SITE,whatsappUrl} from '../lib/format';
afterEach(cleanup);
describe('WhatsApp contact',()=>{
 it('uses the confirmed Brazilian number and encodes the whole message',()=>{
   const text=contactWhatsAppMessage({kind:'publicidade',name:'José',message:'Olá! Quero anunciar & divulgar.'});
   const url=new URL(whatsappUrl(text));expect(url.pathname).toBe('/5511958524242');expect(url.searchParams.get('text')).toBe(text);
   expect(contactSchema.safeParse({kind:'contato',name:'A',message:'oi'}).success).toBe(false);
 });
 it('prepares a native WhatsApp form without a portal inbox submission',()=>{
   render(<Contact/>);
   fireEvent.change(screen.getByLabelText('Nome'),{target:{value:'José'}});
   fireEvent.change(screen.getByLabelText('Mensagem'),{target:{value:'Quero anunciar no portal.'}});
   const form=screen.getByRole('form',{name:'Contato pelo WhatsApp'}) as HTMLFormElement;
   expect(form.action).toBe(SITE.whatsapp);expect(form.method).toBe('get');expect(form.target).toBe('_blank');
   const data=new FormData(form);expect(data.get('text')).toContain('Assunto: Publicidade');expect(data.get('text')).toContain('José');
   expect([...data.keys()]).toEqual(['text']);
 });
});
