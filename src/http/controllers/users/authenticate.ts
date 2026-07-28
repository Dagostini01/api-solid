import z from 'zod'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { InvalidCredentialsError } from '@/use-case/errors/invalid-credentials-error.js'
import { makeAuthenticateUseCase } from '@/use-case/factories/make-authenticate-use-case.js'

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const authenticateSchemaBody = z.object({
    email: z.string().email(),
    password: z.string().min(6),
  })

  const { email, password } = authenticateSchemaBody.parse(request.body)

  try {
    const authenticateUseCase = makeAuthenticateUseCase()
    const { user } = await authenticateUseCase.execute({
      email,
      password,
    })

    // gerando o token no processo de login/autenticação
    // se o usuário não estiver autenticado, o token não é gerado
    const token = await reply.jwtSign(
      {
        role: user.role,
      }, // payload do token
      {
        sign: {
          sub: user.id, // sub é o id do usuário
        },
      },
    )

    const refreshToken = await reply.jwtSign(
      {
        role: user.role,
      },
      {
        sign: {
          sub: user.id,
          expiresIn: '7d', // expira em 7 dias
        },
      },
    )

    return reply
      .status(200)
      .setCookie('refreshToken', refreshToken, {
        path: '/', // todo lugar da aplicação
        secure: true, // apenas em https
        sameSite: true, // prevenção de ataques de cross-site request forgery (CSRF)
        httpOnly: true, // apenas no browser
      })
      .send({ token }) // retornando o token no processo de login/autenticação
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return reply.status(400).send({ message: error.message })
    }
  }

  return reply.status(200).send()
}
