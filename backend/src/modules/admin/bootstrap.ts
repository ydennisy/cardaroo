import { makeCreateFacebookPost } from './create-facebook-post.js';
import { makeCreateFacebookPostCopy } from './create-facebook-post-copy.js';
import { createAIClient } from '../../clients/index.js';
import { createStorage } from '../../external/index.js';
import { Facebook } from '../../external/facebook/index.js';

const aiClient = createAIClient();
const storage = createStorage();
const facebook = new Facebook();

const createFacebookPostCopy = makeCreateFacebookPostCopy({
  aiClient,
  storage,
});

const createFacebookPost = makeCreateFacebookPost({
  storage,
  facebook,
});

export { createFacebookPost, createFacebookPostCopy };
