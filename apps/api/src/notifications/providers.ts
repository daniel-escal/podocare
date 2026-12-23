import { Logger, type Provider } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { config } from '../config';

/** Contratos de envío: cambiar de proveedor es escribir otra clase y elegirla aquí. */
export interface EmailProvider {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}
export interface PushProvider {
  /** Devuelve los tokens que ya no son válidos, para borrarlos. */
  send(message: {
    tokens: string[];
    title: string;
    body: string;
    data: Record<string, string>;
  }): Promise<{ invalidTokens: string[] }>;
}
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
export const PUSH_PROVIDER = Symbol('PUSH_PROVIDER');

export class MockEmailProvider implements EmailProvider {
  private readonly logger = new Logger('CorreoSimulado');
  async send(m: { to: string; subject: string; text: string }) {
    this.logger.log(`Para ${m.to} · ${m.subject}\n${m.text}`);
  }
}
export class SmtpEmailProvider implements EmailProvider {
  private readonly transport = createTransport(config.SMTP_URL);
  async send(m: { to: string; subject: string; text: string }) {
    await this.transport.sendMail({ from: config.EMAIL_FROM, ...m });
  }
}
export class MockPushProvider implements PushProvider {
  private readonly logger = new Logger('PushSimulado');
  async send(m: { tokens: string[]; title: string; body: string }) {
    this.logger.log(`${m.tokens.length} dispositivo(s) · ${m.title} · ${m.body}`);
    return { invalidTokens: [] };
  }
}
export class ExpoPushProvider implements PushProvider {
  async send(m: { tokens: string[]; title: string; body: string; data: Record<string, string> }) {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(
        m.tokens.map((to) => ({
          to,
          title: m.title,
          body: m.body,
          data: m.data,
          sound: 'default',
        })),
      ),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Expo respondió ${res.status}`);
    const { data } = (await res.json()) as {
      data: { status: string; details?: { error?: string } }[];
    };
    return {
      invalidTokens: m.tokens.filter((_, i) => data[i]?.details?.error === 'DeviceNotRegistered'),
    };
  }
}

export const notificationProviders: Provider[] = [
  {
    provide: EMAIL_PROVIDER,
    useFactory: () =>
      config.EMAIL_PROVIDER === 'smtp' ? new SmtpEmailProvider() : new MockEmailProvider(),
  },
  {
    provide: PUSH_PROVIDER,
    useFactory: () =>
      config.PUSH_PROVIDER === 'expo' ? new ExpoPushProvider() : new MockPushProvider(),
  },
];
