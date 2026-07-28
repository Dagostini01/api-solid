import type { FastifyReply, FastifyRequest } from 'fastify'
import z from 'zod'
import { makeValidateCheckInUseCase } from '@/use-case/factories/make-validate-check-in-use-case.js'

export async function validate(request: FastifyRequest, reply: FastifyReply) {
  const validateCheckInParams = z.object({
    checkInId: z.string(),
  })

  const { checkInId } = validateCheckInParams.parse(request.params)

  const validateCheckInUseCase = makeValidateCheckInUseCase()
  await validateCheckInUseCase.execute({
    checkInId,
  })

  return reply.status(204).send()
}
