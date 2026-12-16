import { useEffect, useState } from "react";

export const CONSENT_KEY = "investebtc-cookie-consent-v1";
export const CONSENT_EVENT = "investe-cookie-consent-change";
export const PREFERENCES_EVENT = "investe-cookie-preferences";
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60 * 1000;
export const GA_ID = "G-7RZNCMRGNK";
export type CookieChoice = { version: 1; analytics: boolean; advertising: boolean; savedAt: number; adUserData?: boolean; adPersonalization?: boolean };
type ConsentWindow = Window & { __investeConsentProvider?: "pending" | "local" | "google"; __investeGoogleChoice?: CookieChoice | null };
export function setConsentProvider(provider: "pending" | "local" | "google") {
  const win = window as ConsentWindow;
  win.__investeConsentProvider = provider;
  if (provider !== "local") win.__investeGoogleChoice = null;
  window.dispatchEvent(new Event(CONSENT_EVENT));
}
export function setGoogleChoice(choice: CookieChoice | null) {
  (window as ConsentWindow).__investeGoogleChoice = choice;
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function parseCookieChoice(raw: string | null, time = Date.now()): CookieChoice | null {
  try {
    const value = JSON.parse(raw || "null");
    if (value?.version !== 1 || typeof value.analytics !== "boolean" || typeof value.advertising !== "boolean" ||
      !Number.isFinite(value.savedAt) || value.savedAt > time || time - value.savedAt >= CONSENT_MAX_AGE) return null;
    return value;
  } catch { return null; }
}
export function readCookieChoice(): CookieChoice | null {
  const win = window as ConsentWindow;
  if (win.__investeConsentProvider === "pending") return null;
  if (win.__investeConsentProvider === "google") return win.__investeGoogleChoice ?? null;
  try { return parseCookieChoice(window.localStorage.getItem(CONSENT_KEY)); } catch { return null; }
}
export function isPrivatePath(path: string) { return /^\/(?:admin|auth)(?:\/|$)/.test(path); }
export function openCookiePreferences() { window.dispatchEvent(new Event(PREFERENCES_EVENT)); }
export function setAnalyticsBlocked(blocked: boolean) { Object.assign(window, { [`ga-disable-${GA_ID}`]: blocked }); }

type TrackingWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __investeGaConfigured?: boolean };
export function configurePublicTracking(choice: CookieChoice, path: string) {
  const win = window as TrackingWindow;
  setAnalyticsBlocked(!choice.analytics || isPrivatePath(path));
  if (isPrivatePath(path)) return;
  if (!win.gtag) {
    win.dataLayer = win.dataLayer || [];
    win.gtag = function () { win.dataLayer!.push(arguments); };
    win.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    win.gtag("js", new Date());
  }
  win.gtag("consent", "update", {
    analytics_storage: choice.analytics ? "granted" : "denied",
    ad_storage: choice.advertising ? "granted" : "denied",
    ad_user_data: (choice.adUserData ?? choice.advertising) ? "granted" : "denied",
    ad_personalization: (choice.adPersonalization ?? choice.advertising) ? "granted" : "denied",
  });
  if (choice.analytics && !win.__investeGaConfigured) {
    win.__investeGaConfigured = true;
    win.gtag("config", GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: choice.adPersonalization ?? choice.advertising,
      ...(location.search.includes("ga_debug=1") ? {debug_mode:true} : {}) });
    const script = document.createElement("script");
    script.async = true;
    script.dataset.investeAnalytics = "true";
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.append(script);
  }
}
export function loadAdvertising(choice: CookieChoice, path: string) {
  if (!choice.advertising || isPrivatePath(path)) return;
  const win = window as Window & { adsbygoogle?: unknown[] & { pauseAdRequests?: number } };
  if (win.adsbygoogle) win.adsbygoogle.pauseAdRequests = 0;
  if (document.querySelector("script[data-investe-advertising]")) return;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.investeAdvertising = "true";
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7192404808117122";
  document.head.append(script);
}
export function trackPublicPage(path: string) {
  if (isPrivatePath(path) || !readCookieChoice()?.analytics) return;
  (window as TrackingWindow).gtag?.("event", "page_view", {page_location:location.href,page_path:`${path}${location.search}`,page_title:document.title,send_to:GA_ID});
}
export function saveCookieChoice(analytics: boolean, advertising: boolean): CookieChoice {
  const choice: CookieChoice = {version:1,analytics,advertising,savedAt:Date.now()};
  try { window.localStorage.setItem(CONSENT_KEY,JSON.stringify(choice)); } catch { /* choice still applies for this page */ }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT,{detail:choice}));
  return choice;
}
export function clearOptionalCookies({analytics=true,advertising=true}:{analytics?:boolean;advertising?:boolean}={}) {
  const domains = ["",location.hostname,`.${location.hostname}`];
  for (const item of document.cookie.split(";")) {
    const name = item.split("=")[0].trim();
    if (!(analytics&&/^(?:_ga(?:_|$)|_gid$|_gat)/.test(name) || advertising&&/^(?:_gcl_|__gads$|__gpi$|__eoi$)/.test(name))) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/;${domain?` domain=${domain};`:""} SameSite=Lax; Secure`;
  }
}
export function useAnalyticsConsent() {
  const [allowed,setAllowed] = useState(false);
  useEffect(()=>{
    const update=()=>setAllowed(location.hostname.startsWith("abc24horas.") || Boolean((window as ConsentWindow).__investeConsentProvider && readCookieChoice()?.analytics));
    update(); window.addEventListener(CONSENT_EVENT,update);window.addEventListener("storage",update);
    return ()=>{window.removeEventListener(CONSENT_EVENT,update);window.removeEventListener("storage",update);};
  },[]);
  return allowed;
}

export function trackPublicEvent(name:'contact_click'|'contact_request_prepared'|'share_click',channel:string){
  if(typeof window==='undefined'||isPrivatePath(location.pathname)||!readCookieChoice()?.analytics)return;
  const allowed=name==='share_click'?['wa','fb','ig','x','copy']:['whatsapp','phone','email'];
  if(!allowed.includes(channel))return;
  (window as TrackingWindow).gtag?.('event',name,{channel,send_to:GA_ID,page_location:location.origin+location.pathname});
}
