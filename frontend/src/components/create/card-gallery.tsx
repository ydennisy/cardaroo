'use client';

import { Skeleton } from '@/components/ui/skeleton';
import type { GeneratedCard } from '@/types';

interface CardGalleryProps {
  cards: GeneratedCard[];
  selectedCard: GeneratedCard | null;
  isGenerating: boolean;
  expectedCount?: number;
  onSelect: (card: GeneratedCard) => void;
}

function CardGallery({
  cards,
  selectedCard,
  isGenerating,
  expectedCount = 3,
  onSelect,
}: CardGalleryProps) {
  const pendingSlots = isGenerating
    ? Math.max(expectedCount - cards.length, 0)
    : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card) => {
        const isSelected = selectedCard?.id === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelect(card)}
            className={`group relative overflow-hidden rounded-lg border-4 transition-all ${
              isSelected
                ? 'border-primary shadow-lg'
                : 'border-transparent hover:border-primary/30'
            }`}
          >
            <div className="aspect-[4/5] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${card.base64}`}
                alt="Generated card"
                className="h-full w-full object-contain"
              />
            </div>
            {isSelected && (
              <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
              </div>
            )}
          </button>
        );
      })}

      {Array.from({ length: pendingSlots }).map((_, i) => (
        <div key={`pending-${i}`} className="space-y-2">
          {/* Placeholder cards stay visible while requests resolve one-by-one. */}
          <Skeleton className="aspect-[4/5] w-full rounded-lg" />
          <Skeleton className="mx-auto h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export { CardGallery };
