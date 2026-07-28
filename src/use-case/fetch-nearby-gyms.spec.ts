import { InMemoryGymsRepository } from '@/repositories/in-memory/in-memory-gyms-repository.js'
import { beforeEach, describe, expect, it } from 'vitest'
import { FetchNearbyGymsUseCase } from './fetch-nearby-gyms.js'

let gymsRepository: InMemoryGymsRepository
let fetchNearbyGymsUseCase: FetchNearbyGymsUseCase

describe('Fetch Nearby Gyms Use Case', () => {
  beforeEach(async () => {
    gymsRepository = new InMemoryGymsRepository()
    fetchNearbyGymsUseCase = new FetchNearbyGymsUseCase(gymsRepository)
  })
  it('should be able to fetch nearby gyms', async () => {
    await gymsRepository.create({
      id: 'gym-01',
      title: 'Gym 01',
      description: 'Gym 01 description',
      phone: '1234567890',
      latitude: -27.0747279,
      longitude: -49.4889672,
    })
    await gymsRepository.create({
      id: 'gym-02',
      title: 'Gym 02',
      description: 'Gym 02 description',
      phone: '1234567890',
      latitude: -27.0747279,
      longitude: -49.4889672,
    })

    const { gyms } = await fetchNearbyGymsUseCase.execute({
      userLatitude: -27.074591,
      userLongitude: -49.488883,
    })
    expect(gyms).toHaveLength(2)
    expect(gyms).toEqual([
      expect.objectContaining({ id: 'gym-01' }),
      expect.objectContaining({ id: 'gym-02' }),
    ])
  })
})
