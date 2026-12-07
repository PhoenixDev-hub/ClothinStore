import { envSchema } from './env.validation';

const baseEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  DIRECT_URL: 'postgresql://user:pass@localhost:5432/db',
  ADMIN_API_KEY: 'admin-key-12345678',
  WHATSAPP_NUMBER: '5585999999999',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

describe('envSchema', () => {
  it('defaults the local Redis settings', () => {
    const env = envSchema.parse(baseEnv);

    expect(env.REDIS_HOST).toBe('localhost');
    expect(env.REDIS_PORT).toBe(6379);
    expect(env.UPSTASH_REDIS_URL).toBeUndefined();
  });

  it('accepts an Upstash TLS URL', () => {
    const env = envSchema.parse({
      ...baseEnv,
      UPSTASH_REDIS_URL: 'rediss://default:secret@example.upstash.io:6379',
    });

    expect(env.UPSTASH_REDIS_URL).toBe(
      'rediss://default:secret@example.upstash.io:6379',
    );
  });

  it('rejects a non-redis Upstash URL', () => {
    expect(() =>
      envSchema.parse({
        ...baseEnv,
        UPSTASH_REDIS_URL: 'https://example.upstash.io',
      }),
    ).toThrow();
  });
});
