import z from 'zod'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { UserAlreadyExistsError } from '@/use-case/errors/user-already-exists-error.js'
import { makeRegisterUseCase } from '@/use-case/factories/make-register-use-case.js'

export async function register(request: FastifyRequest, reply: FastifyReply) {
  const registerSchemaBody = z.object({
    name: z.string(),
    email: z.string().email(),
    password: z.string().min(6),
  })

  const { name, email, password } = registerSchemaBody.parse(request.body)

  try {
    const registerUseCase = makeRegisterUseCase()
    await registerUseCase.execute({
      name,
      email,
      password,
    })
  } catch (error) {
    if (error instanceof UserAlreadyExistsError) {
      return reply.status(409).send({ message: error.message })
    }
    return reply.status(500).send({ message: 'Internal server error' })
  }

  return reply.status(201).send()
}
