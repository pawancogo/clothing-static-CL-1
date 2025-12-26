-- Add verification code column and index for OTP-based verification
ALTER TABLE "verification_tokens"
ADD COLUMN "code" VARCHAR(10);

CREATE INDEX "verification_tokens_code_idx" ON "verification_tokens"("code");




