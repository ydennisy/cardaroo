'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useCreateFlow } from '@/hooks/use-create-flow';
import { useCardHistory } from '@/hooks/use-card-history';
import { CardGallery } from './card-gallery';
import { CardHistoryPanel } from './card-history-panel';
import { apiUrl } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import type { GeneratedCard, CardHistoryEntry } from '@/types';

const PARALLEL_COUNT = 3;
const PROHIBITED_CONTENT_MESSAGE =
  "We couldn't use that photo because it looks like it features a famous person. Please upload a different image that you have permission to use.";
const DEFAULT_ERROR_MESSAGE =
  'We could not generate your card right now. Please try again.';

function GenerateStep() {
  const { state, dispatch } = useCreateFlow();
  const { history, addCards, clearHistory } = useCardHistory();
  const hasGeneratedRef = useRef(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [progressValue, setProgressValue] = useState(0);

  const generateCards = useCallback(async () => {
    if (!state.uploadedFile) return;

    dispatch({ type: 'START_GENERATE' });
    setProgressValue(0);

    const promises = Array.from({ length: PARALLEL_COUNT }, async () => {
      const formData = new FormData();
      formData.append('image', state.uploadedFile!);
      formData.append('description', state.cardData.description);
      formData.append('occasion', state.cardData.occasion);
      formData.append('artStyle', state.cardData.artStyle);

      const response = await fetch(apiUrl('/cards'), {
        method: 'POST',
        body: formData,
      });

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        let message = DEFAULT_ERROR_MESSAGE;
        let code: string | null = null;

        if (data && typeof data === 'object') {
          const payload = data as Record<string, unknown>;
          if (payload.error && typeof payload.error === 'object') {
            const errorPayload = payload.error as Record<string, unknown>;
            if (typeof errorPayload.code === 'string') {
              code = errorPayload.code;
            }
            if (code === 'PROHIBITED_CONTENT') {
              message = PROHIBITED_CONTENT_MESSAGE;
            } else if (
              typeof errorPayload.message === 'string' &&
              errorPayload.message.trim()
            ) {
              message = errorPayload.message;
            }
          } else if (typeof payload.error === 'string') {
            message = payload.error;
          }
        }

        throw new Error(message);
      }

      const resultPayload = data as {
        result?: { image?: string; id?: string; url?: string };
      };
      const result = resultPayload?.result;
      if (!result?.image || !result?.id) {
        throw new Error(DEFAULT_ERROR_MESSAGE);
      }

      return {
        id: result.id,
        imageUrl: apiUrl(`/images/${result.id}?stage=upscaled`),
        base64: result.image,
      } satisfies GeneratedCard;
    });

    try {
      const results = await Promise.allSettled(promises);
      const succeeded = results
        .filter(
          (r): r is PromiseFulfilledResult<GeneratedCard> =>
            r.status === 'fulfilled'
        )
        .map((r) => r.value);

      if (succeeded.length === 0) {
        const firstError = results.find(
          (r): r is PromiseRejectedResult => r.status === 'rejected'
        );
        dispatch({
          type: 'GENERATE_ERROR',
          error:
            firstError?.reason instanceof Error
              ? firstError.reason.message
              : DEFAULT_ERROR_MESSAGE,
        });
        return;
      }

      dispatch({ type: 'SET_GENERATED', cards: succeeded });

      for (const card of succeeded) {
        trackEvent('card_generated', { card_id: card.id });
      }

      const historyEntries: CardHistoryEntry[] = succeeded.map((card) => ({
        id: card.id,
        imageUrl: card.imageUrl,
        description: state.cardData.description,
        occasion: state.cardData.occasion,
        artStyle: state.cardData.artStyle,
        createdAt: new Date().toISOString(),
      }));
      addCards(historyEntries);
    } catch (err) {
      dispatch({
        type: 'GENERATE_ERROR',
        error: err instanceof Error ? err.message : DEFAULT_ERROR_MESSAGE,
      });
    }
  }, [state.uploadedFile, state.cardData, dispatch, addCards]);

  useEffect(() => {
    if (!hasGeneratedRef.current) {
      hasGeneratedRef.current = true;
      generateCards();
    }
  }, [generateCards]);

  useEffect(() => {
    if (state.isGenerating) {
      progressRef.current = setInterval(() => {
        setProgressValue((prev) => Math.min(prev + 3, 90));
      }, 500);
    } else {
      if (progressRef.current) clearInterval(progressRef.current);
      setProgressValue(100);
    }
    return () => {
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [state.isGenerating]);

  const handleRegenerate = () => {
    hasGeneratedRef.current = true;
    generateCards();
  };

  const handleSelectCard = (card: GeneratedCard) => {
    dispatch({ type: 'SELECT_CARD', card });
  };

  if (state.isGenerating) {
    return (
      <div className="py-12 text-center">
        <svg
          className="mx-auto mb-4 h-16 w-16 animate-spin text-primary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
          />
        </svg>
        <h3 className="font-display mb-2 text-2xl font-bold">
          Creating your greeting cards...
        </h3>
        <p className="mb-4 text-muted-foreground">
          Generating {PARALLEL_COUNT} unique cards. This may take up to 30
          seconds.
        </p>
        <div className="mx-auto max-w-md">
          <Progress value={progressValue} />
        </div>
      </div>
    );
  }

  if (state.generateError) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <svg
          className="mx-auto mb-4 h-16 w-16 text-amber-500"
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
        <h3 className="font-display mb-4 text-2xl font-bold">
          {state.generateError.includes('famous person')
            ? "We couldn't use that photo"
            : "We couldn't generate your card"}
        </h3>
        <p className="mb-6 text-muted-foreground">{state.generateError}</p>
        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          {!state.generateError.includes('famous person') && (
            <Button variant="outline" onClick={handleRegenerate}>
              Try again
            </Button>
          )}
          <Button
            onClick={() => dispatch({ type: 'SET_STEP', step: 'upload' })}
          >
            Choose a different image
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="font-display mb-2 text-2xl font-bold">
        Your cards are ready!
      </h3>
      <p className="mb-6 text-muted-foreground">
        Pick your favourite, or regenerate for more options.
      </p>

      <CardGallery
        cards={state.generatedCards}
        selectedCard={state.selectedCard}
        isGenerating={false}
        onSelect={handleSelectCard}
      />

      <CardHistoryPanel
        history={history}
        selectedCard={state.selectedCard}
        onSelect={handleSelectCard}
        onClear={clearHistory}
      />

      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => dispatch({ type: 'SET_STEP', step: 'customize' })}
          >
            Edit settings
          </Button>
          <Button variant="outline" onClick={handleRegenerate}>
            Regenerate
          </Button>
        </div>
        <Button
          size="lg"
          disabled={!state.selectedCard}
          onClick={() => dispatch({ type: 'SET_STEP', step: 'fulfill' })}
        >
          Choose delivery
        </Button>
      </div>
    </div>
  );
}

export { GenerateStep };
