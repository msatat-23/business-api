import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import type { Handler } from '@netlify/functions';
import express from 'express';
import serverless from 'serverless-http';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.factory';

const FN_PREFIX = '/.netlify/functions/api';

let cachedHandler: ReturnType<typeof serverless> | undefined;

async function bootstrap() {
  if (cachedHandler) return cachedHandler;

  const expressApp = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp), {
    logger: ['error', 'warn'],
  });
  configureApp(app, { serverless: true });
  await app.init();

  cachedHandler = serverless(expressApp, { binary: false });
  return cachedHandler;
}

export const handler: Handler = async (event, context) => {
  // Don't wait for the event loop to drain (Prisma keeps a pool open).
  context.callbackWaitsForEmptyEventLoop = false;

  // Netlify may hand us either the original path (/api/v1/...) or the
  // function path (/.netlify/functions/api/...). Normalise to the former.
  if (event.path.startsWith(FN_PREFIX)) {
    event.path = '/api' + event.path.slice(FN_PREFIX.length);
  }

  const h = await bootstrap();
  return (h as any)(event, context);
};
