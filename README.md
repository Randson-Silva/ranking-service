# Ranking Service — Serviço de Pontuação e Ranking (SOA)

Serviço orientado a serviços (SOA) desenvolvido em **TypeScript** para registro idempotente de pontuação e consulta de ranking no **EduHub**. Expondo contrato **REST/OpenAPI**, banco isolado em **PostgreSQL** e políticas de resiliência (**Retry** e **Circuit Breaker**).

> Parte da arquitetura SOA do **EduHub** (UFC — Campus Quixadá).

---

## Requisitos e Regras Atendidas

- **RF09 (Somar pontos):** `POST /api/v1/points` soma 10 pontos por padrão a cada aula concluída (**RN01**).
- **RN07 (Idempotência):** restrição única `(user_id, reference_id)` no banco impede duplicidade de pontos mesmo em reenvios por *Retry* ou fila de pendências do Serviço Acadêmico.
- **RF10 (Consultar ranking):** `GET /api/v1/ranking` retorna a lista ordenada por pontuação decrescente (desempate por quem atingiu a pontuação primeiro).
- **RNF01 / RN13:** banco PostgreSQL exclusivo (`ranking-db` na porta `5433` para não conflitar com `certificates-db`).
- **RNF03:** documentação interativa OpenAPI/Swagger em `/docs`.
- **Resiliência (Cockatiel):**
  1. **Retry (Backoff Exponencial):** até 3 tentativas antes de falhar.
  2. **Circuit Breaker:** abre após 3 falhas consecutivas retornando `503 Service Unavailable` (`CIRCUIT_OPEN`) e entra em `HalfOpen` após 15 segundos.

---

## Tecnologias Utilizadas

- **Linguagem & Runtime:** Node.js 20+ + TypeScript
- **Framework HTTP:** Fastify
- **Validação & Documentação:** Zod + Swagger / OpenAPI (`@fastify/swagger` e `@fastify/swagger-ui`)
- **Resiliência:** Cockatiel (`Retry` + `Circuit Breaker`)
- **Persistência:** PostgreSQL 16 (Docker) + Prisma ORM 7 (`@prisma/adapter-pg`)

---

## Como Executar o Projeto

### Pré-requisitos
- Node.js 20+
- Docker e Docker Compose

### 1. Instalação e configuração
```bash
cd ranking-service
npm install
cp .env.example .env
```

### 2. Subir o banco de dados e aplicar migrações
```bash
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
```

### 3. Iniciar o serviço
```bash
npm run dev
```

- **API Base URL:** `http://localhost:3334`
- **Documentação Interativa (Swagger UI):** `http://localhost:3334/docs`
- **Health Check (Estado do Circuit Breaker):** `GET http://localhost:3334/api/v1/health`

---

## Endpoints Principais

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/v1/points` | Soma pontos ao usuário (padrão: 10 pts) com idempotência via `referenceId` (`201` criado, `200` já contabilizado). |
| `GET` | `/api/v1/ranking` | Lista usuários ordenados por pontuação com paginação (`limit`, `offset`). |
| `GET` | `/api/v1/ranking/:userId` | Retorna posição atual, total de pontos e histórico de eventos de um usuário. |
| `GET` | `/api/v1/health` | Retorna status do serviço, saúde do banco e estado do Circuit Breaker (`Closed`, `Open`, `HalfOpen`). |

---

## Demonstração de Idempotência e Resiliência

Execute o cliente simulador do EduHub (com o serviço rodando):
```bash
npm run demo:eduhub
```

### Simulação de Falha (Retry + Circuit Breaker)
1. Pare o banco: `docker stop ranking-db`
2. Execute `npm run demo:eduhub` ou faça requisições pelo Swagger para observar as tentativas de `Retry` e a abertura do `Circuit Breaker` (`HTTP 503` com `CIRCUIT_OPEN`).
3. Suba o banco novamente: `docker start ranking-db`, aguarde 15 segundos e consulte `/api/v1/ranking` para ver o circuito fechar automaticamente.
