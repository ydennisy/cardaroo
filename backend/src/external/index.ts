import { config } from '../config.js';
import type { Storage } from '../use-cases/ports/storage.js';
import { GCloudStorage } from './gcloud-storage.js';
import { LocalStorage } from './local-storage.js';

const createStorage = (): Storage => {
  if (config.USE_GCLOUD_STORAGE) {
    return new GCloudStorage(config.GOOGLE_CLOUD_STORAGE_BUCKET);
  }
  return new LocalStorage();
};

export { createStorage };

