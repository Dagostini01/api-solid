import type { FastifyReply, FastifyRequest } from 'fastify'
import z from 'zod'
import { makeCheckInUseCase } from '@/use-case/factories/make-check-in-use-case.js'

export async function create(request: FastifyRequest, reply: FastifyReply) {
  const createCheckInParams = z.object({
    gymId: z.string(),
  })

  const createCheckInSchemaBody = z.object({
    latitude: z.number().refine((value) => {
      return Math.abs(value) <= 90
    }),
    longitude: z.number().refine((value) => {
      return Math.abs(value) <= 180
    }),
  })

  const { gymId } = createCheckInParams.parse(request.params)
  const { latitude, longitude } = createCheckInSchemaBody.parse(request.body)

  const createCheckInUseCase = makeCheckInUseCase()
  await createCheckInUseCase.execute({
    gymId,
    userId: request.user.sub,
    userLatitude: latitude,
    userLongitude: longitude,
  })

  return reply.status(201).send()
}
