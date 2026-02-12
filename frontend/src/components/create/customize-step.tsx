'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateFlow } from '@/hooks/use-create-flow';

const occasions = [
  { label: 'Birthday', value: 'birthday' },
  { label: 'Anniversary', value: 'anniversary' },
  { label: 'Thank You', value: 'thank_you' },
  { label: 'Congratulations', value: 'congratulations' },
  { label: 'Get Well Soon', value: 'get_well' },
];

const artStyles = [
  { label: 'Cartoon', value: 'cartoon' },
  { label: 'Realistic', value: 'realistic' },
  { label: 'Watercolor', value: 'watercolor' },
  { label: 'Vintage', value: 'vintage' },
  { label: 'Modern', value: 'modern' },
];

function CustomizeStep() {
  const { state, dispatch } = useCreateFlow();
  const [isOccasionCustom, setIsOccasionCustom] = useState(false);
  const [isArtStyleCustom, setIsArtStyleCustom] = useState(false);

  const isFormComplete =
    state.cardData.description.trim() &&
    state.cardData.occasion.trim() &&
    state.cardData.artStyle.trim();

  const selectOccasion = (value: string) => {
    setIsOccasionCustom(false);
    dispatch({ type: 'SET_CARD_DATA', data: { occasion: value } });
  };

  const selectArtStyle = (value: string) => {
    setIsArtStyleCustom(false);
    dispatch({ type: 'SET_CARD_DATA', data: { artStyle: value } });
  };

  return (
    <div>
      <h3 className="font-display mb-6 text-2xl font-bold">
        Customize your card
      </h3>

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Label htmlFor="description" className="text-base font-medium">
              Personalization details
            </Label>
            <p className="mb-2 text-sm text-muted-foreground">
              Tell us about your vision to make this card uniquely theirs
            </p>
            <Textarea
              id="description"
              value={state.cardData.description}
              onChange={(e) =>
                dispatch({
                  type: 'SET_CARD_DATA',
                  data: { description: e.target.value },
                })
              }
              placeholder="e.g., They love tennis and playing guitar, or maybe they're obsessed with cats and coffee..."
              rows={6}
              maxLength={500}
              className="w-full"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {state.cardData.description.length}/500 characters
            </p>
          </div>

          <div>
            <Label className="text-base font-medium">Your image</Label>
            <p className="mb-2 text-sm text-muted-foreground">
              This image will be used for the card
            </p>
            {state.uploadedPreview ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={state.uploadedPreview}
                alt="Your uploaded image"
                className="w-full rounded-lg border border-border shadow-sm"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">
                  No image uploaded
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* occasion */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-medium">Occasion</Label>
              <p className="text-sm text-muted-foreground">
                Choose the occasion for your card
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {occasions.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => selectOccasion(o.value)}
                  className={`relative aspect-square overflow-hidden rounded-lg border-4 transition-all ${
                    state.cardData.occasion === o.value && !isOccasionCustom
                      ? 'border-primary'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <Image
                    src={`/occasion-banners/occasion-${o.value}.webp`}
                    alt={`${o.label} occasion`}
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                  <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 to-transparent p-2">
                    <span className="text-center text-xs font-medium text-white">
                      {o.label}
                    </span>
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsOccasionCustom(true);
                  dispatch({ type: 'SET_CARD_DATA', data: { occasion: '' } });
                }}
                className={`flex aspect-square items-center justify-center rounded-lg border-4 text-xs font-medium transition-all ${
                  isOccasionCustom
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/50'
                }`}
              >
                Custom
              </button>
            </div>
            {isOccasionCustom && (
              <Input
                value={state.cardData.occasion}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_CARD_DATA',
                    data: { occasion: e.target.value },
                  })
                }
                placeholder="Enter custom occasion"
              />
            )}
          </div>

          {/* art style */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-medium">Art style</Label>
              <p className="text-sm text-muted-foreground">
                Select the visual style for your card
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {artStyles.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => selectArtStyle(s.value)}
                  className={`relative aspect-square overflow-hidden rounded-lg border-4 transition-all ${
                    state.cardData.artStyle === s.value && !isArtStyleCustom
                      ? 'border-accent'
                      : 'border-border hover:border-accent/50'
                  }`}
                >
                  <Image
                    src={`/style-examples/style-${s.value}.webp`}
                    alt={`${s.label} style`}
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                  <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 to-transparent p-2">
                    <span className="text-center text-xs font-medium text-white">
                      {s.label}
                    </span>
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsArtStyleCustom(true);
                  dispatch({ type: 'SET_CARD_DATA', data: { artStyle: '' } });
                }}
                className={`flex aspect-square items-center justify-center rounded-lg border-4 text-xs font-medium transition-all ${
                  isArtStyleCustom
                    ? 'border-accent bg-accent/10 text-accent-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-accent/50'
                }`}
              >
                Custom
              </button>
            </div>
            {isArtStyleCustom && (
              <Input
                value={state.cardData.artStyle}
                onChange={(e) =>
                  dispatch({
                    type: 'SET_CARD_DATA',
                    data: { artStyle: e.target.value },
                  })
                }
                placeholder="Describe your preferred style"
              />
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-between">
        <Button
          variant="outline"
          onClick={() => dispatch({ type: 'SET_STEP', step: 'upload' })}
        >
          Back
        </Button>
        <Button
          size="lg"
          disabled={!isFormComplete}
          onClick={() => dispatch({ type: 'SET_STEP', step: 'generate' })}
        >
          Generate card
        </Button>
      </div>
    </div>
  );
}

export { CustomizeStep };
