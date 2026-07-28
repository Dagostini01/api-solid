import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

import { PrismaClient } from '../../generated/prisma/client.js'
import { env } from '../env/index.js'

const schema = new URL(env.DATABASE_URL).searchParams.get('schema') ?? undefined

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  // O driver `pg` ignora o `?schema=` da URL, então definimos o search_path na
  // conexão para que queries raw ($queryRaw) também usem o schema correto.
  ...(schema ? { options: `-c search_path="${schema}"` } : {}),
})

const adapter = new PrismaPg(pool, schema ? { schema } : undefined)

export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === 'dev' ? ['query'] : [],
})
