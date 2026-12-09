import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  DEV_LOGIN: z.enum(['true', 'false']).default('false'),
  /** Comma-separated emails that may open the analytics page. Empty = nobody. */
  ADMIN_EMAILS: z.string().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment:\n' + parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n'));
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
export const devLoginEnabled = env.DEV_LOGIN === 'true' && !isProd;

const admins = new Set(env.ADMIN_EMAILS.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
export const isAdminEmail = (email: string) => admins.has(email.toLowerCase());
