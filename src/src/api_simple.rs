use axum::{
    routing::get,
    Router,
    extract::{Path, State},
    response::Json,
    http::StatusCode,
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use chrono::{DateTime, Utc};

use crate::{
    VaultManager, TransactionManager, BalanceTracker,
};

#[derive(Clone)]
pub struct AppState {
    pub vault_manager: Arc<VaultManager>,
    pub transaction_manager: Arc<TransactionManager>,
    pub balance_tracker: Arc<BalanceTracker>,
}

pub fn create_router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health_check))
        .route("/api/stats", get(get_stats))
        .route("/api/vaults", get(list_vaults))
        .route("/api/vaults/:user_pubkey", get(get_vault))
        .route("/api/vaults/:user_pubkey/balance", get(get_balance))
        .route("/api/vaults/:user_pubkey/transactions", get(get_transactions))
        .route("/api/transactions/pending", get(get_pending_transactions))
        .with_state(state)
}

// DTOs
#[derive(Debug, Serialize, Deserialize)]
pub struct HealthResponse {
    pub status: String,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct StatsResponse {
    pub total_value_locked: i64,
    pub active_vaults: i64,
    pub pending_transactions: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VaultResponse {
    pub id: String,
    pub user_pubkey: String,
    pub vault_pubkey: String,
    pub total_balance: i64,
    pub locked_balance: i64,
    pub available_balance: i64,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct BalanceResponse {
    pub total_balance: i64,
    pub locked_balance: i64,
    pub available_balance: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TransactionResponse {
    pub id: String,
    pub vault_id: String,
    pub transaction_type: String,
    pub amount: i64,
    pub status: String,
    pub tx_signature: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ErrorResponse {
    pub error: String,
}

// Handlers
async fn health_check() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "healthy".to_string(),
        timestamp: Utc::now(),
    })
}

async fn get_stats(State(state): State<AppState>) -> Json<StatsResponse> {
    let tvl = state.vault_manager.get_total_value_locked().await.unwrap_or(0);
    let vaults = state.vault_manager.get_active_vaults(1000, 0).await.unwrap_or_default();
    let pending = state.transaction_manager.get_pending_transactions(100).await.unwrap_or_default();
    
    Json(StatsResponse {
        total_value_locked: tvl,
        active_vaults: vaults.len() as i64,
        pending_transactions: pending.len() as i64,
    })
}

async fn list_vaults(State(state): State<AppState>) -> Json<Vec<VaultResponse>> {
    match state.vault_manager.get_active_vaults(50, 0).await {
        Ok(vaults) => {
            let responses: Vec<VaultResponse> = vaults.into_iter().map(|v| VaultResponse {
                id: v.id.to_string(),
                user_pubkey: v.user_pubkey,
                vault_pubkey: v.vault_pubkey,
                total_balance: v.total_balance,
                locked_balance: v.locked_balance,
                available_balance: v.available_balance,
                is_active: v.is_active,
                created_at: v.created_at,
            }).collect();
            Json(responses)
        }
        Err(_) => Json(vec![])
    }
}

async fn get_vault(
    State(state): State<AppState>,
    Path(user_pubkey): Path<String>,
) -> Result<Json<VaultResponse>, (StatusCode, Json<ErrorResponse>)> {
    match state.vault_manager.get_vault_by_user(&user_pubkey).await {
        Ok(Some(vault)) => Ok(Json(VaultResponse {
            id: vault.id.to_string(),
            user_pubkey: vault.user_pubkey,
            vault_pubkey: vault.vault_pubkey,
            total_balance: vault.total_balance,
            locked_balance: vault.locked_balance,
            available_balance: vault.available_balance,
            is_active: vault.is_active,
            created_at: vault.created_at,
        })),
        Ok(None) => Err((
            StatusCode::NOT_FOUND,
            Json(ErrorResponse { error: "Vault not found".to_string() })
        )),
        Err(e) => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ErrorResponse { error: format!("Database error: {}", e) })
        )),
    }
}

async fn get_balance(
    State(state): State<AppState>,
    Path(user_pubkey): Path<String>,
) -> Result<Json<BalanceResponse>, (StatusCode, Json<ErrorResponse>)> {
    match state.vault_manager.get_vault_by_user(&user_pubkey).await {
        Ok(Some(vault)) => Ok(Json(BalanceResponse {
            total_balance: vault.total_balance,
            locked_balance: vault.locked_balance,
            available_balance: vault.available_balance,
        })),
        Ok(None) => Err((
            StatusCode::NOT_FOUND,
            Json(ErrorResponse { error: "Vault not found".to_string() })
        )),
        Err(e) => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ErrorResponse { error: format!("Database error: {}", e) })
        )),
    }
}

async fn get_transactions(
    State(state): State<AppState>,
    Path(user_pubkey): Path<String>,
) -> Json<Vec<TransactionResponse>> {
    // Get vault first
    if let Ok(Some(vault)) = state.vault_manager.get_vault_by_user(&user_pubkey).await {
        if let Ok(transactions) = state.transaction_manager.get_vault_transactions(vault.id, 20).await {
            let responses: Vec<TransactionResponse> = transactions.into_iter().map(|tx| TransactionResponse {
                id: tx.id.to_string(),
                vault_id: tx.vault_id.to_string(),
                transaction_type: format!("{:?}", tx.transaction_type),
                amount: tx.amount,
                status: format!("{:?}", tx.status),
                tx_signature: tx.tx_signature,
                created_at: tx.created_at,
            }).collect();
            return Json(responses);
        }
    }
    Json(vec![])
}

async fn get_pending_transactions(State(state): State<AppState>) -> Json<Vec<TransactionResponse>> {
    match state.transaction_manager.get_pending_transactions(50).await {
        Ok(transactions) => {
            let responses: Vec<TransactionResponse> = transactions.into_iter().map(|tx| TransactionResponse {
                id: tx.id.to_string(),
                vault_id: tx.vault_id.to_string(),
                transaction_type: format!("{:?}", tx.transaction_type),
                amount: tx.amount,
                status: format!("{:?}", tx.status),
                tx_signature: tx.tx_signature,
                created_at: tx.created_at,
            }).collect();
            Json(responses)
        }
        Err(_) => Json(vec![])
    }
}
