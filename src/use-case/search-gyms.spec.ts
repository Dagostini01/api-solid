import { beforeEach, describe, expect, it } from 'vitest'
import { SearchGymsUseCase } from './search-gyms.js'
import { InMemoryGymsRepository } from '@/repositories/in-memory/in-memory-gyms-repository.js'

let gymsRepository: InMemoryGymsRepository
let searchGymsUseCase: SearchGymsUseCase

describe('Search Gyms Use Case', () => {
  beforeEach(async () => {
    gymsRepository = new InMemoryGymsRepository()
    searchGymsUseCase = new SearchGymsUseCase(gymsRepository)
  })

  it('should be able to search for gyms', async () => {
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
    const { gyms } = await searchGymsUseCase.execute({
      query: 'Gym',
      page: 1,
    })
    expect(gyms).toHaveLength(2)
    expect(gyms).toEqual([
      expect.objectContaining({ id: 'gym-01' }),
      expect.objectContaining({ id: 'gym-02' }),
    ])
  })

  it('should be able to search for gyms with pagination', async () => {
    for (let i = 1; i <= 22; i++) {
      await gymsRepository.create({
        id: `gym-${i}`,
        title: `Gym ${i}`,
        description: `Gym ${i} description`,
        phone: '1234567890',
        latitude: -27.0747279,
        longitude: -49.4889672,
      })
    }
    const { gyms } = await searchGymsUseCase.execute({
      query: 'Gym',
      page: 2,
    })
    expect(gyms).toHaveLength(2)
    expect(gyms).toEqual([
      expect.objectContaining({ id: 'gym-21' }),
      expect.objectContaining({ id: 'gym-22' }),
    ])
  })
})
