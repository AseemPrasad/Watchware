import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

export const EnvironmentConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.string().default('postgresql://watchware:watchware_pass@localhost:5432/watchware_db'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  S3_ENDPOINT: z.string().optional(),
  S3_BUCKET: z.string().default('watchware-artifacts'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_REGION: z.string().default('us-east-1')
});

export type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema>;

let cachedConfig: EnvironmentConfig | null = null;

export function getConfig(overrideEnv?: Record<string, string>): EnvironmentConfig {
  if (cachedConfig && !overrideEnv) {
    return cachedConfig;
  }

  const env = overrideEnv ?? process.env;
  const parsed = EnvironmentConfigSchema.safeParse(env);

  if (!parsed.success) {
    console.error('Invalid environment variables configuration:', parsed.error.format());
    throw new Error('Invalid environment configuration');
  }

  if (!overrideEnv) {
    cachedConfig = parsed.data;
  }

  return parsed.data;
}
