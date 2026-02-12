'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';

const GTAG_ID = process.env.NEXT_PUBLIC_GTAG_ID;
const IS_PRODUCTION = process.env.NEXT_PUBLIC_NODE_ENV === 'production';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function Analytics() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (!GTAG_ID || !IS_PRODUCTION) return;
    const isOptedOut = getCookie('ga_optout') === 'true';
    if (isOptedOut) {
      document.cookie = `ga-disable-${GTAG_ID}=true; path=/; max-age=31536000`;
      return;
    }
    setShouldLoad(true);
  }, []);

  if (!shouldLoad || !GTAG_ID) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GTAG_ID}`}
        strategy="afterInteractive"
      />
      <Script id="gtag-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_personalization: 'denied',
            ad_user_data: 'denied',
          });
          gtag('config', '${GTAG_ID}');
        `}
      </Script>
    </>
  );
}

export { Analytics };
