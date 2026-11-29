import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { getCircuitStateName } from '../lib/resilience';
import { RankingService } from '../services/ranking.service';

export async function healthRoutes(app: FastifyInstance) {
  const rankingService = new RankingService();

  app.withTypeProvider<ZodTypeProvider>().get(
    '/api/v1/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Verifica o status do serviço e do Circuit Breaker',
        response: {
          200: z.object({
            status: z.enum(['ok', 'degraded']),
            service: z.string(),
            database: z.enum(['up', 'down']),
            circuitBreaker: z.enum(['Closed', 'Open', 'HalfOpen', 'Isolated']),
            timestamp: z.string(),
          }),
        },
      },
    },
    async (_request, reply) => {
      const dbUp = await rankingService.checkDatabaseHealth();
      const circuitState = getCircuitStateName();

      return reply.status(200).send({
        status: dbUp && circuitState === 'Closed' ? 'ok' : 'degraded',
        service: 'ranking-service',
        database: dbUp ? 'up' : 'down',
        circuitBreaker: circuitState,
        timestamp: new Date().toISOString(),
      });
    }
  );
}
