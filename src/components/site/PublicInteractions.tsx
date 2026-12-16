import { useEffect } from "react";
import { trackPublicEvent } from "@/lib/cookie-consent";
/** Only identifies the contact channel, never the message, phone or destination query. */
export function PublicInteractions() {
  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!anchor) return;
      let url: URL;
      try {
        url = new URL(anchor.getAttribute("href")!, location.href);
      } catch {
        return;
      }
      const channel =
        url.protocol === "mailto:"
          ? "email"
          : url.protocol === "tel:"
            ? "phone"
            : /^https?:$/.test(url.protocol) &&
                ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)
              ? "whatsapp"
              : null;
      if (channel) trackPublicEvent("contact_click", channel);
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  return null;
}
