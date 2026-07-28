import { InMemoryCheckInsRepository } from '@/repositories/in-memory/in-memory-check-ins-repository.js'
import { beforeEach, describe, expect, it, afterEach, vi } from 'vitest'
import { ValidateCheckInUseCase } from './validate-check-in.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'
import { LateCheckValidationError } from './errors/late-check-validation-error.js'

let checkInRepository: InMemoryCheckInsRepository
let validateCheckInUseCase: ValidateCheckInUseCase

describe('Validate Check In Use Case', () => {
  beforeEach(async () => {
    checkInRepository = new InMemoryCheckInsRepository()
    validateCheckInUseCase = new ValidateCheckInUseCase(checkInRepository)
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should be able to validate a check in', async () => {
    // verifica se o check-in pode ser validado
    const createdCheckIn = await checkInRepository.create({
      user_id: 'user-01',
      gym_id: 'gym-01',
    })

    const { checkIn } = await validateCheckInUseCase.execute({
      checkInId: createdCheckIn.id,
    })

    expect(checkIn.id).toEqual(expect.any(String)) // verifica se o id do check-in é uma string
    expect(checkIn.validated_at).toEqual(expect.any(Date)) // verifica se a data de validação é uma data
  })

  it('should not be able to validate a non existing check in', async () => {
    // verifica se o check-in não existe
    await expect(
      validateCheckInUseCase.execute({
        checkInId: 'non-existing-check-in-id',
      }),
    ).rejects.toBeInstanceOf(ResourceNotFoundError)
    // verifica se o erro é uma instância de ResourceNotFoundError
  })

  it('should not be able to validate a check in after 20 minutes', async () => {
    // verifica se o check-in não pode ser validado após 20 minutos
    vi.setSystemTime(new Date(2026, 0, 17, 8, 0, 0))
    const createdCheckIn = await checkInRepository.create({
      user_id: 'user-01',
      gym_id: 'gym-01',
    })

    const twentyOneMinutesInMs = 21 * 60 * 1000
    vi.advanceTimersByTime(twentyOneMinutesInMs)

    await expect(
      validateCheckInUseCase.execute({
        checkInId: createdCheckIn.id,
      }),
    ).rejects.toBeInstanceOf(LateCheckValidationError)
    // verifica se o erro é uma instância de LateCheckValidationError
  })
})
