import { app } from '@/app.js'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAndAuthenticateUser } from '@/utils/test/create-and-authenticate-user.js'
import { prisma } from '@/lib/prisma.js'

describe('Validate Check-in', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to validate a check-in', async () => {
    const { token } = await createAndAuthenticateUser(app, 'ADMIN')

    const user = await prisma.user.findFirstOrThrow()

    const gym = await prisma.gym.create({
      data: {
        title: 'JavaScript Gym',
        latitude: -27.0747279,
        longitude: -49.5161528,
      },
    })

    let checkIn = await prisma.checkIn.create({
      data: {
        gym_id: gym.id,
        user_id: user.id,
      },
    })

    const response = await request(app.server)
      .patch(`/check-ins/${checkIn.id}/validate`)
      .set('Authorization', `Bearer ${token}`)
      .send()

    expect(response.status).toBe(204)

    // A variavel checkIn é atualizada com o novo valor do check-in por causa do let, ou seja, o valor da variavel checkIn é o valor do check-in criado anteriormente.
    // O findUniqueOrThrow é usado para buscar o check-in no banco de dados e atualizar a variavel checkIn com o novo valor do check-in.
    checkIn = await prisma.checkIn.findUniqueOrThrow({
      where: {
        id: checkIn.id,
      },
    })
    // O expect é usado para verificar se a variavel checkIn é igual ao valor do check-in criado anteriormente.
    expect(checkIn.validated_at).toEqual(expect.any(Date))
  })
})
