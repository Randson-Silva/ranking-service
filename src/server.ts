import { buildApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function start() {
  const app = buildApp();

  const shutdown = async (signal: string) => {
    app.log.info(`Recebido ${signal}. Encerrando Ranking Service...`);
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    app.log.info(`Ranking Service rodando em http://localhost:${env.PORT}`);
    app.log.info(`Swagger UI disponível em http://localhost:${env.PORT}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
