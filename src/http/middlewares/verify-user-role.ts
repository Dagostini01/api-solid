// middleware para verificar o role do usuário logado
import type { FastifyReply, FastifyRequest } from 'fastify'

// essa funcao recebe uma role ADMIN ou MEMBER e retorna se o usuário logado tem a role permitida
// se não tiver, retorna um erro 403
export function verifyUserRole(allowedRole: 'ADMIN' | 'MEMBER') {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const { role } = request.user

    if (role !== allowedRole)
      return reply.status(403).send({
        message: `Unauthorized. Only ${allowedRole} can access this resource.`,
      })
  }
}
