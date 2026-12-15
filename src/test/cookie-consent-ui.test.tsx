import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {act,cleanup,fireEvent,render,screen} from "@testing-library/react";
const mock=vi.hoisted(()=>({router:{subscribe:vi.fn(()=>()=>{})}}));
vi.mock('@tanstack/react-router',()=>({useRouter:()=>mock.router}));
import {CookieConsent} from '../components/site/CookieConsent';
import {GA_ID,openCookiePreferences,readCookieChoice} from '../lib/cookie-consent';
beforeEach(()=>{window.localStorage.clear();document.querySelectorAll('script[data-investe-analytics],script[data-investe-advertising]').forEach(e=>e.remove());for(const key of ['gtag','dataLayer','__investeGaConfigured',`ga-disable-${GA_ID}`])delete (window as unknown as Record<string,unknown>)[key];});
afterEach(cleanup);
describe('Public cookie notice',()=>{
 it('shows clear rejection and does not load optional scripts before choosing',()=>{
   render(<CookieConsent enabled path="/"/>);
   expect(screen.getByRole('region',{name:'Preferências de cookies'})).toBeInTheDocument();
   expect(document.querySelector('script[data-investe-analytics],script[data-investe-advertising]')).toBeNull();
   fireEvent.click(screen.getByRole('button',{name:'Rejeitar não necessários'}));
   expect(readCookieChoice()).toEqual(expect.objectContaining({analytics:false,advertising:false}));
   expect(screen.queryByRole('region')).toBeNull();
   act(()=>openCookiePreferences());
   expect(screen.getByLabelText(/^Estatísticas/)).not.toBeChecked();
 });
 it('allows separate statistics consent and loads no advertising',()=>{
   render(<CookieConsent enabled path="/pagina/cookies"/>);
   fireEvent.click(screen.getByRole('button',{name:'Personalizar'}));
   expect(screen.getByLabelText(/^Estatísticas/)).not.toBeChecked();
   expect(screen.getByLabelText(/^Publicidade/)).not.toBeChecked();
   fireEvent.click(screen.getByLabelText(/^Estatísticas/));
   fireEvent.click(screen.getByRole('button',{name:'Salvar preferências'}));
   expect(document.querySelector('script[data-investe-analytics]')).not.toBeNull();
   expect(document.querySelector('script[data-investe-advertising]')).toBeNull();
   expect(readCookieChoice()).toEqual(expect.objectContaining({analytics:true,advertising:false}));
 });
 it('stays hidden on administration and blocks tracking before private navigation',()=>{
   render(<CookieConsent enabled={false} path="/admin/usuarios"/>);
   expect(screen.queryByRole('region')).toBeNull();
   expect(document.querySelector('script[data-investe-analytics],script[data-investe-advertising]')).toBeNull();
   const callback=mock.router.subscribe.mock.calls.at(-1)![1] as unknown as (event:{toLocation:{pathname:string}})=>void;
   callback({toLocation:{pathname:'/admin'}});
   expect((window as unknown as Record<string,unknown>)[`ga-disable-${GA_ID}`]).toBe(true);
 });
 it('counts returning to the same public page after administration without counting the panel',()=>{
   const view=render(<CookieConsent enabled path="/"/>);
   fireEvent.click(screen.getByRole('button',{name:'Personalizar'}));fireEvent.click(screen.getByLabelText(/^Estatísticas/));fireEvent.click(screen.getByRole('button',{name:'Salvar preferências'}));
   view.rerender(<CookieConsent enabled={false} path="/admin"/>);
   view.rerender(<CookieConsent enabled path="/"/>);
   const events=(window as unknown as {dataLayer:ArrayLike<unknown>[]}).dataLayer.map(c=>Array.from(c)).filter(c=>c[0]==='event');
   expect(events).toHaveLength(2);expect(events.every(c=>(c[2] as {page_path:string}).page_path==='/')).toBe(true);
 });
});
