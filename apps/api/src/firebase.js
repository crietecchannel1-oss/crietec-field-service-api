import { onRequest } from 'firebase-functions/v2/https';
import app from './index.js';

export const api = onRequest(
  {
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '1GiB',
    maxInstances: 10
  },
  app
);