import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './index';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const session = (n: number) => ({
  accessToken: `a${n}`,
  refreshToken: `r${n}`,
  expiresIn: 900,
  user: {},
});

function setup(handler: (path: string, init: RequestInit) => Response) {
  let stored: string | null = 'r0';
  const onSessionExpired = vi.fn();
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: '',
    platform: 'mobile',
    onSessionExpired,
    refreshStore: {
      get: async () => stored,
      set: async (t) => {
        stored = t;
      },
    },
    fetch: (async (url: string, init: RequestInit) => {
      calls.push(url);
      return handler(url, init);
    }) as typeof fetch,
  });
  return { client, calls, onSessionExpired, stored: () => stored };
}
const auth = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

describe('createApiClient', () => {
  it('ante varios 401 simultáneos renueva una sola vez y repite las peticiones', async () => {
    let n = 0;
    const t = setup((url, init) =>
      url === '/auth/refresh'
        ? json(200, session(++n))
        : auth(init) === 'Bearer a2'
          ? json(200, [])
          : json(401, {}),
    );
    await t.client.auth.restore();
    await Promise.all([
      t.client.services.listAll(),
      t.client.staff.list(),
      t.client.professionals.listAll(),
    ]);
    expect(t.calls.filter((c) => c === '/auth/refresh')).toHaveLength(2);
    expect(t.stored()).toBe('r2');
    expect(t.onSessionExpired).not.toHaveBeenCalled();
  });
  it('si no se puede renovar borra el token y avisa', async () => {
    let first = true;
    const t = setup((url) => {
      if (url === '/auth/refresh' && first) {
        first = false;
        return json(200, session(1));
      }
      return json(401, { code: 'X', message: 'no' });
    });
    await t.client.auth.restore();
    await expect(t.client.staff.list()).rejects.toMatchObject({ status: 401 });
    expect(t.stored()).toBeNull();
    expect(t.onSessionExpired).toHaveBeenCalledOnce();
  });
  it('sin red conserva el token de renovación', async () => {
    const t = setup(() => {
      throw new TypeError('fetch failed');
    });
    await expect(t.client.auth.restore()).rejects.toBeInstanceOf(ApiError);
    expect(t.stored()).toBe('r0');
  });
});
