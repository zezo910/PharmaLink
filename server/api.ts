import express, { Router } from 'express';
import { authRouter } from './auth/routes';
import { catalogRouter } from './catalog/routes';
import { errorHandler, notFoundHandler } from './http';
import { pharmacyReservationsRouter } from './pharmacy/reservations';
import { pharmacyStockRouter } from './pharmacy/stock';
import { reservationsRouter } from './reservations/routes';

/** All JSON endpoints, mounted under /api in server.ts. */
export function createApiRouter() {
  const api = Router();
  api.use(express.json({ limit: '1mb' }));

  api.use(catalogRouter());
  api.use(authRouter());
  api.use(reservationsRouter());
  api.use(pharmacyReservationsRouter());
  api.use(pharmacyStockRouter());

  api.use(notFoundHandler);
  api.use(errorHandler);
  return api;
}
