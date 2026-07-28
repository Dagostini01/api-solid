import { makeGetUserProfileUseCase } from '@/use-case/factories/make-get-user-profile-use-case.js'
import type { FastifyRequest, FastifyReply } from 'fastify'

export async function profile(request: FastifyRequest, reply: FastifyReply) {
  // executando o use case para obter o perfil do usuários
  const getUserProfileUseCase = makeGetUserProfileUseCase()
  const { user } = await getUserProfileUseCase.execute({
    userId: request.user.sub,
  })

  return reply.status(200).send({
    user: {
      ...user,
      password_hash: undefined,
    },
  })
}
