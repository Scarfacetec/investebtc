import { clearOptionalCookies, configurePublicTracking, isPrivatePath, loadAdvertising, PREFERENCES_EVENT, setAnalyticsBlocked, setGoogleChoice, type CookieChoice } from "./cookie-consent";

type ModeValues = { analyticsStoragePurposeConsentStatus: number; adStoragePurposeConsentStatus: number; adUserDataPurposeConsentStatus: number; adPersonalizationPurposeConsentStatus: number };
type TcData = { eventStatus?: string; gdprApplies?: boolean; listenerId?: number };
type TcfApi = (command: string, version: number, callback: (data: TcData, success: boolean) => void, parameter?: number) => void;
type CmpWindow = Window & {
  googlefc?: { callbackQueue: { push: (entry: Record<string, () => void>) => unknown }; getGoogleConsentModeValues?: () => ModeValues; showRevocationMessage?: () => void };
  __tcfapi?: TcfApi;
  adsbygoogle?: unknown[] & { pauseAdRequests?: number; requestNonPersonalizedAds?: number };
};
const denied = (): CookieChoice => ({ version: 1, analytics: false, advertising: false, savedAt: Date.now(), adUserData: false, adPersonalization: false });

export function choiceFromGoogle(values: ModeValues): CookieChoice {
  // Only GRANTED (1) enables anything; UNKNOWN, NOT_APPLICABLE and
  // NOT_CONFIGURED must never be promoted to consent by the portal.
  return { version: 1, savedAt: Date.now(), analytics: values.analyticsStoragePurposeConsentStatus === 1,
    advertising: values.adStoragePurposeConsentStatus === 1,
    adUserData: values.adUserDataPurposeConsentStatus === 1,
    adPersonalization: values.adPersonalizationPurposeConsentStatus === 1 };
}
export function pauseGoogleAds(paused: boolean) {
  const win = window as CmpWindow;
  win.adsbygoogle = win.adsbygoogle || [];
  win.adsbygoogle.pauseAdRequests = paused ? 1 : 0;
}

// Explicit Privacy & messaging loader supplied in the publisher's AdSense
// tagging screen. Loading consent independently avoids waiting for an ad
// request to bootstrap the CMP. AdSense itself stays unloaded until consent.
export function startGoogleCmp(path: () => string, onChoice: (choice: CookieChoice) => void, onError: () => void) {
  const win = window as CmpWindow;
  let active = true;
  let listenerId: number | undefined;
  let previous: CookieChoice | null = null;
  let pending: number | undefined;
  let waiting: number | undefined;
  const apply = (choice: CookieChoice) => {
    if (!active) return;
    if (waiting !== undefined) window.clearTimeout(waiting);
    if (previous?.analytics && !choice.analytics || previous?.advertising && !choice.advertising)
      clearOptionalCookies({ analytics: !choice.analytics, advertising: !choice.advertising });
    previous = choice;
    setGoogleChoice(choice);
    configurePublicTracking(choice, path());
    pauseGoogleAds(!choice.advertising || isPrivatePath(path()));
    if (win.adsbygoogle) win.adsbygoogle.requestNonPersonalizedAds = choice.adPersonalization ? 0 : 1;
    loadAdvertising(choice, path());
    onChoice(choice);
  };
  pauseGoogleAds(true);
  setGoogleChoice(null);
  configurePublicTracking(denied(), path());
  win.googlefc = win.googlefc || { callbackQueue: [] };
  win.googlefc.callbackQueue = win.googlefc.callbackQueue || [];
  const read = () => {
    if (!active || !win.googlefc?.getGoogleConsentModeValues) return;
    const values = win.googlefc.getGoogleConsentModeValues();
    if (![1, 2].includes(values.analyticsStoragePurposeConsentStatus) || ![1, 2].includes(values.adStoragePurposeConsentStatus)) {
      apply(denied()); onError(); return;
    }
    apply(choiceFromGoogle(values));
  };
  win.googlefc.callbackQueue.push({ CONSENT_MODE_DATA_READY: read });
  win.googlefc.callbackQueue.push({ CONSENT_API_READY: () => {
    if (!active) return;
    win.__tcfapi?.("addEventListener", 2, (tc, success) => {
      if (!active || !success) return;
      listenerId = tc.listenerId;
      if (tc.eventStatus === "cmpuishown") { apply(denied()); return; }
      if (tc.eventStatus === "tcloaded" || tc.eventStatus === "useractioncomplete") {
        // Let the CMP finish updating its consent-mode values for this action.
        if (pending !== undefined) window.clearTimeout(pending);
        pending = window.setTimeout(() => win.googlefc?.callbackQueue.push({ CONSENT_MODE_DATA_READY: read }), 0);
      }
    });
  } });
  const reopen = () => {
    apply(denied());
    win.googlefc?.callbackQueue.push({ CONSENT_API_READY: () => { if (active) win.googlefc?.showRevocationMessage?.(); } });
  };
  window.addEventListener(PREFERENCES_EVENT, reopen);
  let script = document.querySelector<HTMLScriptElement>("script[data-investe-cmp]");
  const fail = () => { if (active) { apply(denied()); onError(); } };
  if (!previous) waiting = window.setTimeout(fail, 20000);
  if (!script) {
    script = document.createElement("script");
    script.async = true; script.dataset.investeCmp = "true";
    script.src = "https://fundingchoicesmessages.google.com/i/pub-7192404808117122?ers=1";
    script.addEventListener("error", fail);
    document.head.append(script);
  }
  // Presence signal included in the Google-provided tagging snippet.
  if (!document.querySelector('iframe[name="googlefcPresent"]')) {
    const frame = document.createElement("iframe");
    frame.name = "googlefcPresent"; frame.title = "Google consent availability";
    frame.style.cssText = "width:0;height:0;border:none;z-index:-1000;left:-1000px;top:-1000px;display:none";
    document.body.append(frame);
  }
  return () => {
    active = false;
    if (pending !== undefined) window.clearTimeout(pending);
    if (waiting !== undefined) window.clearTimeout(waiting);
    pauseGoogleAds(true); setAnalyticsBlocked(true);
    window.removeEventListener(PREFERENCES_EVENT, reopen);
    script?.removeEventListener("error", fail);
    if (listenerId !== undefined) win.__tcfapi?.("removeEventListener", 2, () => {}, listenerId);
  };
}
