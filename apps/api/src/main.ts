import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { config } from './config';
import { setupApp } from './setup';

async function bootstrap() {
  const app = setupApp(await NestFactory.create<NestExpressApplication>(AppModule));
  await app.listen(config.PORT);
  new Logger('PodoCare').log(
    `API en http://localhost:${config.PORT}/api/v1 · documentación en /api/docs`,
  );
}
void bootstrap();
