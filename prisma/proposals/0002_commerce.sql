-- Reviewed additive release proposal, generated from bd100e4. NOT APPLIED.
-- Requires a backup, isolated rehearsal, and an approved production maintenance window.
BEGIN;
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "createdAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "createdAt" TIMESTAMP(3),
ADD COLUMN     "pilotAccess" BOOLEAN NOT NULL DEFAULT true;
-- Preserve only rows present during this locked transaction as accompanied pilot.
-- All businesses created after this migration default to unapproved.
ALTER TABLE "businesses" ALTER COLUMN "pilotAccess" SET DEFAULT false;

-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "origin" TEXT NOT NULL DEFAULT 'LEGACY_UNKNOWN';

-- CreateTable
CREATE TABLE "platform_role_grants" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "state" BOOLEAN NOT NULL DEFAULT true,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "platform_role_grants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_authorizations" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "businessId" INTEGER NOT NULL,
    "grantedBy" INTEGER NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "state" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "owner_authorizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_activation_requests" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "cantonCode" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "businessId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" INTEGER,
    "state" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "owner_activation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "intervalMonths" INTEGER NOT NULL,
    "state" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" SERIAL NOT NULL,
    "businessId" INTEGER NOT NULL,
    "planId" INTEGER NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "intervalMonths" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "state" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manual_payments" (
    "id" SERIAL NOT NULL,
    "requestId" INTEGER,
    "businessId" INTEGER,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" INTEGER,
    "recordedBy" INTEGER NOT NULL,
    "appliedAt" TIMESTAMP(3),
    "idempotencyKey" TEXT NOT NULL,
    "state" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "manual_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_audit" (
    "id" SERIAL NOT NULL,
    "actorId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" INTEGER NOT NULL,
    "detail" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "state" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "commercial_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "platform_role_grants_userId_role_state_idx" ON "platform_role_grants"("userId", "role", "state");

-- CreateIndex
CREATE UNIQUE INDEX "owner_authorizations_userId_businessId_key" ON "owner_authorizations"("userId", "businessId");

-- CreateIndex
CREATE UNIQUE INDEX "owner_activation_requests_businessId_key" ON "owner_activation_requests"("businessId");

-- CreateIndex
CREATE INDEX "owner_activation_requests_userId_status_idx" ON "owner_activation_requests"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_businessId_key" ON "subscriptions"("businessId");

-- CreateIndex
CREATE INDEX "subscriptions_status_periodEnd_idx" ON "subscriptions"("status", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "manual_payments_idempotencyKey_key" ON "manual_payments"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "manual_payments_method_reference_key" ON "manual_payments"("method", "reference");

-- CreateIndex
CREATE INDEX "commercial_audit_createdAt_idx" ON "commercial_audit"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "businesses_id_ownerId_key" ON "businesses"("id", "ownerId");

-- AddForeignKey
ALTER TABLE "owner_authorizations" ADD CONSTRAINT "owner_authorizations_businessId_userId_fkey" FOREIGN KEY ("businessId", "userId") REFERENCES "businesses"("id", "ownerId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
