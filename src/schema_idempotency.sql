-- Add missing idempotency_key column to transaction_records
ALTER TABLE transaction_records 
ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(64) UNIQUE;