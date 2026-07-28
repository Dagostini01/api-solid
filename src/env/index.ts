import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['dev', 'test', 'production']).default('dev'),
  PORT: z.coerce.number().default(3333), // coerce é para converter o valor para um numero
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
})

const _env = envSchema.safeParse(process.env)

if (!_env.success) {
  console.error('❌ Invalid environment variables', _env.error.format())
  throw new Error('Invalid environment variables') // isso é para garantir que o programa nao continue se as variaveis de ambiente nao forem validas
}

export const env = _env.data // isso é para garantir que as variaveis de ambiente sejam exportadas e possam ser usadas em outros arquivos
