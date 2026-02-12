'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

function CancelContent() {
  const searchParams = useSearchParams();
  const cardId = searchParams.get('card_id');

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'purchase_cancelled', {
        card_id: cardId ?? '',
      });
    }
  }, [cardId]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
        <svg
          className="h-10 w-10 text-red-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </div>

      <h1 className="font-display mb-4 text-3xl font-bold">
        Payment Cancelled
      </h1>
      <p className="mb-8 text-lg text-muted-foreground">
        Your payment was cancelled. No charges were made to your account.
      </p>

      <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-6 text-left">
        <h2 className="mb-4 font-display font-semibold text-amber-900">
          What now
        </h2>
        <ul className="space-y-3 text-sm text-amber-800">
          {[
            'Your card design is still saved',
            'You can retry payment anytime',
            'Consider sending a free e-card instead',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <svg
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
                />
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button size="lg" onClick={() => window.history.back()}>
          Try Payment Again
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/create">Create New Card</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>

      <div className="mt-10 border-t border-border pt-6">
        <p className="text-xs text-muted-foreground">
          Need help? Contact us at{' '}
          <a
            href="mailto:hello@cardaroo.shop"
            className="text-primary hover:underline"
          >
            hello@cardaroo.shop
          </a>
        </p>
      </div>
    </div>
  );
}

function CancelPage() {
  return (
    <Suspense>
      <CancelContent />
    </Suspense>
  );
}

export default CancelPage;
