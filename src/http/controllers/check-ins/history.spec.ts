import { app } from '@/app.js'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAndAuthenticateUser } from '@/utils/test/create-and-authenticate-user.js'
import { prisma } from '@/lib/prisma.js'

describe('Check-in History', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to list check-in history', async () => {
    const { token } = await createAndAuthenticateUser(app)

    const user = await prisma.user.findFirstOrThrow()

    const gym = await prisma.gym.create({
      data: {
        id: 'gym-01',
        title: 'JavaScript Gym',
        description: 'Some description',
        phone: '1234567890',
        latitude: -27.0747279,
        longitude: -49.5161528,
      },
    })

    const checkIn = await prisma.checkIn.create({
      data: {
        gym_id: gym.id,
        user_id: user.id,
      },
    })

    const response = await request(app.server)
      .get('/check-ins/history')
      .set('Authorization', `Bearer ${token}`)
      .query({
        page: 1,
      })

    expect(response.status).toBe(200)
    expect(response.body.checkIns).toHaveLength(1)
    expect(response.body.checkIns).toEqual([
      expect.objectContaining({
        id: checkIn.id,
        gym_id: gym.id,
      }),
    ])
  })
})
