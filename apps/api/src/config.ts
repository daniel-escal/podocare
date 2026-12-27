import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET necesita al menos 32 caracteres'),
  WEB_ORIGINS: z
    .string()
    .default('http://localhost:5180')
    .transform((v) => v.split(',').map((o) => o.trim())),
  WEB_URL: z.string().default('http://localhost:5180'),
  CLINIC_SLUG: z.string().default('podocare'),
  /** Número de proxies de confianza delante de la API: afecta a la IP del límite de peticiones. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  EMAIL_PROVIDER: z.enum(['mock', 'smtp']).default('mock'),
  SMTP_URL: z.string().default('smtp://localhost:1025'),
  EMAIL_FROM: z.string().default('PodoCare <citas@podocare.test>'),
  PUSH_PROVIDER: z.enum(['mock', 'expo']).default('mock'),
  /** Demo pública: borra y vuelve a crear los datos a diario. Nunca en una clínica real. */
  DEMO_MODE: z.enum(['true', 'false']).default('false'),
  /** Carpeta de la web compilada, cuando un solo proceso sirve la web y la API. */
  WEB_ROOT: z.string().optional(),
  /** Cabecera con la IP del visitante, si la plataforma no usa X-Forwarded-For. */
  CLIENT_IP_HEADER: z.string().toLowerCase().optional(),
});

const env = schema.parse(process.env);
export const config = {
  ...env,
  demoMode: env.DEMO_MODE === 'true',
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : env.NODE_ENV === 'production',
};
export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const REFRESH_TOKEN_DAYS = 30;
