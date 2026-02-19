'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, LogOut, Loader2 } from 'lucide-react';
import { apiUrl } from '@/lib/api';
import {
  toBasicAuthHeader,
  clearStoredAdminCredentials,
} from '@/lib/admin-auth';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

const IMAGE_OPTIONS = [
  {
    label: 'Sample 1',
    value:
      'https://www.tu-ilmenau.de/unionline/fileadmin/_processed_/0/0/csm_Person_Yury_Prof_Foto_AnLI_Footgrafie__2_.JPG_5845266f99.jpg',
  },
  {
    label: 'Sample 2',
    value:
      'https://media.cnn.com/api/v1/images/stellar/prod/gettyimages-1419411609-20240305012817824.jpg',
  },
  {
    label: 'Sample 3',
    value:
      'https://ai.google.dev/static/gemini-api/docs/images/imagen/imagen3_long-prompt.png',
  },
];

function AdminPromptsPage() {
  const router = useRouter();
  const { credentials, isVerifying, isAuthenticated, logout } = useAdminAuth();

  const [prompt, setPrompt] = useState('');
  const [description, setDescription] = useState('');
  const [occasion, setOccasion] = useState('');
  const [artStyle, setArtStyle] = useState('');

  const [selectedSample, setSelectedSample] = useState<string | undefined>(
    undefined
  );
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCard, setGeneratedCard] = useState<string | null>(null);
  const [lastCreatedCardId, setLastCreatedCardId] = useState<string | null>(
    null
  );
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [timer, setTimer] = useState(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (isVerifying) return;
    if (!isAuthenticated) {
      router.push('/admin');
    }
  }, [isVerifying, isAuthenticated, router]);

  const startTimer = () => {
    startTimeRef.current = Date.now();
    setTimer(0);
    timerIntervalRef.current = setInterval(() => {
      if (startTimeRef.current) {
        setTimer(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
    }, 1000);
  };

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (startTimeRef.current) {
      setTimer(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }
  };

  const resetGenerationState = () => {
    setGeneratedCard(null);
    setLastCreatedCardId(null);
    setGenerationError(null);
    setTimer(0);
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    startTimeRef.current = null;
  };

  const handleFileUpload = (file: File) => {
    setUploadedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
    resetGenerationState();
  };

  const handleSampleChange = async (url: string) => {
    setSelectedSample(url);
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const file = new File([blob], 'sample.jpg', { type: blob.type });
      handleFileUpload(file);
    } catch (error) {
      console.error('failed to load sample image', error);
      setUploadedFile(null);
      setUploadedImage(null);
      setGenerationError(
        'Unable to load the selected sample image. Try another option or upload manually.'
      );
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedSample(undefined);
    handleFileUpload(file);
    event.target.value = '';
  };

  const generateCard = async () => {
    if (!credentials) {
      setAuthError('Sign in to generate cards with custom prompts.');
      return;
    }

    if (!uploadedFile) {
      setGenerationError(
        'Upload an image or select a sample before generating.'
      );
      return;
    }

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setGenerationError('Enter the exact prompt you want to test.');
      return;
    }

    setIsGenerating(true);
    setAuthError(null);
    setGenerationError(null);
    setGeneratedCard(null);
    setLastCreatedCardId(null);

    startTimer();

    const formData = new FormData();
    formData.append('image', uploadedFile);
    formData.append('description', description);
    formData.append('occasion', occasion);
    formData.append('artStyle', artStyle);
    formData.append('prompt', trimmedPrompt);

    try {
      const response = await fetch(apiUrl('/admin/cards'), {
        method: 'POST',
        body: formData,
        headers: {
          Authorization: toBasicAuthHeader(credentials),
        },
      });

      if (response.status === 401) {
        setAuthError('Session expired. Please sign in again.');
        clearStoredAdminCredentials();
        logout();
        return;
      }

      if (!response.ok) {
        setGenerationError('Failed to generate card with the provided prompt.');
        return;
      }

      const data = (await response.json()) as {
        result?: { id: string; image: string; url: string };
      };
      if (!data?.result) {
        setGenerationError('Unexpected response from the server.');
        return;
      }

      setGeneratedCard(data.result.image ?? null);
      setLastCreatedCardId(data.result.id);
    } catch (error) {
      console.error('failed to generate card', error);
      setGenerationError(
        'An unexpected error occurred while generating the card.'
      );
    } finally {
      setIsGenerating(false);
      stopTimer();
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/admin');
  };

  if (isVerifying) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-600">
        <Loader2 className="size-5 animate-spin" />
        <span>Loading…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="space-y-6">
      <Card className="max-w-5xl">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <CardTitle>Prompt lab</CardTitle>
              <CardDescription>
                Upload a reference image, craft a full prompt, and review the
                generated result.
              </CardDescription>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut />
              Sign out
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {/* Alerts */}
            <div className="space-y-3">
              {authError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {authError}
                </div>
              )}
              {generationError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {generationError}
                </div>
              )}
            </div>

            {/* Prompt inputs */}
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-gray-900">Prompt</h2>
                <p className="text-sm text-gray-500">
                  Provide the exact prompt text that should be sent to the
                  model.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="prompt-text">Prompt text</Label>
                <Textarea
                  id="prompt-text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={8}
                  placeholder="Write the complete prompt you want to test"
                  className="w-full"
                />
              </div>
            </section>

            {/* Card metadata */}
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-gray-900">
                  Card metadata
                </h2>
                <p className="text-sm text-gray-500">
                  These details help label the generated card and match the
                  existing schema.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short summary of the card"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="occasion">Occasion</Label>
                  <Input
                    id="occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    placeholder="e.g. birthday"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="art-style">Art style</Label>
                  <Input
                    id="art-style"
                    value={artStyle}
                    onChange={(e) => setArtStyle(e.target.value)}
                    placeholder="e.g. cartoon"
                  />
                </div>
              </div>
            </section>

            {/* Image selection */}
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-gray-900">
                  Reference image
                </h2>
                <p className="text-sm text-gray-500">
                  Pick a sample image or upload your own reference photo for the
                  prompt.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Select sample image</Label>
                  <Select
                    value={selectedSample}
                    onValueChange={handleSampleChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose image" />
                    </SelectTrigger>
                    <SelectContent>
                      {IMAGE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="custom-image">Upload custom image</Label>
                  <Input
                    id="custom-image"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3 text-center">
                  <h3 className="text-sm font-medium text-gray-700">
                    Original
                  </h3>
                  <div className="mx-auto flex aspect-square w-full max-w-sm items-center justify-center rounded-lg border border-gray-200 bg-gray-100">
                    {uploadedImage ? (
                      <img
                        src={uploadedImage}
                        alt="Uploaded"
                        className="max-h-full max-w-full rounded shadow"
                      />
                    ) : (
                      <p className="text-xs text-gray-500">
                        Select a sample or upload an image
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-3 text-center">
                  <h3 className="text-sm font-medium text-gray-700">
                    Generated
                  </h3>
                  <div className="mx-auto flex aspect-square w-full max-w-sm items-center justify-center rounded-lg border border-gray-200 bg-gray-100">
                    {generatedCard ? (
                      <img
                        src={`data:image/png;base64,${generatedCard}`}
                        alt="Generated card"
                        className="max-h-full max-w-full rounded shadow"
                      />
                    ) : (
                      <p className="text-xs text-gray-500">
                        Run a generation to preview the result
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Actions */}
            <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1 text-sm text-gray-600">
                {(timer > 0 || isGenerating) && (
                  <p>Generation time: {timer}s</p>
                )}
                {lastCreatedCardId && (
                  <p className="font-mono text-gray-700">
                    Created card ID: {lastCreatedCardId}
                  </p>
                )}
              </div>
              <Button onClick={generateCard} disabled={isGenerating}>
                {isGenerating ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Sparkles />
                )}
                Generate
              </Button>
            </section>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminPromptsPage;
