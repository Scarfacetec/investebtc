import {describe,expect,it} from 'vitest';
import {protectPrivateResponse} from '../lib/private-response';
describe('Private pages headers before client rendering',()=>{
 it.each(['/admin','/admin/noticias','/auth','/auth/reset','/%61dmin/usuarios'])('protects %s including redirects',async path=>{
  const response=new Response(null,{status:302,headers:{location:'/auth','set-cookie':'session=existing; HttpOnly; Secure'}});
  const protectedResponse=protectPrivateResponse(new Request(`https://investebtc.com.br${path}`),response);
  expect(protectedResponse.status).toBe(302);
  expect(protectedResponse.headers.get('location')).toBe('/auth');
  expect(protectedResponse.headers.get('set-cookie')).toContain('session=existing');
  expect(protectedResponse.headers.get('x-robots-tag')).toContain('noindex');
  expect(protectedResponse.headers.get('cache-control')).toBe('private, no-store');
 });
 it.each(['/','/pagina/sobre','/noticias/noticia','/administracao-publica','/sitemap.xml','/api/media'])('leaves public page %s unchanged',path=>{
  const response=new Response('public',{headers:{'cache-control':'public,max-age=300'}});
  expect(protectPrivateResponse(new Request(`https://investebtc.com.br${path}`),response)).toBe(response);
 });
 it('protects error responses without buffering or replacing their content',async()=>{
  const response=protectPrivateResponse(new Request('https://investebtc.com.br/admin'),new Response('failure',{status:500}));
  expect(response.status).toBe(500);expect(await response.text()).toBe('failure');
  expect(response.headers.get('x-robots-tag')).toContain('noindex');
 });
});
