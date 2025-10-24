import { describe, test, beforeAll } from 'vitest';
import { makeCreateFacebookPost } from './create-facebook-post.js';
import { CardsRepository } from '../../external/repositories/cards-repository.js';
import { db, setupDb } from '../../../test/setup-db.js';

describe('makeCreateFacebookPost', () => {
  beforeAll(async () => {
    await setupDb();
  });

  test('hello', async () => {
    const cardsRepository = new CardsRepository(db);
    const deps = { cardsRepository };
    const createFacebookPost = makeCreateFacebookPost(deps);
    await createFacebookPost('123');
  });
});
