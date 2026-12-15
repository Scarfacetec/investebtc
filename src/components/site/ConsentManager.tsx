import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { CookieConsent } from "./CookieConsent";
import { configurePublicTracking, isPrivatePath, loadAdvertising, readCookieChoice, setAnalyticsBlocked, setConsentProvider, trackPublicPage, type CookieChoice } from "@/lib/cookie-consent";
import { pauseGoogleAds, startGoogleCmp } from "@/lib/google-cmp";

export function ConsentManager({ enabled, path }: { enabled: boolean; path: string }) {
  const [provider, setProvider] = useState<"pending" | "local" | "google" | "error">("pending");
  const router = useRouter();
  useEffect(() => {
    if (!enabled) { setProvider("pending"); setConsentProvider("pending"); setAnalyticsBlocked(true); return; }
    let active = true;
    setProvider("pending");
    setConsentProvider("pending");
    setAnalyticsBlocked(true);
    const preview = new URLSearchParams(location.search);
    if (preview.get("fc") === "alwaysshow" && preview.get("fctype") === "gdpr") {
      setConsentProvider("google"); setProvider("google"); return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    fetch("/api/privacy-region", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error("Region unavailable"); return response.json(); })
      .then(data => {
        if (!active) return;
        if (typeof data.googleCmp !== "boolean") throw new Error("Invalid region");
        const next = data.googleCmp ? "google" : "local";
        setConsentProvider(next); setProvider(next);
      }).catch(() => { if (active) setProvider("error"); })
      .finally(() => window.clearTimeout(timer));
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, [enabled]);
  useEffect(() => router.subscribe("onBeforeNavigate", event => {
    const privatePage = isPrivatePath(event.toLocation.pathname);
    setAnalyticsBlocked(privatePage || !readCookieChoice()?.analytics);
    if (privatePage) pauseGoogleAds(true);
  }), [router]);
  if (!enabled) return null;
  if (provider === "google") return <GoogleConsent path={path} />;
  if (provider === "local") return <CookieConsent enabled path={path} />;
  if (provider === "error") return <ConsentUnavailable />;
  return null;
}
function ConsentUnavailable() {
  return <section className="cookie-notice" role="region" aria-label="Consentimento indisponível"><div className="cookie-notice-inner">
    <div><h2>Preferências de privacidade</h2><p>Não foi possível carregar as opções. Estatísticas e solicitações de anúncios permanecem desativadas. Você pode continuar lendo.</p><a href="/pagina/cookies">Política de Cookies</a></div>
    <div className="cookie-notice-actions"><button type="button" onClick={() => location.reload()}>Tentar novamente</button></div>
  </div></section>;
}
function GoogleConsent({ path }: { path: string }) {
  const [choice, setChoice] = useState<CookieChoice | null>(null);
  const [error, setError] = useState(false);
  const currentPath = useRef(path);
  const lastPage = useRef("");
  currentPath.current = path;
  useEffect(() => startGoogleCmp(() => currentPath.current, choice => { setChoice(choice); setError(false); }, () => setError(true)), []);
  useEffect(() => {
    if (!choice) return;
    configurePublicTracking(choice, path);
    pauseGoogleAds(!choice.advertising || isPrivatePath(path));
    loadAdvertising(choice, path);
    if (choice.analytics && lastPage.current !== path) { trackPublicPage(path); lastPage.current = path; }
    if (!choice.analytics) lastPage.current = "";
  }, [choice, path]);
  return error ? <ConsentUnavailable /> : null;
}
