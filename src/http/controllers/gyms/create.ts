import z from 'zod'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { makeCreateGymUseCase } from '@/use-case/factories/make-create-gym-use-case.js'

export async function create(request: FastifyRequest, reply: FastifyReply) {
  const createGymSchemaBody = z.object({
    title: z.string(),
    description: z.string().nullable(),
    phone: z.string().nullable(),
    latitude: z.number().refine((value) => {
      return Math.abs(value) <= 90
    }),
    longitude: z.number().refine((value) => {
      return Math.abs(value) <= 180
    }),
  })

  const { title, description, phone, latitude, longitude } =
    createGymSchemaBody.parse(request.body)

  const createGymUseCase = makeCreateGymUseCase()
  await createGymUseCase.execute({
    title,
    description,
    latitude,
    longitude,
    phone,
  })

  return reply.status(201).send()
}
