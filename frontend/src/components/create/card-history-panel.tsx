'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { CardHistoryEntry, GeneratedCard } from '@/types';
import { apiUrl } from '@/lib/api';

interface CardHistoryPanelProps {
  history: CardHistoryEntry[];
  selectedCard: GeneratedCard | null;
  onSelect: (card: GeneratedCard) => void;
  onClear: () => void;
}

function CardHistoryPanel({
  history,
  selectedCard,
  onSelect,
  onClear,
}: CardHistoryPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (history.length === 0) return null;

  const visibleHistory = isExpanded ? history : history.slice(0, 6);

  return (
    <div className="mt-8 rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-display text-lg font-semibold">Card history</h4>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {visibleHistory.map((entry) => {
          const isSelected = selectedCard?.id === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() =>
                onSelect({
                  id: entry.id,
                  imageUrl: entry.imageUrl,
                  base64: '',
                })
              }
              className={`group relative overflow-hidden rounded-md border-2 transition-all ${
                isSelected
                  ? 'border-primary shadow-md'
                  : 'border-transparent hover:border-primary/30'
              }`}
              title={`${entry.occasion} - ${entry.artStyle}`}
            >
              <div className="aspect-[4/5] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={apiUrl(`/images/${entry.id}?stage=generated`)}
                  alt={`Card: ${entry.occasion}`}
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
              </div>
              {isSelected && (
                <div className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  <svg
                    className="h-3 w-3"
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
      </div>
      {history.length > 6 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'Show less' : `Show ${history.length - 6} more`}
        </Button>
      )}
    </div>
  );
}

export { CardHistoryPanel };
