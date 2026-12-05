import Fastify from 'fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { registerSecurityHeaders } from './security';

const cspFor = async (isProduction: boolean): Promise<string> => {
  const app = Fastify();
  await registerSecurityHeaders(
    app as unknown as NestFastifyApplication,
    isProduction,
  );
  await app.ready();
  const response = await app.inject({ method: 'GET', url: '/health' });
  await app.close();
  return response.headers['content-security-policy'] as string;
};

describe('content security policy', () => {
  it('locks the production API down to no remote content', async () => {
    const csp = await cspFor(true);

    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('https:');
    expect(csp).not.toContain("'unsafe-inline'");
  });

  it('allows only same-origin assets for Swagger UI outside production', async () => {
    const csp = await cspFor(false);

    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain('https:');
  });
});
