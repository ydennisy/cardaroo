import { config } from '../../config.js';

type CreatePostInput = {
  message: string;
  link: string;
  image: string; // b64 string
};

type CreatePhotoPostInput = {
  message: string;
  image: string; // b64 string
  mimeType?: string; // default 'image/png'
  publishAt?: Date | null;
};

class Facebook {
  private token: string | undefined;

  constructor() {
    this.token = undefined;
  }

  async createPost(input: CreatePostInput) {
    await this.ensureToken();

    const nowSecs = Math.floor(Date.now() / 1000);

    const form = new FormData();
    form.set('message', input.message);
    form.set('link', input.link);
    form.set('published', 'false');
    form.set('scheduled_publish_time', String(nowSecs + 60 * 10));

    const bytes = Buffer.from(input.image, 'base64');
    const blob = new Blob([bytes], { type: 'image/png' });
    form.set('thumbnail', blob, 'thumb.png');

    const res = await fetch(
      `https://graph.facebook.com/v24.0/${config.FACEBOOK_PAGE_ID}/feed?access_token=${this.token}`,
      {
        method: 'POST',
        body: form,
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`failed to create photo post: ${res.status} ${text}`);
    }

    return res.json();
  }

  async createPhotoPost(input: CreatePhotoPostInput) {
    await this.ensureToken();

    const photoId = await this.uploadPhotoUnpublished(
      input.image,
      input.mimeType ?? 'image/png'
    );

    const form = new FormData();
    form.set('message', input.message);
    form.set('attached_media[0]', JSON.stringify({ media_fbid: photoId }));

    if (input.publishAt) {
      const timestampSecs = Math.floor(input.publishAt.getTime() / 1000);
      form.set('published', 'false');
      form.set('scheduled_publish_time', String(timestampSecs));
    } else {
      form.set('published', 'true');
    }

    const res = await fetch(
      `https://graph.facebook.com/v24.0/${config.FACEBOOK_PAGE_ID}/feed?access_token=${this.token}`,
      { method: 'POST', body: form }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`failed to create photo post: ${res.status} ${text}`);
    }
    return res.json();
  }

  private async ensureToken() {
    if (this.token) return;

    const res = await fetch(
      `https://graph.facebook.com/v24.0/${config.FACEBOOK_PAGE_ID}?fields=id,name,access_token&access_token=${config.FACEBOOK_BUSINESS_USER_TOKEN}`
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`failed to create photo post: ${res.status} ${text}`);
    }

    const result = (await res.json()) as {
      id: string;
      name: string;
      access_token: string;
    };
    this.token = result.access_token;
  }

  // Helper: upload a single photo as unpublished; returns media_fbid (photo ID)
  private async uploadPhotoUnpublished(
    imageB64: string,
    mimeType: string
  ): Promise<string> {
    const bytes = Buffer.from(imageB64, 'base64');
    const blob = new Blob([bytes], { type: mimeType });

    const form = new FormData();
    // IMPORTANT: field name is 'source' for the binary
    form.set(
      'source',
      blob,
      `photo.${mimeType === 'image/jpeg' ? 'jpg' : 'png'}`
    );
    form.set('published', 'false'); // don't create a post yet

    const res = await fetch(
      `https://graph.facebook.com/v24.0/${config.FACEBOOK_PAGE_ID}/photos?access_token=${this.token}`,
      { method: 'POST', body: form }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`failed to upload photo: ${res.status} ${text}`);
    }

    const out = (await res.json()) as { id: string };
    return out.id; // media_fbid
  }
}

export { Facebook };
