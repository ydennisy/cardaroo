'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

function SuccessContent() {
  const searchParams = useSearchParams();
  const cardId = searchParams.get('card_id');
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'purchase_complete', {
        card_id: cardId ?? '',
        session_id: sessionId ?? '',
      });
    }
  }, [cardId, sessionId]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
        <svg
          className="h-10 w-10 text-emerald-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 12.75l6 6 9-13.5"
          />
        </svg>
      </div>

      <h1 className="font-display mb-4 text-3xl font-bold">
        Order Successful!
      </h1>
      <p className="mb-8 text-lg text-muted-foreground">
        Thank you for your order! Your personalized greeting card is being
        processed.
      </p>

      <div className="mb-8 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-left">
        <h2 className="mb-4 font-display font-semibold text-emerald-900">
          What&apos;s next
        </h2>
        <ul className="space-y-3 text-sm text-emerald-800">
          {[
            'Payment processed successfully',
            'Card printed within 1-2 business days',
            'Tracking info sent via email',
            'Delivery according to selected shipping method',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <svg
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </div>

      {sessionId && (
        <p className="mb-6 text-xs text-muted-foreground">
          Order Reference: {sessionId}
        </p>
      )}

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/create">Create Another Card</Link>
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

function SuccessPage() {
  return (
    <Suspense>
      <SuccessContent />
    </Suspense>
  );
}

export default SuccessPage;
