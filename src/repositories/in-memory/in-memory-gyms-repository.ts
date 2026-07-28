import type { Gym, Prisma } from 'generated/prisma/client.js'
import type {
  FindManyNearbyParams,
  GymsRepository,
} from '../gyms-repository.js'
import { randomUUID } from 'node:crypto'
import { Decimal } from '@prisma/client/runtime/client'
import { getDistanceBetweenCoordinates } from '@/utils/get-distance-between-coordinates.js'

export class InMemoryGymsRepository implements GymsRepository {
  items: Gym[] = []

  async searchMany(query: string, page: number) {
    return this.items
      .filter((item) => item.title.includes(query))
      .slice((page - 1) * 20, page * 20)
  }

  async findManyNearby(params: FindManyNearbyParams) {
    // essa função faz a consulta de gyms próximas ao usuário usando a latitude e longitude do usuário e a latitude e longitude da gym
    return this.items.filter((item) => {
      const distance = getDistanceBetweenCoordinates(
        // essa função calcula a distância entre duas coordenadas usando a fórmula de haversine
        {
          latitude: params.latitude,
          longitude: params.longitude,
        },
        {
          latitude: item.latitude.toNumber(),
          longitude: item.longitude.toNumber(),
        },
      )
      // console.log(distance)
      return distance < 10 // se a distância for menor que 10, a gym é considerada próxima
    })
  }

  async findById(id: string) {
    const gym = this.items.find((gym) => gym.id === id)
    if (!gym) {
      return null
    }
    return gym
  }

  async create(data: Prisma.GymCreateInput) {
    const gym = {
      id: data.id ?? randomUUID(),
      title: data.title,
      description: data.description ?? null,
      phone: data.phone ?? null,
      latitude: new Decimal(data.latitude.toString()),
      longitude: new Decimal(data.longitude.toString()),
      created_at: new Date(),
    }
    this.items.push(gym)
    return gym
  }
}
