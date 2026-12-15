import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { choiceFromGoogle, startGoogleCmp } from "../lib/google-cmp";
import { CONSENT_EVENT, GA_ID, openCookiePreferences, readCookieChoice, saveCookieChoice, setConsentProvider } from "../lib/cookie-consent";
import { privacyRegionResponse, usesGoogleCmp } from "../lib/privacy-region";

const state = () => window as unknown as Record<string, any>;
beforeEach(() => {
  window.localStorage.clear();
  document.querySelectorAll("script[data-investe-analytics],script[data-investe-advertising],script[data-investe-cmp],iframe[name=googlefcPresent]").forEach(el => el.remove());
  for (const key of ["googlefc", "__tcfapi", "adsbygoogle", "__investeConsentProvider", "__investeGoogleChoice", "gtag", "dataLayer", "__investeGaConfigured", `ga-disable-${GA_ID}`]) delete state()[key];
});
afterEach(() => vi.useRealTimers());
describe("Google-certified CMP bridge", () => {
  it("selects EEA, UK, Switzerland and unknown regions conservatively", async () => {
    for (const country of ["PT", "DE", "GB", "CH", "NO", "IS", "LI", "XX", undefined]) expect(usesGoogleCmp(country)).toBe(true);
    expect(usesGoogleCmp("BR")).toBe(false); expect(usesGoogleCmp("US")).toBe(false);
    const response = privacyRegionResponse("BR");
    expect(await response.json()).toEqual({ googleCmp: false });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("does not reuse a Brazilian local choice as European TCF consent", () => {
    saveCookieChoice(true, true); setConsentProvider("pending"); expect(readCookieChoice()).toBeNull();
    setConsentProvider("google"); expect(readCookieChoice()).toBeNull();
    setConsentProvider("local"); expect(readCookieChoice()?.analytics).toBe(true);
  });
  it("does not convert unknown, denied or unconfigured purposes into granted consent", () => {
    for (const value of [0, 2, 3, 4]) {
      const choice = choiceFromGoogle({ analyticsStoragePurposeConsentStatus: value, adStoragePurposeConsentStatus: value, adUserDataPurposeConsentStatus: value, adPersonalizationPurposeConsentStatus: value });
      expect(choice).toMatchObject({ analytics: false, advertising: false, adUserData: false, adPersonalization: false });
    }
  });
  it("pauses ads before loading the CMP, preserves separate purposes, and handles revocation", () => {
    vi.useFakeTimers(); setConsentProvider("google");
    let values = { analyticsStoragePurposeConsentStatus: 1, adStoragePurposeConsentStatus: 1, adUserDataPurposeConsentStatus: 2, adPersonalizationPurposeConsentStatus: 2 };
    let listener: (data: any, success: boolean) => void = () => {};
    state().__tcfapi = vi.fn((command, _version, cb) => { if (command === "addEventListener") listener = cb; });
    const onChoice = vi.fn(); const error = vi.fn();
    const stop = startGoogleCmp(() => "/", onChoice, error);
    expect(state().adsbygoogle.pauseAdRequests).toBe(1);
    expect(document.querySelector("script[data-investe-cmp]")).not.toBeNull();
    expect(document.querySelector("script[data-investe-advertising]")).toBeNull();
    expect(document.querySelector("script[data-investe-analytics]")).toBeNull();
    const queue = state().googlefc.callbackQueue as Array<Record<string, () => void>>;
    state().googlefc.getGoogleConsentModeValues = () => values;
    queue.find(item => item.CONSENT_API_READY)!.CONSENT_API_READY();
    queue.find(item => item.CONSENT_MODE_DATA_READY)!.CONSENT_MODE_DATA_READY();
    expect(state().adsbygoogle.pauseAdRequests).toBe(0);
    expect(state().adsbygoogle.requestNonPersonalizedAds).toBe(1);
    expect(readCookieChoice()).toMatchObject({ analytics: true, advertising: true, adUserData: false, adPersonalization: false });
    const commands = state().dataLayer.map((entry: ArrayLike<unknown>) => Array.from(entry));
    expect(commands).toContainEqual(["consent", "update", expect.objectContaining({ ad_storage: "granted", ad_user_data: "denied", ad_personalization: "denied" })]);
    values = { analyticsStoragePurposeConsentStatus: 2, adStoragePurposeConsentStatus: 2, adUserDataPurposeConsentStatus: 2, adPersonalizationPurposeConsentStatus: 2 };
    listener({ eventStatus: "useractioncomplete", listenerId: 8 }, true); vi.runOnlyPendingTimers();
    queue.at(-1)!.CONSENT_MODE_DATA_READY();
    expect(readCookieChoice()?.analytics).toBe(false); expect(state().adsbygoogle.pauseAdRequests).toBe(1);
    expect(state()[`ga-disable-${GA_ID}`]).toBe(true);
    state().googlefc.showRevocationMessage = vi.fn(); openCookiePreferences();
    queue.at(-1)!.CONSENT_API_READY(); expect(state().googlefc.showRevocationMessage).toHaveBeenCalledOnce();
    stop(); expect(state().__tcfapi).toHaveBeenCalledWith("removeEventListener", 2, expect.any(Function), 8);
  });
  it("fails closed when the CMP script cannot load", () => {
    setConsentProvider("google"); const error = vi.fn();
    const stop = startGoogleCmp(() => "/", vi.fn(), error);
    document.querySelector("script[data-investe-cmp]")!.dispatchEvent(new Event("error"));
    expect(error).toHaveBeenCalledOnce(); expect(state().adsbygoogle.pauseAdRequests).toBe(1); expect(readCookieChoice()?.analytics).toBe(false); stop();
  });
  it.each(['invalid-purpose','script-error'])('revokes stale in-memory grants after a later CMP failure: %s', failure => {
    setConsentProvider('google');
    let values = {analyticsStoragePurposeConsentStatus:1,adStoragePurposeConsentStatus:1,adUserDataPurposeConsentStatus:1,adPersonalizationPurposeConsentStatus:1};
    const choiceChanged=vi.fn(), error=vi.fn();
    const stop=startGoogleCmp(()=> '/',choiceChanged,error);
    state().googlefc.getGoogleConsentModeValues=()=>values;
    const ready=state().googlefc.callbackQueue.find((item:Record<string,unknown>)=>item.CONSENT_MODE_DATA_READY).CONSENT_MODE_DATA_READY;
    ready();
    expect(readCookieChoice()?.analytics).toBe(true);
    if(failure==='invalid-purpose'){
      values={analyticsStoragePurposeConsentStatus:3,adStoragePurposeConsentStatus:3,adUserDataPurposeConsentStatus:3,adPersonalizationPurposeConsentStatus:3};ready();
    }else document.querySelector('script[data-investe-cmp]')!.dispatchEvent(new Event('error'));
    expect(error).toHaveBeenCalledOnce();
    expect(readCookieChoice()).toMatchObject({analytics:false,advertising:false});
    expect(choiceChanged).toHaveBeenLastCalledWith(expect.objectContaining({analytics:false,advertising:false}));
    expect(state().adsbygoogle.pauseAdRequests).toBe(1);
    expect(state()[`ga-disable-${GA_ID}`]).toBe(true);
    stop();
  });
});
