import { RankingClient } from "./ranking-client";

async function runDemo() {
  const client = new RankingClient("http://localhost:3334");

  console.log("=== Demo EduHub -> Ranking Service ===\n");

  console.log("1. Health check inicial:");
  console.log(await client.health());

  console.log("\n2. Aluno 1 conclui Aula 1 (+10 pontos):");
  console.log(
    await client.addPoints({
      userId: "aluno-01",
      userName: "Ana Silva",
      referenceId: "curso-soa:aula-01",
      metadata: { courseId: "curso-soa", lessonId: "aula-01" },
    }),
  );

  console.log(
    "\n3. Simulando Retry / Reenvio da MESMA aula (RN07 - Idempotência):",
  );
  console.log(
    await client.addPoints({
      userId: "aluno-01",
      userName: "Ana Silva",
      referenceId: "curso-soa:aula-01",
      metadata: { courseId: "curso-soa", lessonId: "aula-01" },
    }),
  );

  console.log(
    "\n4. Aluno 1 conclui Aula 2 (+10 pontos) e Aluno 2 conclui Aula 1 (+10 pontos):",
  );
  await client.addPoints({
    userId: "aluno-01",
    userName: "Ana Silva",
    referenceId: "curso-soa:aula-02",
  });
  await client.addPoints({
    userId: "aluno-02",
    userName: "Bruno Costa",
    referenceId: "curso-soa:aula-01",
  });

  console.log("\n5. Ranking geral (RF10):");
  console.log(JSON.stringify(await client.getRanking(), null, 2));

  console.log("\n6. Posição e histórico da Ana Silva:");
  console.log(JSON.stringify(await client.getUserRanking("aluno-01"), null, 2));
}

runDemo().catch((err) => {
  console.error("Erro na demonstração:", err.message);
  process.exit(1);
});
