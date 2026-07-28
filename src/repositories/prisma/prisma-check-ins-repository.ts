import type { CheckIn } from 'generated/prisma/client.js'
import type { CheckInUncheckedCreateInput } from 'generated/prisma/models.js'
import type { CheckInsRepository } from '../check-ins-repository.js'
import { prisma } from '@/lib/prisma.js'
import dayjs from 'dayjs'

export class PrismaCheckInsRepository implements CheckInsRepository {
  async findById(id: string) {
    const checkIn = await prisma.checkIn.findUnique({
      where: {
        id,
      },
    })
    return checkIn
  }

  async findByUserIdOnDate(userId: string, date: Date) {
    // encontra o check-in do usuario no mesmo dia para evitar check-in duplicado no mesmo dia
    const startOfTheDay = dayjs(date).startOf('day') // pega a data do dia e hora 00:00:00
    const endOfTheDay = dayjs(date).endOf('day') // pega a data do dia e hora 23:59:59
    const checkInOnSameDate = await prisma.checkIn.findFirst({
      where: {
        user_id: userId,
        created_at: {
          // verifica se o check-in foi criado entre o inicio e o fim do dia
          gte: startOfTheDay.toDate(), // gte: greater than or equal to
          lte: endOfTheDay.toDate(), // lte: less than or equal to
        },
      },
    })
    // retorna o check-in do usuario no mesmo dia para evitar check-in duplicado no mesmo dia
    return checkInOnSameDate
  }

  async findManyByUserId(userId: string, page: number) {
    const checkIns = await prisma.checkIn.findMany({
      where: {
        user_id: userId,
      },
      skip: (page - 1) * 20,
      take: 20,
    })
    return checkIns
  }

  async countByUserId(userId: string) {
    const count = await prisma.checkIn.count({
      where: {
        user_id: userId,
      },
    })
    return count
  }

  async create(data: CheckInUncheckedCreateInput) {
    const checkIn = await prisma.checkIn.create({
      data,
    })
    return checkIn
  }

  async save(data: CheckIn) {
    const updatedCheckIn = await prisma.checkIn.update({
      where: {
        id: data.id,
      },
      data,
    })
    return updatedCheckIn
  }
}
