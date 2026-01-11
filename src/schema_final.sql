-- Add missing columns to existing tables

-- Add created_at and updated_at to vaults table
ALTER TABLE vaults 
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS authority VARCHAR(44) NOT NULL DEFAULT '';

-- Add created_at to balance_snapshots table
ALTER TABLE balance_snapshots 
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW();

-- Add metadata to audit_logs table
ALTER TABLE audit_logs 
ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Update transaction_records table to match the struct
ALTER TABLE transaction_records 
RENAME COLUMN transaction_type TO operation_type;

-- Create missing function for rate limiting
CREATE OR REPLACE FUNCTION consume_rate_limit_token(
    p_key TEXT,
    p_max_tokens INTEGER,
    p_refill_rate INTEGER,
    p_refill_period INTEGER
) RETURNS BOOLEAN AS $$
BEGIN
    -- Simple rate limiting implementation
    -- This is a placeholder - you may want to implement a more sophisticated rate limiting logic
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;