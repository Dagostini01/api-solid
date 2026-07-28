import { app } from '@/app.js'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

describe('Refresh', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to refresh', async () => {
    await request(app.server).post('/users').send({
      name: 'John Doe',
      email: 'john.doe@example.com',
      password: '123456',
    })

    const response = await request(app.server).post('/sessions').send({
      email: 'john.doe@example.com',
      password: '123456',
    })

    const cookies = response.get('Set-Cookie')
    if (!cookies) {
      throw new Error('Refresh token not found')
    }

    const refreshResponse = await request(app.server)
      .patch('/token/refresh')
      .set('Cookie', cookies)
      .send()

    expect(refreshResponse.status).toBe(200)
    expect(refreshResponse.body).toEqual({
      token: expect.any(String), // token atualizado
    })
    expect(refreshResponse.get('Set-Cookie')).toEqual(expect.any(Array))
  })
})
