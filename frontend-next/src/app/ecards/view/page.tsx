'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiUrl } from '@/lib/api';

interface ApiEcard {
  id: string;
  cardId: string;
  from: string;
  to: string;
  message: string;
  image: string;
  imageUrl: string;
  sentAt: string;
}

function EcardViewerPage() {
  const [ecard, setEcard] = useState<ApiEcard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const segments = window.location.pathname.split('/').filter(Boolean);
    // url shape: /ecards/{id} - firebase rewrites to /ecards/view
    const id = segments.length >= 2 ? segments[segments.length - 1] : null;

    if (!id || id === 'view') {
      setError('No e-card ID found in the URL.');
      setIsLoading(false);
      return;
    }

    async function fetchEcard(ecardId: string) {
      try {
        const res = await fetch(apiUrl(`/ecards/${ecardId}`));
        if (!res.ok) {
          if (res.status === 404) {
            setError(
              'We could not find this e-card. It may have expired or been removed.'
            );
          } else {
            setError(
              'Something went wrong while loading this e-card. Please try again later.'
            );
          }
          return;
        }
        const data = (await res.json()) as { ecard?: ApiEcard };
        if (data.ecard) {
          setEcard(data.ecard);
        } else {
          setError('We could not display this e-card.');
        }
      } catch {
        setError(
          'Something went wrong while loading this e-card. Please try again later.'
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchEcard(id);
  }, []);

  const imageSrc = ecard
    ? ecard.imageUrl ||
      (ecard.image ? `data:image/png;base64,${ecard.image}` : '')
    : '';

  const sentAtLabel = (() => {
    if (!ecard?.sentAt) return '';
    const date = new Date(ecard.sentAt);
    if (isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(date);
  })();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Skeleton className="mx-auto mb-4 h-8 w-8 rounded-full" />
        <Skeleton className="mx-auto mb-2 h-6 w-64" />
        <Skeleton className="mx-auto h-80 w-full max-w-md rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <svg
            className="h-8 w-8 text-destructive"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
        </div>
        <h1 className="font-display mb-2 text-2xl font-bold">
          E-card not found
        </h1>
        <p className="mb-6 text-muted-foreground">{error}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/create">Design your own card</Link>
          </Button>
          <Button asChild variant="outline">
            <a href="https://cardaroo.shop">Visit cardaroo.shop</a>
          </Button>
        </div>
      </div>
    );
  }

  if (!ecard) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted-foreground">
          We&apos;re not able to display this e-card right now.
        </p>
        <Button asChild className="mt-4">
          <Link href="/create">Create your own card</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display mb-2 text-3xl font-bold">
          You&apos;ve received a Cardaroo e-card!
        </h1>
      </div>

      {imageSrc && (
        <div className="mb-8 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt="Personalized greetings card"
            className="max-h-[500px] rounded-xl object-contain shadow-lg"
          />
        </div>
      )}

      <div className="mb-8 rounded-xl border border-primary/20 bg-primary/5 p-6">
        <div className="mb-4 space-y-2 text-sm">
          <div className="flex gap-2">
            <span className="font-medium text-muted-foreground">From:</span>
            <span>{ecard.from}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-medium text-muted-foreground">To:</span>
            <span>{ecard.to}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-medium text-muted-foreground">Sent:</span>
            <span>{sentAtLabel || 'Sent with love from Cardaroo'}</span>
          </div>
        </div>
        <h2 className="font-display mb-2 text-lg font-semibold">
          Their message for you
        </h2>
        <p className="whitespace-pre-line text-foreground">{ecard.message}</p>
      </div>

      <div className="rounded-xl bg-muted p-8 text-center">
        <h2 className="font-display mb-2 text-xl font-bold">
          Feeling inspired?
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Create your own AI-generated greeting card from a photo.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild variant="outline">
            <a href="https://cardaroo.shop">Explore cardaroo.shop</a>
          </Button>
          <Button asChild>
            <Link href="/create">Create your own card</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export { EcardViewerPage as default };
