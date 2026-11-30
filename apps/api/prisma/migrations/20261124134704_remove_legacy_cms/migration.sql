/*
  Warnings:

  - You are about to drop the `CmsBlock` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CmsCollection` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CmsItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CmsSection` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "CmsBlock" DROP CONSTRAINT "CmsBlock_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "CmsCollection" DROP CONSTRAINT "CmsCollection_portfolioId_fkey";

-- DropForeignKey
ALTER TABLE "CmsItem" DROP CONSTRAINT "CmsItem_collectionId_fkey";

-- DropForeignKey
ALTER TABLE "CmsSection" DROP CONSTRAINT "CmsSection_itemId_fkey";

-- DropTable
DROP TABLE "CmsBlock";

-- DropTable
DROP TABLE "CmsCollection";

-- DropTable
DROP TABLE "CmsItem";

-- DropTable
DROP TABLE "CmsSection";
