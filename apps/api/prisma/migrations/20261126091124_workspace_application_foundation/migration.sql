/*
  Warnings:

  - You are about to drop the `Client` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ClientAccessKey` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ClientAccessLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ClientAccessRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ClientAccessSession` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ClientPortfolioCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Portfolio` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PortfolioCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PortfolioClientAccess` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PortfolioContentBlock` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PortfolioSection` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Project` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectClientAccess` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectGalleryImage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectOverview` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectPortfolioCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectTag` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProjectTagAssignment` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Client" DROP CONSTRAINT "Client_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessKey" DROP CONSTRAINT "ClientAccessKey_clientId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessKey" DROP CONSTRAINT "ClientAccessKey_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessLog" DROP CONSTRAINT "ClientAccessLog_accessKeyId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessRequest" DROP CONSTRAINT "ClientAccessRequest_clientId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessRequest" DROP CONSTRAINT "ClientAccessRequest_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "ClientAccessSession" DROP CONSTRAINT "ClientAccessSession_accessKeyId_fkey";

-- DropForeignKey
ALTER TABLE "ClientPortfolioCategory" DROP CONSTRAINT "ClientPortfolioCategory_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "ClientPortfolioCategory" DROP CONSTRAINT "ClientPortfolioCategory_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Portfolio" DROP CONSTRAINT "Portfolio_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "PortfolioCategory" DROP CONSTRAINT "PortfolioCategory_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "PortfolioClientAccess" DROP CONSTRAINT "PortfolioClientAccess_accessKeyId_fkey";

-- DropForeignKey
ALTER TABLE "PortfolioClientAccess" DROP CONSTRAINT "PortfolioClientAccess_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "PortfolioContentBlock" DROP CONSTRAINT "PortfolioContentBlock_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "PortfolioSection" DROP CONSTRAINT "PortfolioSection_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectClientAccess" DROP CONSTRAINT "ProjectClientAccess_accessKeyId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectClientAccess" DROP CONSTRAINT "ProjectClientAccess_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectGalleryImage" DROP CONSTRAINT "ProjectGalleryImage_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectOverview" DROP CONSTRAINT "ProjectOverview_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectPortfolioCategory" DROP CONSTRAINT "ProjectPortfolioCategory_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectPortfolioCategory" DROP CONSTRAINT "ProjectPortfolioCategory_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTagAssignment" DROP CONSTRAINT "ProjectTagAssignment_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectTagAssignment" DROP CONSTRAINT "ProjectTagAssignment_tagId_fkey";

-- DropTable
DROP TABLE "Client";

-- DropTable
DROP TABLE "ClientAccessKey";

-- DropTable
DROP TABLE "ClientAccessLog";

-- DropTable
DROP TABLE "ClientAccessRequest";

-- DropTable
DROP TABLE "ClientAccessSession";

-- DropTable
DROP TABLE "ClientPortfolioCategory";

-- DropTable
DROP TABLE "Portfolio";

-- DropTable
DROP TABLE "PortfolioCategory";

-- DropTable
DROP TABLE "PortfolioClientAccess";

-- DropTable
DROP TABLE "PortfolioContentBlock";

-- DropTable
DROP TABLE "PortfolioSection";

-- DropTable
DROP TABLE "Project";

-- DropTable
DROP TABLE "ProjectClientAccess";

-- DropTable
DROP TABLE "ProjectGalleryImage";

-- DropTable
DROP TABLE "ProjectOverview";

-- DropTable
DROP TABLE "ProjectPortfolioCategory";

-- DropTable
DROP TABLE "ProjectTag";

-- DropTable
DROP TABLE "ProjectTagAssignment";

-- DropEnum
DROP TYPE "AccessRequestStatus";

-- DropEnum
DROP TYPE "ContentBlockType";

-- DropEnum
DROP TYPE "SectionType";

-- DropEnum
DROP TYPE "Visibility";
