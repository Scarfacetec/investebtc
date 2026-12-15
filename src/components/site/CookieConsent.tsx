import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { clearOptionalCookies, configurePublicTracking, CONSENT_KEY, loadAdvertising, openCookiePreferences, PREFERENCES_EVENT, readCookieChoice, saveCookieChoice, setAnalyticsBlocked, trackPublicPage, type CookieChoice } from "@/lib/cookie-consent";

export { openCookiePreferences };
export function CookieConsent({enabled,path}:{enabled:boolean;path:string}) {
  const router=useRouter();
  const [ready,setReady]=useState(false);
  const [choice,setChoice]=useState<CookieChoice|null>(null);
  const [open,setOpen]=useState(false);
  const [custom,setCustom]=useState(false);
  const [analytics,setAnalytics]=useState(false);
  const [advertising,setAdvertising]=useState(false);
  const lastPage=useRef("");
  useEffect(()=>{
    const saved=readCookieChoice();setChoice(saved);setAnalytics(saved?.analytics??false);setAdvertising(saved?.advertising??false);setOpen(!saved);setReady(true);
    const show=()=>{const saved=readCookieChoice();setAnalytics(saved?.analytics??false);setAdvertising(saved?.advertising??false);setCustom(true);setOpen(true);};
    window.addEventListener(PREFERENCES_EVENT,show);
    return ()=>window.removeEventListener(PREFERENCES_EVENT,show);
  },[]);
  useEffect(()=>router.subscribe("onBeforeNavigate",event=>{
    setAnalyticsBlocked(!readCookieChoice()?.analytics || /^\/(admin|auth)(\/|$)/.test(event.toLocation.pathname));
  }),[router]);
  useEffect(()=>{
    const sync=(event:StorageEvent)=>{
      if(event.key!==null&&event.key!==CONSENT_KEY)return;
      const saved=readCookieChoice();
      setAnalyticsBlocked(!saved?.analytics);
      setChoice(saved);setAnalytics(saved?.analytics??false);setAdvertising(saved?.advertising??false);setOpen(!saved);
      if(choice?.analytics&&!saved?.analytics || choice?.advertising&&!saved?.advertising)location.reload();
    };
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[choice]);
  useEffect(()=>{
    setAnalyticsBlocked(!enabled || !choice?.analytics);
    if (!ready || !enabled || !choice) {if(!enabled)lastPage.current="";return;}
    configurePublicTracking(choice,path);
    if (choice.analytics && lastPage.current!==path) {trackPublicPage(path);lastPage.current=path;}
    if (!choice.analytics)lastPage.current="";
    const timer=window.setTimeout(()=>loadAdvertising(choice,path),1500);
    return ()=>window.clearTimeout(timer);
  },[choice,enabled,path,ready]);
  const save=(stats:boolean,ads:boolean)=>{
    const revoke=Boolean(choice?.analytics&&!stats || choice?.advertising&&!ads);
    const saved=saveCookieChoice(stats,ads);
    configurePublicTracking(saved,path);
    setChoice(saved);setAnalytics(stats);setAdvertising(ads);setOpen(false);
    if (!stats || !ads) clearOptionalCookies({analytics:!stats,advertising:!ads});
    if (revoke) location.reload();
  };
  if (!enabled || !ready || !open)return null;
  return <section className="cookie-notice" role="region" aria-label="Preferências de cookies">
    <div className="cookie-notice-inner">
      <div><h2>{custom?"Suas preferências de cookies":"Este site utiliza cookies"}</h2>
        <p>Usamos recursos necessários ao funcionamento. Estatísticas e cookies de publicidade do Google dependem da sua escolha. Você pode rejeitar os não necessários e alterar sua decisão no rodapé.</p>
        <p><a href="/pagina/cookies">Política de Cookies</a> · <a href="/pagina/privacidade">Privacidade</a></p>
        {custom&&<div className="cookie-categories">
          <label><input type="checkbox" checked disabled/>Necessários <span>Sempre ativos: funcionamento, segurança e sua preferência.</span></label>
          <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/>Estatísticas <span>Google Analytics e métricas internas de leitura e banners.</span></label>
          <label><input type="checkbox" checked={advertising} onChange={e=>setAdvertising(e.target.checked)}/>Publicidade <span>Carregamento do Google AdSense e seus cookies.</span></label>
        </div>}
      </div>
      <div className="cookie-notice-actions">
        <button type="button" onClick={()=>save(false,false)}>Rejeitar não necessários</button>
        {custom?<button type="button" onClick={()=>save(analytics,advertising)}>Salvar preferências</button>:<button type="button" onClick={()=>setCustom(true)}>Personalizar</button>}
        <button type="button" className="cookie-accept" onClick={()=>save(true,true)}>Aceitar todos</button>
        {choice&&<button type="button" onClick={()=>setOpen(false)}>Fechar sem alterar</button>}
      </div>
    </div>
  </section>;
}
