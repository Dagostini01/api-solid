import z from 'zod'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { makeFetchUserCheckInsHistoryUseCase } from '@/use-case/factories/make-fetch-user-check-ins-history-use-case.js'

export async function history(request: FastifyRequest, reply: FastifyReply) {
  const fetchCheckInsHistorySchemaBody = z.object({
    page: z.coerce.number().min(1).default(1),
  })

  const { page } = fetchCheckInsHistorySchemaBody.parse(request.query)

  const fetchCheckInsHistoryUseCase = makeFetchUserCheckInsHistoryUseCase()
  const { checkIns } = await fetchCheckInsHistoryUseCase.execute({
    userId: request.user.sub,
    page,
  })

  return reply.status(200).send({ checkIns })
}
