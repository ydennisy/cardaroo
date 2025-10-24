import { Hono } from 'hono';
import { z } from 'zod';
import { createFacebookPost } from './bootstrap.js';

const createFacebookPostSchema = z.object({ id: z.string() });

const adminRoutes = () => {
  const r = new Hono();

  r.post('/create-facebook-post', async (c) => {
    const body = await c.req.json();
    const parsed = createFacebookPostSchema.safeParse(body);
    if (!parsed.success) return c.json('invalid payload', 400);
    const post = await createFacebookPost(parsed.data.id);
    return c.json(post);
  });

  return r;
};

export { adminRoutes };
