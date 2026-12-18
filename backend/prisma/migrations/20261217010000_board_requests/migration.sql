-- CreateEnum
CREATE TYPE "ContactMethod" AS ENUM ('EMAIL', 'PHONE');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- AlterTable
ALTER TABLE "Board" ADD COLUMN "accessTokenHash" TEXT,
ADD COLUMN "ownerName" TEXT;

-- CreateTable
CREATE TABLE "BoardRequest" (
    "id" TEXT NOT NULL,
    "requesterName" TEXT NOT NULL,
    "contactMethod" "ContactMethod" NOT NULL,
    "contactValue" TEXT NOT NULL,
    "boardName" TEXT NOT NULL,
    "description" TEXT,
    "size" INTEGER NOT NULL,
    "ticketPrice" DECIMAL(10,2),
    "message" TEXT,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDIENTE',
    "adminNote" TEXT,
    "boardId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BoardRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Board_accessTokenHash_key" ON "Board"("accessTokenHash");

-- CreateIndex
CREATE INDEX "BoardRequest_status_createdAt_idx" ON "BoardRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "BoardRequest" ADD CONSTRAINT "BoardRequest_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "Board"("id") ON DELETE SET NULL ON UPDATE CASCADE;
