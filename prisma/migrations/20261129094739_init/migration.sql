-- CreateTable
CREATE TABLE "user_scores" (
    "user_id" TEXT NOT NULL,
    "user_name" TEXT NOT NULL,
    "total_points" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_scores_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "point_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "reason" TEXT NOT NULL DEFAULT 'LESSON_COMPLETED',
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "point_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_scores_total_points_updated_at_idx" ON "user_scores"("total_points" DESC, "updated_at" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "point_events_user_id_reference_id_key" ON "point_events"("user_id", "reference_id");

-- AddForeignKey
ALTER TABLE "point_events" ADD CONSTRAINT "point_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_scores"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
