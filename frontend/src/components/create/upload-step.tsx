'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useCreateFlow } from '@/hooks/use-create-flow';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ACCEPTED_EXTENSIONS = '.jpg,.jpeg,.png';

function UploadStep() {
  const { state, dispatch } = useCreateFlow();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return 'Please upload a JPG or PNG image';
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be less than 10MB';
    }
    return null;
  };

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      setIsProcessing(true);
      try {
        const reader = new FileReader();
        const preview = await new Promise<string>((resolve, reject) => {
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = () => reject(new Error('failed to read file'));
          reader.readAsDataURL(file);
        });
        dispatch({ type: 'SET_UPLOAD', file, preview });
      } catch {
        setError('Failed to process image. Please try again.');
      } finally {
        setIsProcessing(false);
      }
    },
    [dispatch]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const clearImage = () => {
    dispatch({ type: 'CLEAR_UPLOAD' });
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleNext = () => {
    if (state.uploadedFile && state.uploadedPreview) {
      dispatch({ type: 'SET_STEP', step: 'customize' });
    }
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            processFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [processFile]);

  return (
    <div>
      <h3 className="font-display mb-6 text-2xl font-bold">
        Upload your image
      </h3>

      <div className="space-y-6">
        <div
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-all ${
            isDragging
              ? 'border-primary bg-primary/5'
              : error
                ? 'border-destructive bg-destructive/5'
                : state.uploadedPreview
                  ? 'border-emerald-400 bg-emerald-50'
                  : 'border-border hover:border-primary/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={handleFileChange}
            className="hidden"
            disabled={isProcessing}
          />

          {isProcessing ? (
            <div className="space-y-4">
              <svg
                className="mx-auto h-12 w-12 animate-spin text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <p className="text-muted-foreground">Processing image...</p>
            </div>
          ) : !state.uploadedPreview ? (
            <div className="space-y-4">
              <svg
                className="mx-auto h-10 w-10 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                />
              </svg>
              <div>
                <p className="mb-1 text-lg font-medium">
                  Drop your image here, or click to browse
                </p>
                <p className="mb-4 text-sm text-muted-foreground">
                  JPG or PNG (max 10MB)
                </p>
              </div>
              <Button onClick={() => fileInputRef.current?.click()}>
                Browse files
              </Button>
              <p className="mt-4 text-xs text-muted-foreground">
                Tip: You can also paste an image from your clipboard
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={state.uploadedPreview}
                  alt="Uploaded image"
                  className="mx-auto max-h-64 max-w-xs rounded-lg object-contain shadow-md"
                />
                <div className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">
                  <svg
                    className="h-3.5 w-3.5"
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
              </div>
              <p className="font-medium text-emerald-600">
                Image uploaded successfully!
              </p>
              {state.uploadedFile && (
                <p className="text-sm text-muted-foreground">
                  {state.uploadedFile.name} (
                  {(state.uploadedFile.size / 1024).toFixed(1)}KB)
                </p>
              )}
              <div className="flex justify-center gap-2">
                <Button variant="outline" size="sm" onClick={clearImage}>
                  Remove
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </Button>
              </div>
            </div>
          )}

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        </div>

        {!state.uploadedPreview && (
          <div className="rounded-lg bg-primary/5 p-4">
            <h4 className="mb-2 font-medium text-foreground">
              Tips for best results:
            </h4>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>Use a clear, high-quality photo of the person</li>
              <li>Face should be clearly visible for best personalization</li>
              <li>Avoid blurry or low-light images</li>
            </ul>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            onClick={handleNext}
            disabled={!state.uploadedPreview || isProcessing}
            size="lg"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}

export { UploadStep };
