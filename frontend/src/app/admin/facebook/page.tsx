'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LogOut } from 'lucide-react';
import { apiUrl } from '@/lib/api';
import {
  toBasicAuthHeader,
  readStoredAdminCredentials,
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

type ScheduleMode = 'now' | 'schedule';

type FacebookCopyResponse = {
  copy: string;
  image: {
    base64: string;
    mimeType: string;
    url: string;
  };
};

const DEFAULT_IMAGE_ID = 'a95e25f0-76fd-4b27-9156-739b03fbc385';
const MAX_SCHEDULE_DAYS = 30;
const MAX_SCHEDULE_MS = MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000;

function formatDateTimeLocal(date: Date) {
  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const scheduleFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function AdminFacebookPage() {
  const router = useRouter();
  const { isVerifying, isAuthenticated, logout } = useAdminAuth();

  const [imageId, setImageId] = useState(DEFAULT_IMAGE_ID);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generatedData, setGeneratedData] =
    useState<FacebookCopyResponse | null>(null);
  const [postMessage, setPostMessage] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postSuccess, setPostSuccess] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('now');
  const [scheduleDateTime, setScheduleDateTime] = useState('');

  useEffect(() => {
    if (isVerifying) return;
    if (!isAuthenticated) {
      router.push('/admin');
    }
  }, [isVerifying, isAuthenticated, router]);

  const previewImageSrc = useMemo(() => {
    if (!generatedData) return '';
    const { base64, mimeType } = generatedData.image;
    return `data:${mimeType};base64,${base64}`;
  }, [generatedData]);

  const scheduleBounds = useMemo(() => {
    const now = new Date();
    const max = new Date(now.getTime() + MAX_SCHEDULE_MS);
    return {
      min: formatDateTimeLocal(now),
      max: formatDateTimeLocal(max),
    };
  }, []);

  const scheduleLabel = useMemo(() => {
    if (scheduleMode === 'schedule' && scheduleDateTime) {
      const date = new Date(scheduleDateTime);
      if (!Number.isNaN(date.getTime())) {
        return `Scheduled for ${scheduleFormatter.format(date)}`;
      }
      return 'Scheduled for later';
    }
    return 'Will publish immediately';
  }, [scheduleMode, scheduleDateTime]);

  const isPostReady = Boolean(generatedData) && postMessage.trim().length > 0;

  const postSuccessDetails = postSuccess
    ? JSON.stringify(postSuccess, null, 2)
    : '';

  const handleScheduleModeChange = (mode: string) => {
    const typed = mode as ScheduleMode;
    setScheduleMode(typed);
    if (typed === 'schedule' && !scheduleDateTime) {
      setScheduleDateTime(scheduleBounds.min);
    }
    if (typed === 'now') {
      setScheduleDateTime('');
    }
  };

  const resetWorkflow = () => {
    setGeneratedData(null);
    setPostMessage('');
    setPostSuccess(null);
    setPostError(null);
    setScheduleMode('now');
    setScheduleDateTime('');
  };

  const generateCopy = async () => {
    const trimmedId = imageId.trim();
    setGenerateError(null);
    setPostError(null);
    setPostSuccess(null);

    if (!trimmedId) {
      setGenerateError('Please provide an image ID to continue.');
      return;
    }

    const creds = readStoredAdminCredentials();
    if (!creds) {
      setGenerateError(
        'No credentials loaded. Log in on any admin page first.'
      );
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(apiUrl('/admin/create-facebook-post-copy'), {
        method: 'POST',
        headers: {
          Authorization: toBasicAuthHeader(creds),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: trimmedId }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || 'Failed to generate Facebook copy');
      }

      const data = (await response.json()) as FacebookCopyResponse;
      setGeneratedData(data);
      setPostMessage(data.copy.trim());
      setScheduleMode('now');
      setScheduleDateTime('');
    } catch (error) {
      setGenerateError(
        error instanceof Error
          ? error.message
          : 'Failed to generate Facebook copy'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const validateSchedule = (): string | null => {
    if (scheduleMode !== 'schedule') return null;
    if (!scheduleDateTime) return 'Choose a time to schedule the post.';
    const scheduleDate = new Date(scheduleDateTime);
    if (Number.isNaN(scheduleDate.getTime()))
      return 'Schedule time is invalid.';
    const now = Date.now();
    const timestamp = scheduleDate.getTime();
    if (timestamp < now) return 'Schedule time must be in the future.';
    if (timestamp - now > MAX_SCHEDULE_MS)
      return `Schedule time must be within ${MAX_SCHEDULE_DAYS} days.`;
    return null;
  };

  const sendPost = async () => {
    setPostError(null);
    setPostSuccess(null);

    if (!generatedData) {
      setPostError('Generate copy before posting to Facebook.');
      return;
    }

    const trimmedMessage = postMessage.trim();
    if (!trimmedMessage) {
      setPostError('Facebook copy cannot be empty.');
      return;
    }

    const scheduleValidation = validateSchedule();
    if (scheduleValidation) {
      setPostError(scheduleValidation);
      return;
    }

    const creds = readStoredAdminCredentials();
    if (!creds) {
      setPostError('No credentials loaded. Log in on any admin page first.');
      return;
    }

    const payload: Record<string, unknown> = {
      id: imageId.trim(),
      message: trimmedMessage,
    };

    if (scheduleMode === 'schedule' && scheduleDateTime) {
      const scheduleDate = new Date(scheduleDateTime);
      payload.scheduleAt = scheduleDate.toISOString();
    }

    setIsPosting(true);
    try {
      const response = await fetch(apiUrl('/admin/create-facebook-post'), {
        method: 'POST',
        headers: {
          Authorization: toBasicAuthHeader(creds),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || 'Failed to create Facebook post');
      }

      const data = (await response.json()) as Record<string, unknown>;
      setPostSuccess(data);
    } catch (error) {
      setPostError(
        error instanceof Error
          ? error.message
          : 'Failed to create Facebook post'
      );
    } finally {
      setIsPosting(false);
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
    <div className="space-y-10">
      <div className="flex justify-end">
        <Button variant="outline" onClick={handleLogout}>
          <LogOut />
          Sign out
        </Button>
      </div>

      {/* Step 1: Generate copy */}
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Step 1. Generate Facebook copy</CardTitle>
          <CardDescription>
            Provide the generated image ID to draft the Facebook post copy and
            preview.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="image-id">Generated image ID</Label>
              <Input
                id="image-id"
                value={imageId}
                onChange={(e) => setImageId(e.target.value)}
                placeholder="e.g. 123e4567-e89b-12d3-a456-426614174000"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={generateCopy} disabled={isGenerating}>
                {isGenerating && <Loader2 className="animate-spin" />}
                Generate Facebook copy
              </Button>
              {generatedData && (
                <Button variant="secondary" onClick={resetWorkflow}>
                  Reset workflow
                </Button>
              )}
            </div>

            {generateError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {generateError}
              </div>
            )}

            {!generateError && generatedData && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                Facebook copy drafted. Review and tweak before publishing.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Preview & publish */}
      {generatedData && (
        <Card className="max-w-6xl">
          <CardHeader>
            <CardTitle>Step 2. Preview &amp; publish</CardTitle>
            <CardDescription>
              Adjust the copy, review the preview, then publish immediately or
              schedule for later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="fb-copy">Facebook copy</Label>
                  <p className="text-sm text-gray-500">
                    Tweak the generated copy before publishing.
                  </p>
                  <Textarea
                    id="fb-copy"
                    value={postMessage}
                    onChange={(e) => setPostMessage(e.target.value)}
                    rows={10}
                  />
                </div>

                <div className="space-y-3">
                  <Label>Publish timing</Label>
                  <Select
                    value={scheduleMode}
                    onValueChange={handleScheduleModeChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="now">Publish immediately</SelectItem>
                      <SelectItem value="schedule">
                        Schedule for later
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  {scheduleMode === 'schedule' && (
                    <div className="space-y-2">
                      <Input
                        type="datetime-local"
                        value={scheduleDateTime}
                        onChange={(e) => setScheduleDateTime(e.target.value)}
                        min={scheduleBounds.min}
                        max={scheduleBounds.max}
                      />
                      <p className="text-xs text-gray-500">
                        Posts can be scheduled up to {MAX_SCHEDULE_DAYS} days in
                        advance.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={sendPost}
                    disabled={!isPostReady || isPosting}
                  >
                    {isPosting && <Loader2 className="animate-spin" />}
                    Post to Facebook
                  </Button>
                  <span className="text-sm text-gray-500">{scheduleLabel}</span>
                </div>

                {postError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {postError}
                  </div>
                )}

                {postSuccess && (
                  <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    <p>
                      {scheduleMode === 'schedule' && scheduleDateTime
                        ? `Post scheduled for ${scheduleLabel.replace('Scheduled for ', '')}.`
                        : 'Post published immediately.'}
                    </p>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">
                        Facebook API response
                      </p>
                      <pre className="mt-1 overflow-x-auto rounded-md bg-gray-900/80 p-3 text-xs text-gray-100">
                        {postSuccessDetails}
                      </pre>
                    </div>
                  </div>
                )}
              </div>

              {/* Facebook preview */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-600">
                  Facebook preview
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                      GC
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-gray-900">
                        Cardaroo
                      </p>
                      <p className="text-xs text-gray-500">{scheduleLabel}</p>
                    </div>
                  </div>
                  <div className="whitespace-pre-line px-4 pb-4 text-sm text-gray-900">
                    {postMessage}
                  </div>
                  {previewImageSrc && (
                    <div className="border-t border-gray-200">
                      <img
                        src={previewImageSrc}
                        alt="Facebook post preview image"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default AdminFacebookPage;
