import {beforeEach,describe,expect,it} from "vitest";
import {CONSENT_KEY,CONSENT_MAX_AGE,configurePublicTracking,GA_ID,isPrivatePath,loadAdvertising,parseCookieChoice,readCookieChoice,saveCookieChoice,trackPublicPage,trackPublicEvent} from "../lib/cookie-consent";
const now=Date.now();
const sample={version:1 as const,analytics:true,advertising:false,savedAt:now};
beforeEach(()=>{
 window.localStorage.clear();
 document.querySelectorAll('script[data-investe-analytics],script[data-investe-advertising]').forEach(e=>e.remove());
 for(const key of ['gtag','dataLayer','__investeGaConfigured',`ga-disable-${GA_ID}`])delete (window as unknown as Record<string,unknown>)[key];
});
it('only emits allowlisted events with consent and without contact content',()=>{
  trackPublicEvent('contact_click','whatsapp');expect((window as unknown as {dataLayer?:unknown[]}).dataLayer).toBeUndefined();
  configurePublicTracking(saveCookieChoice(true,false),'/');trackPublicEvent('contact_request_prepared','whatsapp');trackPublicEvent('contact_click','secret message');
  const commands=(window as unknown as {dataLayer:ArrayLike<unknown>[]}).dataLayer.map(command=>Array.from(command));
  expect(commands.filter(a=>a[0]==='event')).toEqual([['event','contact_request_prepared',{channel:'whatsapp',send_to:GA_ID,page_location:location.origin+location.pathname}]]);
});
describe('Cookie decisions and tracking gates',()=>{
 it('rejects missing, corrupt, future and expired choices',()=>{
   expect(parseCookieChoice(null,now)).toBeNull();expect(parseCookieChoice('{',now)).toBeNull();
   expect(parseCookieChoice(JSON.stringify({...sample,savedAt:now+1}),now)).toBeNull();
   expect(parseCookieChoice(JSON.stringify({...sample,savedAt:now-CONSENT_MAX_AGE}),now)).toBeNull();
   expect(parseCookieChoice(JSON.stringify({...sample,analytics:'true'}),now)).toBeNull();
   expect(parseCookieChoice(JSON.stringify(sample),now)).toEqual(sample);
 });
 it('keeps rejected categories unloaded and remembers rejection',()=>{
   const choice=saveCookieChoice(false,false);configurePublicTracking(choice,'/');loadAdvertising(choice,'/');trackPublicPage('/');
   expect(readCookieChoice()).toEqual(choice);
   expect(document.querySelector('script[src*="googletagmanager"],script[src*="adsbygoogle"]')).toBeNull();
   expect((window as unknown as Record<string,unknown>)[`ga-disable-${GA_ID}`]).toBe(true);
 });
 it('loads analytics alone, without automatic page views or duplicate scripts',()=>{
   const choice=saveCookieChoice(true,false);configurePublicTracking(choice,'/');configurePublicTracking(choice,'/');loadAdvertising(choice,'/');trackPublicPage('/');
   expect(document.querySelectorAll('script[data-investe-analytics]')).toHaveLength(1);
   expect(document.querySelector('script[data-investe-advertising]')).toBeNull();
   const commands=(window as unknown as {dataLayer:ArrayLike<unknown>[]}).dataLayer.map(command=>Array.from(command));
   expect(commands).toContainEqual(['config',GA_ID,expect.objectContaining({send_page_view:false})]);
   expect(commands.filter(a=>a[0]==='event'&&a[1]==='page_view')).toHaveLength(1);
 });
 it('loads advertising alone and deduplicates the script',()=>{
   const choice=saveCookieChoice(false,true);configurePublicTracking(choice,'/');loadAdvertising(choice,'/');loadAdvertising(choice,'/');
   expect(document.querySelector('script[data-investe-analytics]')).toBeNull();
   expect(document.querySelectorAll('script[data-investe-advertising]')).toHaveLength(1);
 });
 it.each(['/admin','/admin/usuarios','/auth'])('does not load Google tags or emit page views at %s',path=>{
   const choice=saveCookieChoice(true,true);configurePublicTracking(choice,path);loadAdvertising(choice,path);trackPublicPage(path);
   expect(document.querySelector('script[data-investe-analytics],script[data-investe-advertising]')).toBeNull();
   expect(isPrivatePath(path)).toBe(true);
 });
 it('keeps rejection separate from no choice',()=>{
   expect(window.localStorage.getItem(CONSENT_KEY)).toBeNull();saveCookieChoice(false,false);expect(readCookieChoice()?.analytics).toBe(false);
 });
});
