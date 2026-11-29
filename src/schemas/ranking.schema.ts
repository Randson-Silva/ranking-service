import { z } from 'zod';
import { env } from '../config/env';

export const addPointsBodySchema = z.object({
  userId: z.string().min(1, 'userId é obrigatório'),
  userName: z.string().min(1, 'userName é obrigatório'),
  referenceId: z
    .string()
    .min(1, 'referenceId (ex.: ID da aula) é obrigatório para garantir idempotência (RN07)'),
  points: z.number().int().positive().default(env.POINTS_PER_LESSON),
  reason: z.string().min(1).default('LESSON_COMPLETED'),
  metadata: z.record(z.unknown()).optional(),
});

export type AddPointsInput = z.infer<typeof addPointsBodySchema>;

export const addPointsResponseSchema = z.object({
  userId: z.string(),
  userName: z.string(),
  referenceId: z.string(),
  pointsAwarded: z.number().int(),
  totalPoints: z.number().int(),
  duplicate: z.boolean(),
  message: z.string(),
});

export const getRankingQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const rankingEntrySchema = z.object({
  position: z.number().int(),
  userId: z.string(),
  userName: z.string(),
  totalPoints: z.number().int(),
  updatedAt: z.string(),
});

export const getRankingResponseSchema = z.object({
  totalUsers: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
  ranking: z.array(rankingEntrySchema),
});

export const getUserRankingParamsSchema = z.object({
  userId: z.string().min(1),
});

export const pointEventSchema = z.object({
  id: z.string(),
  referenceId: z.string(),
  points: z.number().int(),
  reason: z.string(),
  metadata: z.record(z.unknown()).nullable(),
  createdAt: z.string(),
});

export const getUserRankingResponseSchema = z.object({
  position: z.number().int(),
  userId: z.string(),
  userName: z.string(),
  totalPoints: z.number().int(),
  updatedAt: z.string(),
  history: z.array(pointEventSchema),
});

export const errorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
});
