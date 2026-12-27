import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { PrismaService } from './common/prisma.service';
import { config } from './config';

const MAX_AGE_MS = 24 * 3_600_000;

/**
 * Mantiene la demo pública al día: vuelve a crear los datos cada noche y borra lo que escriban las visitas.
 * Si el servicio estaba dormido a esa hora, lo hace al despertar.
 */
@Injectable()
export class DemoService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Demo');
  constructor(private readonly prisma: PrismaService) {}

  async onApplicationBootstrap() {
    if (!config.demoMode) return;
    const clinic = await this.prisma.clinic.findUnique({ where: { slug: config.CLINIC_SLUG } });
    if (!clinic || Date.now() - clinic.createdAt.getTime() > MAX_AGE_MS) await this.reset();
  }

  @Cron(CronExpression.EVERY_DAY_AT_4AM, { waitForCompletion: true })
  async nightly() {
    if (config.demoMode) await this.reset();
  }

  /** El mismo script que «npm run db:seed». En otro proceso, para devolver su memoria al acabar. */
  private async reset() {
    try {
      const cwd = join(__dirname, '..');
      await promisify(execFile)(
        process.execPath,
        ['--import', 'tsx', 'prisma/seed.ts', '--reset'],
        { cwd, env: { ...process.env, ALLOW_DEMO_SEED: 'true' } },
      );
      this.logger.log('Datos de la demo recreados');
    } catch (e) {
      this.logger.error(`No se han podido recrear los datos de la demo: ${String(e)}`);
    }
  }
}
