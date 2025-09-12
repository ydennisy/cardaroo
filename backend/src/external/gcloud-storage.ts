import { Storage } from '@google-cloud/storage';
import type { Storage } from '../use-cases/ports/storage.js';

class GCPStorage implements Storage {}

export { GCPStorage };
