import type { CheckInsRepository } from '@/repositories/check-ins-repository.js'
import type { CheckIn } from 'generated/prisma/client.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'
import dayjs from 'dayjs'
import { LateCheckValidationError } from './errors/late-check-validation-error.js'

interface ValidateCheckInUseCaseRequest {
  checkInId: string
}

interface ValidateCheckInUseCaseResponse {
  checkIn: CheckIn
}

export class ValidateCheckInUseCase {
  private checkInsRepository: CheckInsRepository
  constructor(checkInsRepository: CheckInsRepository) {
    this.checkInsRepository = checkInsRepository
  }

  async execute({
    checkInId,
  }: ValidateCheckInUseCaseRequest): Promise<ValidateCheckInUseCaseResponse> {
    const checkIn = await this.checkInsRepository.findById(checkInId)

    if (!checkIn) {
      throw new ResourceNotFoundError()
    }
    const distanceInMinutes = dayjs(new Date()).diff(
      checkIn.created_at,
      'minutes',
    )
    if (distanceInMinutes > 20) {
      throw new LateCheckValidationError()
    }

    checkIn.validated_at = new Date()
    await this.checkInsRepository.save(checkIn)

    return { checkIn }
  }
}
