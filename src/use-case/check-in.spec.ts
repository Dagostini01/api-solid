import { InMemoryCheckInsRepository } from '@/repositories/in-memory/in-memory-check-ins-repository.js'
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import { CheckInUseCase } from './checkin.js'
import { InMemoryGymsRepository } from '@/repositories/in-memory/in-memory-gyms-repository.js'
import { Decimal } from '@prisma/client/runtime/client'
import { MaxDistanceError } from './errors/max-distance-error.js'
import { MaxNumberOfCheckInsError } from './errors/max-number-of-check-ins-error.js'

let checkInRepository: InMemoryCheckInsRepository
let checkInUseCase: CheckInUseCase
let gymsRepository: InMemoryGymsRepository

describe('Check In Use Case', () => {
  beforeEach(async () => {
    checkInRepository = new InMemoryCheckInsRepository()
    gymsRepository = new InMemoryGymsRepository()
    checkInUseCase = new CheckInUseCase(checkInRepository, gymsRepository)

    gymsRepository.items.push({
      id: 'gym-01',
      title: 'Gym 01',
      description: 'Gym 01 description',
      phone: '1234567890',
      latitude: new Decimal(-27.0747279),
      longitude: new Decimal(-49.4889672),
    })

    vi.useFakeTimers() // simula o tempo de forma que a data seja sempre a mesma
  })

  afterEach(() => {
    vi.useRealTimers() // volta para o tempo real
  })

  it('should be able to check in', async () => {
    vi.setSystemTime(new Date(2026, 0, 17, 8, 0, 0)) // 17 de janeiro de 2026, 8:00:00
    const { checkIn } = await checkInUseCase.execute({
      userId: 'user-01',
      gymId: 'gym-01',
      userLatitude: -27.0747279,
      userLongitude: -49.4889672,
    })
    expect(checkIn.id).toEqual(expect.any(String))
  })

  it('should not be able to check in twice in the same day', async () => {
    vi.setSystemTime(new Date(2026, 0, 17, 8, 0, 0)) // 17 de janeiro de 2026, 8:00:00
    await checkInUseCase.execute({
      userId: 'user-01',
      gymId: 'gym-01',
      userLatitude: -27.0747279,
      userLongitude: -49.4889672,
    })

    await expect(
      checkInUseCase.execute({
        userId: 'user-01',
        gymId: 'gym-01',
        userLatitude: -27.0747279,
        userLongitude: -49.4889672,
      }),
    ).rejects.toBeInstanceOf(MaxNumberOfCheckInsError)
  })

  it('should not be able to check in on distant gym', async () => {
    await gymsRepository.create({
      id: 'gym-02',
      title: 'Gym 02',
      description: 'Gym 02 description',
      phone: '1234567890',
      latitude: -27.0747279,
      longitude: -49.4889672,
    })
    await expect(
      checkInUseCase.execute({
        userId: 'user-01',
        gymId: 'gym-02',
        userLatitude: -27.8598745,
        userLongitude: -49.8569874,
      }),
    ).rejects.toBeInstanceOf(MaxDistanceError)
  })
})
