import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { join, resolve } from 'node:path';
import { config } from './config';

/** La misma política que infrastructure/nginx.conf. */
const webHelmet = {
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      fontSrc: ["'self'", 'data:'],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
};

function serveWeb(app: NestExpressApplication, folder: string) {
  const root = resolve(folder);
  app.useStaticAssets(join(root, 'assets'), {
    prefix: '/assets/',
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
  });
  app.useStaticAssets(root);
  // Las rutas de la web las resuelve el navegador: todas reciben la misma página.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || /^\/api(\/|$)/.test(req.path)) return next();
    res.sendFile(join(root, 'index.html'));
  });
}

/** Configuración HTTP común al servidor y a las pruebas. */
export function setupApp(app: NestExpressApplication) {
  app.set('trust proxy', config.TRUST_PROXY);
  const { CLIENT_IP_HEADER, WEB_ROOT } = config;
  if (CLIENT_IP_HEADER)
    app.use((req: Request, _res: Response, next: NextFunction) => {
      req.headers['x-forwarded-for'] = req.headers[CLIENT_IP_HEADER];
      next();
    });
  app.use(helmet(WEB_ROOT ? webHelmet : {}));
  if (WEB_ROOT) serveWeb(app, WEB_ROOT);
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '100kb' });
  app.enableCors({ origin: config.WEB_ORIGINS, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  if (config.NODE_ENV !== 'production') {
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('PodoCare API')
        .setDescription('Reservas y gestión para clínicas de podología')
        .setVersion('1.0')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(doc));
  }
  return app;
}
