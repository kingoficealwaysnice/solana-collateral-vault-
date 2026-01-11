use collateral_vault_backend::{
    VaultManager, TransactionManager, BalanceTracker,
    error::Result, api,
};
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;
use std::sync::Arc;
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env()
            .unwrap_or_else(|_| "info".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();
    
    info!("🚀 Starting Collateral Vault Backend Service with API");
    
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://localhost/vault_db".to_string());
    
    info!("📊 Connecting to database: {}", database_url);
    
    let pool = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(30))
        .connect(&database_url)
        .await?;
    
    info!("✅ Database connection established");
    
    let vault_manager = Arc::new(VaultManager::new(pool.clone()));
    let transaction_manager = Arc::new(TransactionManager::new(pool.clone()));
    let balance_tracker = Arc::new(BalanceTracker::new(pool.clone(), 3600));
    
    info!("✅ Core services initialized");
    
    // Create API state
    let app_state = api::AppState {
        vault_manager,
        transaction_manager,
        balance_tracker,
    };
    
    // Create router
    let app = api::create_router(app_state);
    
    let addr = std::net::SocketAddr::from(([0, 0, 0, 0], 8080));
    info!("🌐 API server listening on http://{}", addr);
    info!("📡 Endpoints:");
    info!("   GET  /health");
    info!("   GET  /api/stats");
    info!("   GET  /api/vaults");
    info!("   GET  /api/vaults/:user_pubkey");
    info!("   GET  /api/vaults/:user_pubkey/balance");
    info!("   GET  /api/vaults/:user_pubkey/transactions");
    info!("   GET  /api/transactions/pending");
    
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .map_err(|e| collateral_vault_backend::VaultError::NetworkError(format!("Failed to bind: {}", e)))?;
    
    axum::serve(listener, app)
        .await
        .map_err(|e| collateral_vault_backend::VaultError::NetworkError(format!("Server error: {}", e)))?;
    
    Ok(())
}
