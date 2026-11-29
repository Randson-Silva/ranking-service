import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { isCircuitOpenError } from './lib/resilience';
import { healthRoutes } from './routes/health.routes';
import { rankingRoutes } from './routes/ranking.routes';

export function buildApp() {
  const app = Fastify({
    logger: true,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(cors, {
    origin: true,
  });

  app.register(swagger, {
    openapi: {
      info: {
        title: 'Ranking Service API (EduHub SOA)',
        description:
          'Serviço independente de pontuação e ranking (RF09, RF10, RN01, RN07) com idempotência e resiliência via Cockatiel.',
        version: '1.0.0',
      },
      tags: [
        { name: 'Ranking', description: 'Operações de pontuação e consulta de ranking' },
        { name: 'Health', description: 'Monitoramento e estado do Circuit Breaker' },
      ],
    },
    transform: jsonSchemaTransform,
  });

  app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  app.register(healthRoutes);
  app.register(rankingRoutes);

  app.setErrorHandler((error, _request, reply) => {
    if (isCircuitOpenError(error)) {
      return reply.status(503).send({
        error: 'CIRCUIT_OPEN',
        message: 'Serviço temporariamente indisponível (Circuit Breaker aberto). Tente novamente em instantes.',
      });
    }

    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: error.message,
      });
    }

    app.log.error(error);

    return reply.status(503).send({
      error: 'SERVICE_UNAVAILABLE',
      message: 'Falha ao processar a operação no serviço de ranking.',
    });
  });

  return app;
}
