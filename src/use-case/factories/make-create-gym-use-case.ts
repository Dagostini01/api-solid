import { CreateGymUseCase } from '../create-gym.js'
import { PrismaGymsRepository } from '@/repositories/prisma/prims-gyms-repository.js'

export function makeCreateGymUseCase() {
  const gymsRepository = new PrismaGymsRepository()
  const useCase = new CreateGymUseCase(gymsRepository)
  return useCase
}
