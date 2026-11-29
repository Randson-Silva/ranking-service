import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  addPointsBodySchema,
  addPointsResponseSchema,
  errorResponseSchema,
  getRankingQuerySchema,
  getRankingResponseSchema,
  getUserRankingParamsSchema,
  getUserRankingResponseSchema,
} from '../schemas/ranking.schema';
import { RankingService } from '../services/ranking.service';

export async function rankingRoutes(app: FastifyInstance) {
  const rankingService = new RankingService();
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  // RF09 + RN01 + RN07: Somar pontos (idempotente)
  typedApp.post(
    '/api/v1/points',
    {
      schema: {
        tags: ['Ranking'],
        summary: 'Adiciona pontos a um usuário (RF09)',
        description:
          'Soma 10 pontos por padrão ao concluir uma aula (RN01). Garante idempotência por (userId, referenceId) para evitar duplicidade em reenvios (RN07).',
        body: addPointsBodySchema,
        response: {
          200: addPointsResponseSchema,
          201: addPointsResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await rankingService.addPoints(request.body);
      const statusCode = result.duplicate ? 200 : 201;
      return reply.status(statusCode).send(result);
    }
  );

  // RF10: Consultar ranking geral ordenado por pontuação
  typedApp.get(
    '/api/v1/ranking',
    {
      schema: {
        tags: ['Ranking'],
        summary: 'Lista o ranking ordenado por pontuação (RF10)',
        querystring: getRankingQuerySchema,
        response: {
          200: getRankingResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { limit, offset } = request.query;
      const result = await rankingService.getRanking(limit, offset);
      return reply.status(200).send(result);
    }
  );

  // Consulta individual de posição e histórico de pontos
  typedApp.get(
    '/api/v1/ranking/:userId',
    {
      schema: {
        tags: ['Ranking'],
        summary: 'Consulta a pontuação, posição e histórico de um usuário',
        params: getUserRankingParamsSchema,
        response: {
          200: getUserRankingResponseSchema,
          404: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { userId } = request.params;
      const userRank = await rankingService.getUserRanking(userId);

      if (!userRank) {
        return reply.status(404).send({
          error: 'USER_NOT_FOUND',
          message: `Usuário '${userId}' ainda não possui pontuação no ranking.`,
        });
      }

      return reply.status(200).send(userRank);
    }
  );
}
