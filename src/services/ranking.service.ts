import { resilientPolicy } from '../lib/resilience';
import { RankingRepository } from '../repositories/ranking.repository';
import { AddPointsInput } from '../schemas/ranking.schema';

export class RankingService {
  constructor(private readonly repository = new RankingRepository()) {}

  async addPoints(input: AddPointsInput) {
    const result = await resilientPolicy.execute(() =>
      this.repository.addPointsIdempotent(input)
    );

    return {
      ...result,
      message: result.duplicate
        ? 'Pontuação já registrada anteriormente para esta referência (idempotência RN07).'
        : `${result.pointsAwarded} pontos adicionados com sucesso.`,
    };
  }

  async getRanking(limit: number, offset: number) {
    const data = await resilientPolicy.execute(() =>
      this.repository.listRanking(limit, offset)
    );

    return {
      totalUsers: data.totalUsers,
      limit,
      offset,
      ranking: data.ranking,
    };
  }

  async getUserRanking(userId: string) {
    return resilientPolicy.execute(() => this.repository.findUserWithRank(userId));
  }

  async checkDatabaseHealth(): Promise<boolean> {
    try {
      await this.repository.ping();
      return true;
    } catch {
      return false;
    }
  }
}
