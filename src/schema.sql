-- Create tables for the collateral vault system

-- Vaults table
CREATE TABLE IF NOT EXISTS vaults (
    id SERIAL PRIMARY KEY,
    user_pubkey VARCHAR(44) NOT NULL,
    vault_pubkey VARCHAR(44) NOT NULL UNIQUE,
    token_account_pubkey VARCHAR(44) NOT NULL,
    total_balance BIGINT NOT NULL DEFAULT 0,
    locked_balance BIGINT NOT NULL DEFAULT 0,
    available_balance BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transaction records table
CREATE TABLE IF NOT EXISTS transaction_records (
    id SERIAL PRIMARY KEY,
    vault_id INTEGER NOT NULL REFERENCES vaults(id),
    operation_type VARCHAR(50) NOT NULL,
    amount BIGINT NOT NULL,
    signature VARCHAR(88),
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    idempotency_key VARCHAR(64) UNIQUE
);

-- Balance snapshots table
CREATE TABLE IF NOT EXISTS balance_snapshots (
    id SERIAL PRIMARY KEY,
    vault_id INTEGER NOT NULL REFERENCES vaults(id),
    total_balance BIGINT NOT NULL,
    locked_balance BIGINT NOT NULL,
    available_balance BIGINT NOT NULL,
    snapshot_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    block_height BIGINT
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL,
    user_pubkey VARCHAR(44),
    vault_id INTEGER REFERENCES vaults(id),
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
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