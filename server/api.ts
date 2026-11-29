import express, { Router } from 'express';
import { catalogRouter } from './catalog/routes';
import { errorHandler, notFoundHandler } from './http';

/** All JSON endpoints, mounted under /api in server.ts. */
export function createApiRouter() {
  const api = Router();
  api.use(express.json({ limit: '1mb' }));

  api.use(catalogRouter());

  api.use(notFoundHandler);
  api.use(errorHandler);
  return api;
}
