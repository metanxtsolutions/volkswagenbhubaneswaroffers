import Script from "next/script";
import type { TrackingSettings } from "@/lib/settings-types";

const ID = /^[A-Za-z0-9_-]+$/;

/** Loads GTM, GA4, Google Ads and Meta Pixel when their IDs are set in Admin → Settings. */
export function TrackingScripts({ tracking }: { tracking: TrackingSettings }) {
  const gtm = ID.test(tracking.gtmId) ? tracking.gtmId : "";
  const ga4 = ID.test(tracking.ga4Id) ? tracking.ga4Id : "";
  const ads = ID.test(tracking.googleAdsId) ? tracking.googleAdsId : "";
  const pixel = /^\d+$/.test(tracking.metaPixelId) ? tracking.metaPixelId : "";
  const gtagId = ga4 || ads;
  const labels = Object.fromEntries(Object.entries(tracking.googleAdsLabels ?? {}).filter(([, v]) => v && ID.test(v)));

  return (
    <>
      <script
        id="vwb-tracking-config"
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];window.__VWB_TRACKING__=${JSON.stringify({ googleAdsId: ads, googleAdsLabels: labels }).replace(/</g, "\\u003c")};`,
        }}
      />
      {gtm && (
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}
        </Script>
      )}
      {gtagId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gtagId}`} strategy="afterInteractive" />
          <Script id="gtag-init" strategy="afterInteractive">
            {`function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());${ga4 ? `gtag('config','${ga4}');` : ""}${ads ? `gtag('config','${ads}');` : ""}`}
          </Script>
        </>
      )}
      {pixel && (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}
          </Script>
          {/* PageView for visitors with JavaScript off. */}
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img height="1" width="1" alt="" style={{ display: "none" }} src={`https://www.facebook.com/tr?id=${pixel}&ev=PageView&noscript=1`} />
          </noscript>
        </>
      )}
    </>
  );
}
