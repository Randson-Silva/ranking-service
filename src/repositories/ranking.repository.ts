import { Prisma } from '../generated/prisma/client';
import { prisma } from '../lib/prisma';
import { AddPointsInput } from '../schemas/ranking.schema';

export interface AddPointsResult {
  userId: string;
  userName: string;
  referenceId: string;
  pointsAwarded: number;
  totalPoints: number;
  duplicate: boolean;
}

export class RankingRepository {
  /**
   * Registra pontuação de forma idempotente (RN07).
   * Se o par (userId, referenceId) já existir, não duplica os pontos.
   */
  async addPointsIdempotent(input: AddPointsInput): Promise<AddPointsResult> {
    return prisma.$transaction(async (tx) => {
      const existingEvent = await tx.pointEvent.findUnique({
        where: {
          uq_user_reference: {
            userId: input.userId,
            referenceId: input.referenceId,
          },
        },
        include: {
          user: true,
        },
      });

      if (existingEvent) {
        return {
          userId: existingEvent.userId,
          userName: existingEvent.user.userName,
          referenceId: existingEvent.referenceId,
          pointsAwarded: 0,
          totalPoints: existingEvent.user.totalPoints,
          duplicate: true,
        };
      }

      const userScore = await tx.userScore.upsert({
        where: { userId: input.userId },
        create: {
          userId: input.userId,
          userName: input.userName,
          totalPoints: input.points,
        },
        update: {
          userName: input.userName,
          totalPoints: { increment: input.points },
        },
      });

      await tx.pointEvent.create({
        data: {
          userId: input.userId,
          referenceId: input.referenceId,
          points: input.points,
          reason: input.reason,
          metadata: input.metadata
            ? (input.metadata as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });

      return {
        userId: userScore.userId,
        userName: userScore.userName,
        referenceId: input.referenceId,
        pointsAwarded: input.points,
        totalPoints: userScore.totalPoints,
        duplicate: false,
      };
    });
  }

  async listRanking(limit: number, offset: number) {
    const [totalUsers, users] = await Promise.all([
      prisma.userScore.count(),
      prisma.userScore.findMany({
        orderBy: [{ totalPoints: 'desc' }, { updatedAt: 'asc' }],
        take: limit,
        skip: offset,
      }),
    ]);

    return {
      totalUsers,
      ranking: users.map((user, index) => ({
        position: offset + index + 1,
        userId: user.userId,
        userName: user.userName,
        totalPoints: user.totalPoints,
        updatedAt: user.updatedAt.toISOString(),
      })),
    };
  }

  async findUserWithRank(userId: string) {
    const user = await prisma.userScore.findUnique({
      where: { userId },
      include: {
        events: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!user) {
      return null;
    }

    // Calcula posição considerando desempate por quem alcançou a pontuação antes
    const higherRankedCount = await prisma.userScore.count({
      where: {
        OR: [
          { totalPoints: { gt: user.totalPoints } },
          {
            totalPoints: user.totalPoints,
            updatedAt: { lt: user.updatedAt },
          },
        ],
      },
    });

    return {
      position: higherRankedCount + 1,
      userId: user.userId,
      userName: user.userName,
      totalPoints: user.totalPoints,
      updatedAt: user.updatedAt.toISOString(),
      history: user.events.map((event) => ({
        id: event.id,
        referenceId: event.referenceId,
        points: event.points,
        reason: event.reason,
        metadata: (event.metadata as Record<string, unknown> | null) ?? null,
        createdAt: event.createdAt.toISOString(),
      })),
    };
  }

  async ping(): Promise<void> {
    await prisma.$queryRaw`SELECT 1`;
  }
}
