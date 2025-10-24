import { Hono } from 'hono';
import { z } from 'zod';
import { createFacebookPost, createFacebookPostCopy } from './bootstrap.js';

const createFacebookPostCopySchema = z.object({ id: z.string().min(1) });

const createFacebookPostSchema = z.object({
  id: z.string().min(1),
  message: z.string().min(1),
  scheduleAt: z.string().optional().nullable(),
});

const MAX_SCHEDULE_MS = 30 * 24 * 60 * 60 * 1000;

const adminRoutes = () => {
  const r = new Hono();

  r.post('/create-facebook-post-copy', async (c) => {
    const body = await c.req.json();
    const parsed = createFacebookPostCopySchema.safeParse(body);
    if (!parsed.success) return c.json('invalid payload', 400);

    try {
      const result = await createFacebookPostCopy(parsed.data.id);
      return c.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'failed to create copy';
      return c.json({ error: message }, 500);
    }
  });

  r.post('/create-facebook-post', async (c) => {
    const body = await c.req.json();
    const parsed = createFacebookPostSchema.safeParse(body);
    if (!parsed.success) return c.json('invalid payload', 400);

    const { id, message, scheduleAt } = parsed.data;
    let publishAt: Date | null = null;

    if (scheduleAt) {
      const timestamp = Date.parse(scheduleAt);
      if (Number.isNaN(timestamp)) {
        return c.json('invalid scheduleAt', 400);
      }

      const now = Date.now();
      const delta = timestamp - now;
      if (delta < 0) {
        return c.json('scheduleAt must be in the future', 400);
      }
      if (delta > MAX_SCHEDULE_MS) {
        return c.json('scheduleAt must be within 30 days', 400);
      }

      publishAt = new Date(timestamp);
    }

    try {
      const post = await createFacebookPost({ id, message, publishAt });
      return c.json(post);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'failed to create post';
      return c.json({ error: message }, 500);
    }
  });

  return r;
};

export { adminRoutes };
