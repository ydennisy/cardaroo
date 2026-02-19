'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Loader2,
} from 'lucide-react';
import { apiUrl } from '@/lib/api';
import {
  toBasicAuthHeader,
  clearStoredAdminCredentials,
} from '@/lib/admin-auth';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import type {
  AdminCard,
  AdminCardStage,
  AdminCardImageMeta,
  AdminCardsResponse,
  LoadedAdminCardStage,
} from '@/types/admin';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const STAGE_LABELS: Record<string, string> = {
  original: 'Original',
  generated: 'Generated',
  upscaled: 'Upscaled',
  print: 'Print-ready',
};

const STAGE_ORDER = ['original', 'generated', 'upscaled', 'print'];

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatDate(value: number) {
  return dateFormatter.format(new Date(value));
}

function formatDimensions(meta: AdminCardImageMeta) {
  if (meta.width && meta.height) {
    return `${meta.width} × ${meta.height}`;
  }
  return '—';
}

function formatAspectRatio(meta: AdminCardImageMeta) {
  const decimal =
    meta.aspectRatio !== null ? meta.aspectRatio.toFixed(3) : null;
  if (meta.aspectRatioLabel && decimal) {
    return `${meta.aspectRatioLabel} (${decimal})`;
  }
  if (meta.aspectRatioLabel) {
    return meta.aspectRatioLabel;
  }
  if (decimal) {
    return decimal;
  }
  return '—';
}

function formatPixels(meta: AdminCardImageMeta) {
  if (!meta.pixels) return '—';
  return `${meta.pixels.toLocaleString()} px`;
}

function formatFileSize(meta: AdminCardImageMeta) {
  const megabytes = meta.megabytes.toFixed(2);
  const bytes = meta.sizeBytes.toLocaleString();
  return `${megabytes} MB (${bytes} bytes)`;
}

function stageLabel(stage: string): string {
  return STAGE_LABELS[stage] ?? stage.charAt(0).toUpperCase() + stage.slice(1);
}

function isReadyStage(stage: AdminCardStage): stage is LoadedAdminCardStage {
  return stage.status === 'ready';
}

function imageSrc(stage: LoadedAdminCardStage): string {
  const format = stage.meta.format ?? 'png';
  return `data:image/${format};base64,${stage.image}`;
}

function orderStages(stages: AdminCardStage[]): AdminCardStage[] {
  return STAGE_ORDER.map((name) => stages.find((s) => s.stage === name)).filter(
    (s): s is AdminCardStage => Boolean(s)
  );
}

function AdminCardsPage() {
  const router = useRouter();
  const { credentials, isVerifying, isAuthenticated, logout, getAuthHeader } =
    useAdminAuth();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalCards, setTotalCards] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardCacheRef = useRef<Record<number, AdminCard>>({});

  const currentCard = cardCacheRef.current[currentIndex] ?? null;
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < totalCards - 1;

  const positionLabel =
    totalCards === 0
      ? '0 / 0'
      : `${Math.min(currentIndex + 1, totalCards)} / ${totalCards}`;

  const fetchCard = useCallback(
    async (index: number): Promise<AdminCard | null> => {
      const authHeader = getAuthHeader();
      if (!authHeader) return null;

      setIsLoading(true);
      setError(null);

      try {
        const safeIndex = Math.max(0, index);
        const params = new URLSearchParams({
          offset: safeIndex.toString(),
          limit: '1',
        });

        const response = await fetch(
          apiUrl(`/admin/cards?${params.toString()}`),
          {
            headers: { Authorization: authHeader },
          }
        );

        if (response.status === 401) {
          setError('Invalid credentials. Please try again.');
          clearStoredAdminCredentials();
          logout();
          return null;
        }

        if (!response.ok) {
          throw new Error('failed to load admin cards');
        }

        const data = (await response.json()) as AdminCardsResponse;
        setTotalCards(data.totalCount ?? 0);

        const card = data.cards?.[0] ?? null;
        if (card && safeIndex < (data.totalCount ?? 0)) {
          cardCacheRef.current = { [safeIndex]: card };
        }

        return card;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'failed to load admin cards'
        );
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [getAuthHeader, logout]
  );

  useEffect(() => {
    if (isVerifying) return;
    if (!isAuthenticated) {
      router.push('/admin');
      return;
    }
    fetchCard(0);
  }, [isVerifying, isAuthenticated, router, fetchCard]);

  const handlePrevious = async () => {
    if (!hasPrevious) return;
    const target = currentIndex - 1;
    const card = await fetchCard(target);
    if (card) setCurrentIndex(target);
  };

  const handleNext = async () => {
    if (!hasNext) return;
    const target = currentIndex + 1;
    const card = await fetchCard(target);
    if (card) setCurrentIndex(target);
  };

  const handleRefresh = async () => {
    await fetchCard(currentIndex);
  };

  const handleLogout = () => {
    logout();
    router.push('/admin');
  };

  if (isVerifying) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-600">
        <Loader2 className="size-5 animate-spin" />
        <span>Loading admin data…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Navigation bar */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <CardTitle>Cards overview</CardTitle>
              <CardDescription>
                Browse generated images, prompts, and metadata.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isLoading}
              >
                <RefreshCw />
                Refresh
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut />
                Sign out
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-gray-600">Total cards</p>
              <p className="text-2xl font-semibold text-gray-900">
                {totalCards}
              </p>
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
              {totalCards > 0 && (
                <p className="text-sm text-gray-500 md:mr-2 md:text-right">
                  Viewing {positionLabel}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={!hasPrevious || isLoading}
                >
                  <ChevronLeft />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  onClick={handleNext}
                  disabled={!hasNext || isLoading}
                >
                  Next
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-600">
          <Loader2 className="size-5 animate-spin" />
          <span>Loading admin data…</span>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && totalCards === 0 && (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
          <p>No cards found yet. Generate a card to see it listed here.</p>
        </div>
      )}

      {/* No card loaded */}
      {!isLoading && totalCards > 0 && !currentCard && (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
          <p>Unable to load this card. Try refreshing.</p>
        </div>
      )}

      {/* Card details */}
      {!isLoading && currentCard && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Card details</CardTitle>
              <CardDescription>
                Created {formatDate(currentCard.createdAt)}
                {currentCard.updatedAt !== currentCard.createdAt && (
                  <> · Updated {formatDate(currentCard.updatedAt)}</>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Card ID
                  </p>
                  <p className="break-all font-mono text-sm text-gray-900">
                    {currentCard.id}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Occasion
                  </p>
                  <p className="text-sm text-gray-900">
                    {currentCard.occasion || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Art style
                  </p>
                  <p className="text-sm text-gray-900">
                    {currentCard.artStyle || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Description
                  </p>
                  <p className="whitespace-pre-line text-sm text-gray-900">
                    {currentCard.description || '—'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Prompt */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Prompt</CardTitle>
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Generated
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-4 font-mono text-sm text-gray-900">
                {currentCard.prompt}
              </pre>
            </CardContent>
          </Card>

          {/* Stages */}
          <div className="grid gap-6 lg:grid-cols-3">
            {orderStages(currentCard.stages).map((stage) => (
              <Card key={stage.stage}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {stageLabel(stage.stage)} image
                    </CardTitle>
                    {isReadyStage(stage) ? (
                      <span className="text-xs uppercase text-gray-500">
                        {stage.meta.format
                          ? stage.meta.format.toUpperCase()
                          : '—'}
                      </span>
                    ) : (
                      <span className="text-xs font-medium uppercase text-amber-600">
                        Missing
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {isReadyStage(stage) ? (
                    <div className="space-y-4">
                      <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-2">
                        <img
                          src={imageSrc(stage)}
                          alt={`${stageLabel(stage.stage)} stage`}
                          className="mx-auto h-64 w-full max-w-full object-contain"
                        />
                      </div>
                      <dl className="space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-gray-500">Dimensions</dt>
                          <dd className="font-medium text-gray-900">
                            {formatDimensions(stage.meta)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-gray-500">Aspect ratio</dt>
                          <dd className="font-medium text-gray-900">
                            {formatAspectRatio(stage.meta)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-gray-500">Pixels</dt>
                          <dd className="font-medium text-gray-900">
                            {formatPixels(stage.meta)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-gray-500">File size</dt>
                          <dd className="font-medium text-gray-900">
                            {formatFileSize(stage.meta)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                      <p className="font-medium">
                        Unable to load the {stageLabel(stage.stage)} image.
                      </p>
                      <p className="text-amber-700">{stage.error}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default AdminCardsPage;
