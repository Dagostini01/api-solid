import { InMemoryGymsRepository } from '@/repositories/in-memory/in-memory-gyms-repository.js'
import { describe, expect, it } from 'vitest'
import { CreateGymUseCase } from './create-gym.js'

describe('Create Gym Use Case', () => {
  it('should be able to create a gym', async () => {
    const gymsRepository = new InMemoryGymsRepository()
    const createGymUseCase = new CreateGymUseCase(gymsRepository)
    const { gym } = await createGymUseCase.execute({
      title: 'Gym 01',
      description: 'Gym 01 description',
      phone: '1234567890',
      latitude: -27.0747279,
      longitude: -49.4889672,
    })
    expect(gym.id).toEqual(expect.any(String))
  })
})
