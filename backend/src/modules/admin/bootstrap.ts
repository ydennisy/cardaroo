import { makeCreateFacebookPost } from './create-facebook-post.js';
//import { CardsRepository } from '../../external/repositories/cards-repository.js';
import { createAIClient } from '../../clients/index.js';
import { createStorage } from '../../external/index.js';
//import { createDatabaseClient } from '../../external/database/client.js';
//import { config } from '../../config.js';
import { Facebook } from '../../external/facebook/index.js';

// const db = createDatabaseClient(config.DATABASE_URL, config.DATABASE_TOKEN);
const aiClient = createAIClient();
const storage = createStorage();
const facebook = new Facebook();

const createFacebookPost = makeCreateFacebookPost({
  aiClient,
  storage,
  facebook,
});

export { createFacebookPost };
