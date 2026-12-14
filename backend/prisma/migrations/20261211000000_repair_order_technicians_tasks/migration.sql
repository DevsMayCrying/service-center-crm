-- AlterTable
ALTER TABLE "RepairOrder" ADD COLUMN "assignedToId" TEXT REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "OrderTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "assignedToId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderTask_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "RepairOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderTask_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "RepairOrder_assignedToId_idx" ON "RepairOrder"("assignedToId");

-- CreateIndex
CREATE INDEX "OrderTask_orderId_createdAt_idx" ON "OrderTask"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "OrderTask_assignedToId_idx" ON "OrderTask"("assignedToId");
