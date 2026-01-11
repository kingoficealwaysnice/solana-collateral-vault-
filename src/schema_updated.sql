-- Updated schema to match Rust struct definitions

-- Create custom types for enums
CREATE TYPE transaction_type AS ENUM ('initialize', 'deposit', 'withdraw', 'lock', 'unlock', 'transfer');
CREATE TYPE transaction_status AS ENUM ('pending', 'confirmed', 'failed');

-- Vaults table (updated to use UUID)
CREATE TABLE IF NOT EXISTS vaults (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_pubkey VARCHAR(44) NOT NULL,
    vault_pubkey VARCHAR(44) NOT NULL UNIQUE,
    token_account_pubkey VARCHAR(44) NOT NULL,
    total_balance BIGINT NOT NULL DEFAULT 0,
    locked_balance BIGINT NOT NULL DEFAULT 0,
    available_balance BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Transaction records table (updated to match struct)
CREATE TABLE IF NOT EXISTS transaction_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vault_id UUID NOT NULL REFERENCES vaults(id),
    transaction_type transaction_type NOT NULL,
    amount BIGINT NOT NULL,
    tx_signature VARCHAR(88),
    status transaction_status NOT NULL DEFAULT 'pending',
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Balance snapshots table (updated to use UUID)
CREATE TABLE IF NOT EXISTS balance_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vault_id UUID NOT NULL REFERENCES vaults(id),
    total_balance BIGINT NOT NULL,
    locked_balance BIGINT NOT NULL,
    available_balance BIGINT NOT NULL,
    snapshot_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    block_height BIGINT
);

-- Audit logs table (updated to use UUID)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(50) NOT NULL,
    user_pubkey VARCHAR(44),
    vault_id UUID REFERENCES vaults(id),
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_vaults_user_pubkey ON vaults(user_pubkey);
CREATE INDEX IF NOT EXISTS idx_vaults_vault_pubkey ON vaults(vault_pubkey);
CREATE INDEX IF NOT EXISTS idx_vaults_is_active ON vaults(is_active);
CREATE INDEX IF NOT EXISTS idx_transactions_vault_id ON transaction_records(vault_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transaction_records(status);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transaction_records(created_at);
CREATE INDEX IF NOT EXISTS idx_balance_snapshots_vault_id ON balance_snapshots(vault_id);
CREATE INDEX IF NOT EXISTS idx_balance_snapshots_snapshot_time ON balance_snapshots(snapshot_time);
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);