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
import type { CardData, GeneratedCard, CardHistoryEntry } from '@/types';

const PARALLEL_COUNT = 3;
const PROHIBITED_CONTENT_MESSAGE =
  "We couldn't use that photo because it looks like it features a famous person. Please upload a different image that you have permission to use.";
const DEFAULT_ERROR_MESSAGE =
  'We could not generate your card right now. Please try again.';

function getGenerateErrorMessage(data: unknown): string {
  if (!data || typeof data !== 'object') return DEFAULT_ERROR_MESSAGE;
  const payload = data as Record<string, unknown>;
  if (payload.error && typeof payload.error === 'object') {
    const errorPayload = payload.error as Record<string, unknown>;
    if (errorPayload.code === 'PROHIBITED_CONTENT') {
      return PROHIBITED_CONTENT_MESSAGE;
    }
    if (
      typeof errorPayload.message === 'string' &&
      errorPayload.message.trim() !== ''
    ) {
      return errorPayload.message;
    }
  }
  if (typeof payload.error === 'string' && payload.error.trim() !== '') {
    return payload.error;
  }
  return DEFAULT_ERROR_MESSAGE;
}

function toGeneratedCard(data: unknown): GeneratedCard | null {
  if (!data || typeof data !== 'object') return null;
  const payload = data as Record<string, unknown>;
  if (!payload.result || typeof payload.result !== 'object') return null;
  const result = payload.result as Record<string, unknown>;
  if (typeof result.id !== 'string' || typeof result.image !== 'string') {
    return null;
  }
  return {
    id: result.id,
    imageUrl: apiUrl(`/images/${result.id}?stage=generated`),
    base64: result.image,
  };
}

function toHistoryEntry(
  card: GeneratedCard,
  cardData: CardData
): CardHistoryEntry {
  return {
    id: card.id,
    imageUrl: card.imageUrl,
    description: cardData.description,
    occasion: cardData.occasion,
    artStyle: cardData.artStyle,
    createdAt: new Date().toISOString(),
  };
}

function GenerateStep() {
  const { state, dispatch } = useCreateFlow();
  const { history, addCards, clearHistory } = useCardHistory();
  const hasGeneratedRef = useRef(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const generationIdRef = useRef(0);
  const activeControllersRef = useRef<AbortController[]>([]);
  const [progressValue, setProgressValue] = useState(0);

  const cancelInFlightRequests = useCallback(() => {
    for (const controller of activeControllersRef.current) {
      controller.abort();
    }
    activeControllersRef.current = [];
  }, []);

  const requestSingleCard = useCallback(
    async (uploadedFile: File, cardData: CardData, signal: AbortSignal) => {
      const formData = new FormData();
      formData.append('image', uploadedFile);
      formData.append('description', cardData.description);
      formData.append('occasion', cardData.occasion);
      formData.append('artStyle', cardData.artStyle);

      const response = await fetch(apiUrl('/cards'), {
        method: 'POST',
        body: formData,
        signal,
      });

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        throw new Error(getGenerateErrorMessage(data));
      }

      const generatedCard = toGeneratedCard(data);
      if (!generatedCard) {
        throw new Error(DEFAULT_ERROR_MESSAGE);
      }

      return generatedCard;
    },
    []
  );

  const generateCards = useCallback(async () => {
    if (!state.uploadedFile) {
      dispatch({ type: 'SET_STEP', step: 'upload' });
      return;
    }
    const uploadedFile = state.uploadedFile;

    cancelInFlightRequests();
    const generationId = generationIdRef.current + 1;
    generationIdRef.current = generationId;

    dispatch({ type: 'START_GENERATE' });
    setProgressValue(0);
    const controllers: AbortController[] = [];
    activeControllersRef.current = controllers;

    const requests = Array.from({ length: PARALLEL_COUNT }, async () => {
      const controller = new AbortController();
      controllers.push(controller);
      const generatedCard = await requestSingleCard(
        uploadedFile,
        state.cardData,
        controller.signal
      );

      // We stream each completed card into state/history immediately so the UI
      // progressively fills in rather than waiting for all requests to finish.
      if (generationId === generationIdRef.current) {
        dispatch({ type: 'ADD_GENERATED_CARD', card: generatedCard });
        addCards([toHistoryEntry(generatedCard, state.cardData)]);
        trackEvent('card_generated', { card_id: generatedCard.id });
      }

      return generatedCard;
    });

    try {
      const results = await Promise.allSettled(requests);
      if (generationId !== generationIdRef.current) return;

      activeControllersRef.current = [];
      const succeeded = results
        .filter(
          (r): r is PromiseFulfilledResult<GeneratedCard> =>
            r.status === 'fulfilled'
        )
        .map((r) => r.value);

      if (succeeded.length === 0) {
        const firstError = results.find(
          (r): r is PromiseRejectedResult =>
            r.status === 'rejected' &&
            !(
              r.reason instanceof DOMException && r.reason.name === 'AbortError'
            )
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

      dispatch({ type: 'FINISH_GENERATE' });
    } catch (err) {
      if (generationId !== generationIdRef.current) return;
      activeControllersRef.current = [];
      dispatch({
        type: 'GENERATE_ERROR',
        error: err instanceof Error ? err.message : DEFAULT_ERROR_MESSAGE,
      });
    }
  }, [
    state.uploadedFile,
    state.cardData,
    dispatch,
    addCards,
    requestSingleCard,
    cancelInFlightRequests,
  ]);

  useEffect(() => {
    if (!hasGeneratedRef.current) {
      hasGeneratedRef.current = true;
      generateCards();
    }
  }, [generateCards]);

  useEffect(() => {
    return () => {
      cancelInFlightRequests();
    };
  }, [cancelInFlightRequests]);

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
        {state.isGenerating
          ? 'Creating your greeting cards...'
          : 'Your cards are ready!'}
      </h3>
      <p className="mb-4 text-muted-foreground">
        {state.isGenerating
          ? `Generating ${PARALLEL_COUNT} unique cards. New results appear as they complete.`
          : 'Pick your favourite, or regenerate for more options.'}
      </p>

      {state.isGenerating && (
        <div className="mb-6 max-w-md">
          <Progress value={progressValue} />
        </div>
      )}

      <CardGallery
        cards={state.generatedCards}
        selectedCard={state.selectedCard}
        isGenerating={state.isGenerating}
        expectedCount={PARALLEL_COUNT}
        onSelect={handleSelectCard}
      />

      {!state.isGenerating && (
        <CardHistoryPanel
          history={history}
          selectedCard={state.selectedCard}
          onSelect={handleSelectCard}
          onClear={clearHistory}
        />
      )}

      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => dispatch({ type: 'SET_STEP', step: 'customize' })}
          >
            Edit settings
          </Button>
          <Button
            variant="outline"
            onClick={handleRegenerate}
            disabled={state.isGenerating}
          >
            Regenerate
          </Button>
        </div>
        <Button
          size="lg"
          disabled={!state.selectedCard || state.isGenerating}
          onClick={() => dispatch({ type: 'SET_STEP', step: 'fulfill' })}
        >
          Choose delivery
        </Button>
      </div>
    </div>
  );
}

export { GenerateStep };
