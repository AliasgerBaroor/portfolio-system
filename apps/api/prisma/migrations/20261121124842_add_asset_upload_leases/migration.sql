-- AlterTable
ALTER TABLE "Asset" ADD COLUMN     "uploadLeaseExpiresAt" TIMESTAMP(3),
ADD COLUMN     "uploadLeaseToken" TEXT;
