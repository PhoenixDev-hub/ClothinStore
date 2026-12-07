import { z } from 'zod';

const postgresUrl = z.string().regex(/^postgres(ql)?:\/\//);

export const envSchema = z.object({
  DATABASE_URL: postgresUrl,
  DIRECT_URL: postgresUrl,
  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  UPSTASH_REDIS_URL: z
    .string()
    .regex(/^rediss?:\/\//, 'Deve ser uma URL redis:// ou rediss://')
    .optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:5174'),
  ADMIN_API_KEY: z.string().min(8).max(128),
  WHATSAPP_NUMBER: z.string().regex(/^\d{10,15}$/),
  SUPABASE_URL: z
    .string()
    .url()
    .refine((v) => v.startsWith('https://')),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Variáveis de ambiente inválidas:\n${details}`);
  }

  return { ...config, ...result.data };
}
