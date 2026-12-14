-- AlterTable
ALTER TABLE "BusinessSettings" DROP COLUMN "bankAccountNo",
DROP COLUMN "bankBranch",
DROP COLUMN "bankIfsc",
DROP COLUMN "bankName",
DROP COLUMN "gstin",
DROP COLUMN "invoicePrefix",
DROP COLUMN "invoiceTerms",
DROP COLUMN "pan",
DROP COLUMN "stateCode",
DROP COLUMN "upiId";

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "businessProfileId" TEXT,
ADD COLUMN     "sellerAddress" TEXT,
ADD COLUMN     "sellerBankDetails" JSONB,
ADD COLUMN     "sellerGstin" TEXT,
ADD COLUMN     "sellerLegalName" TEXT,
ADD COLUMN     "sellerLogoUrl" TEXT,
ADD COLUMN     "sellerPan" TEXT,
ADD COLUMN     "sellerStateCode" TEXT,
ADD COLUMN     "sellerTradeName" TEXT,
ADD COLUMN     "sellerUpiId" TEXT;

-- AlterTable
ALTER TABLE "InvoiceCounter" DROP CONSTRAINT "InvoiceCounter_pkey",
ADD COLUMN     "businessProfileId" TEXT NOT NULL,
ADD CONSTRAINT "InvoiceCounter_pkey" PRIMARY KEY ("businessProfileId", "financialYear");

-- CreateTable
CREATE TABLE "BusinessProfile" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT,
    "gstin" TEXT NOT NULL,
    "pan" TEXT,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "stateCode" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "bankName" TEXT,
    "bankAccountNo" TEXT,
    "bankIfsc" TEXT,
    "bankBranch" TEXT,
    "upiId" TEXT,
    "logoUrl" TEXT,
    "logoPublicId" TEXT,
    "invoicePrefix" TEXT NOT NULL,
    "invoiceTerms" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BusinessProfile_gstin_key" ON "BusinessProfile"("gstin");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessProfile_invoicePrefix_key" ON "BusinessProfile"("invoicePrefix");

-- CreateIndex
CREATE INDEX "BusinessProfile_isActive_sortOrder_idx" ON "BusinessProfile"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "BusinessProfile_isDefault_idx" ON "BusinessProfile"("isDefault");

-- CreateIndex
CREATE INDEX "Invoice_businessProfileId_idx" ON "Invoice"("businessProfileId");

-- AddForeignKey
ALTER TABLE "InvoiceCounter" ADD CONSTRAINT "InvoiceCounter_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "BusinessProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "BusinessProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
