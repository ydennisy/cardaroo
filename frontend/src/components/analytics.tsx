'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { shouldLoadAnalytics } from '@/lib/analytics-helpers';

const GTAG_ID = process.env.NEXT_PUBLIC_GTAG_ID;

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function Analytics() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const isOptedOut = getCookie('ga_optout') === 'true';
    const canLoad = shouldLoadAnalytics({
      gtagId: GTAG_ID,
      // NODE_ENV is build-time controlled by Next.js and does not rely on
      // custom public env wiring, so production analytics is reliable.
      nodeEnv: process.env.NODE_ENV,
    });

    if (!canLoad || !GTAG_ID) return;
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
