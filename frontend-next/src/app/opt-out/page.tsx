'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const COOKIE_NAME = 'ga_optout';
const ONE_YEAR = 60 * 60 * 24 * 365;

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, maxAge: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC`;
}

function OptOutPage() {
  const [isOptedOut, setIsOptedOut] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsOptedOut(getCookie(COOKIE_NAME) === 'true');
    setIsReady(true);
  }, []);

  const handleOptOut = () => {
    setCookie(COOKIE_NAME, 'true', ONE_YEAR);
    setIsOptedOut(true);
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
  };

  const handleOptIn = () => {
    deleteCookie(COOKIE_NAME);
    setIsOptedOut(false);
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
    }
  };

  if (!isReady) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="font-display mb-2 text-3xl font-bold">
            Analytics Preferences
          </h1>
          <p className="text-muted-foreground">
            Manage your data tracking preferences
          </p>
        </div>

        <div
          className={`mb-8 rounded-lg border p-4 ${
            isOptedOut
              ? 'border-red-200 bg-red-50'
              : 'border-emerald-200 bg-emerald-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <svg
              className={`h-5 w-5 ${isOptedOut ? 'text-red-500' : 'text-emerald-500'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              {isOptedOut ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              )}
            </svg>
            <div>
              <p
                className={`font-medium ${isOptedOut ? 'text-red-800' : 'text-emerald-800'}`}
              >
                Current status: {isOptedOut ? 'Opted out' : 'Opted in'}
              </p>
              <p
                className={`text-sm ${isOptedOut ? 'text-red-600' : 'text-emerald-600'}`}
              >
                Analytics tracking is {isOptedOut ? 'disabled' : 'enabled'} on
                this device
              </p>
            </div>
          </div>
        </div>

        <div className="mb-8 space-y-4 text-sm text-muted-foreground">
          <h2 className="font-display text-lg font-semibold text-foreground">
            About our analytics
          </h2>
          <p>
            We use Google Analytics to understand how our service is used and to
            improve your experience. This helps us run our business effectively
            by providing insights into:
          </p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Which features are most popular</li>
            <li>How users navigate through our app</li>
            <li>Performance metrics to optimize load times</li>
            <li>General usage patterns to guide development</li>
          </ul>
          <p>
            <strong className="text-foreground">Important:</strong> Your opt-out
            preference is stored locally on this device only. If you use
            multiple devices or clear your browser data, you&apos;ll need to set
            your preference again.
          </p>
        </div>

        <div className="flex justify-center">
          {isOptedOut ? (
            <Button size="lg" onClick={handleOptIn}>
              Enable analytics on this device
            </Button>
          ) : (
            <Button variant="outline" size="lg" onClick={handleOptOut}>
              Disable analytics on this device
            </Button>
          )}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            &larr; Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default OptOutPage;
