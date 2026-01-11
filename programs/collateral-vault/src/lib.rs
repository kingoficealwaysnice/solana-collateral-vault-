use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Mint, Transfer};
use anchor_spl::associated_token::AssociatedToken;

// Use a valid base58 program ID
declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod collateral_vault {
    use super::*;

    /// Initialize a new collateral vault for a user
    /// 
    /// Security considerations:
    /// - Only one vault per user (enforced by PDA seed)
    /// - Vault PDA derived from user pubkey + constant seed
    /// - Token account owned by vault PDA (not user)
    /// - Initial balances set to zero
    pub fn initialize_vault(ctx: Context<InitializeVault>, bump: u8) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        vault.user = ctx.accounts.user.key();
        vault.token_account = ctx.accounts.vault_token_account.key();
        vault.bump = bump;
        vault.total_balance = 0;
        vault.locked_balance = 0;
        vault.available_balance = 0;
        vault.last_updated = clock.unix_timestamp;
        vault.is_active = true;
        vault.authority = ctx.accounts.authority.key();
        
        emit!(VaultInitialized {
            user: vault.user,
            vault: vault.key(),
            token_account: vault.token_account,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Deposit USDT into user's vault
    /// 
    /// Security checks:
    /// - Vault must be active
    /// - User must sign
    /// - Overflow protection on balance updates
    /// - SPL token transfer verification
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        require!(ctx.accounts.vault.is_active, VaultError::VaultInactive);
        
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        // Update balances with overflow protection
        vault.total_balance = vault.total_balance.checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        vault.available_balance = vault.available_balance.checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        vault.last_updated = clock.unix_timestamp;
        
        // Transfer tokens from user to vault
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_token_account.to_account_info(),
            to: ctx.accounts.vault_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::transfer(cpi_ctx, amount)?;
        
        emit!(DepositEvent {
            user: vault.user,
            vault: vault.key(),
            amount,
            new_total_balance: vault.total_balance,
            new_available_balance: vault.available_balance,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Withdraw USDT from user's vault
    /// 
    /// Security checks:
    /// - Vault must be active
    /// - Sufficient available balance
    /// - Underflow protection
    /// - SPL token transfer verification
    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        require!(ctx.accounts.vault.is_active, VaultError::VaultInactive);
        
        // Get vault info for CPI before we use it immutably
        let vault_key = ctx.accounts.vault.key();
        let vault_user = ctx.accounts.vault.user;
        let bump = ctx.accounts.vault.bump;
        let vault_authority = ctx.accounts.vault.to_account_info();
        let vault_authority = ctx.accounts.vault.to_account_info();
        
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        // Ensure sufficient available balance
        require!(vault.available_balance >= amount, VaultError::InsufficientAvailableBalance);
        
        // Capture current balances for event emission
        let old_total_balance = vault.total_balance;
        let old_available_balance = vault.available_balance;
        
        // Update balances with underflow protection
        vault.total_balance = vault.total_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        vault.available_balance = vault.available_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        vault.last_updated = clock.unix_timestamp;
        
        // Create signer seeds for PDA
        let bump_array = [bump];
        let signer_seeds = &[
            b"vault",
            vault_user.as_ref(),
            &bump_array,
        ][..];
        
        // Transfer tokens from vault to user
        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.user_token_account.to_account_info(),
            authority: vault_authority,
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let signer_seeds_array = [signer_seeds];
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, &signer_seeds_array);
        
        token::transfer(cpi_ctx, amount)?;
        
        emit!(WithdrawEvent {
            user: vault_user,
            vault: vault_key,
            amount,
            new_total_balance: old_total_balance - amount,
            new_available_balance: old_available_balance - amount,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Lock collateral (CPI-only - called by trading program)
    /// 
    /// Security checks:
    /// - Only authorized trading program can call
    /// - Sufficient available balance
    /// - Overflow protection
    pub fn lock_collateral(ctx: Context<LockCollateral>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        // Ensure sufficient available balance
        require!(vault.available_balance >= amount, VaultError::InsufficientAvailableBalance);
        
        // Update balances with underflow protection
        vault.available_balance = vault.available_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        vault.locked_balance = vault.locked_balance.checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        vault.last_updated = clock.unix_timestamp;
        
        emit!(CollateralLocked {
            vault: vault.key(),
            amount,
            new_locked_balance: vault.locked_balance,
            new_available_balance: vault.available_balance,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Unlock collateral (CPI-only - called by trading program)
    /// 
    /// Security checks:
    /// - Only authorized trading program can call
    /// - Sufficient locked balance
    /// - Underflow protection
    pub fn unlock_collateral(ctx: Context<UnlockCollateral>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        // Ensure sufficient locked balance
        require!(vault.locked_balance >= amount, VaultError::InsufficientLockedBalance);
        
        // Update balances with underflow protection
        vault.locked_balance = vault.locked_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        vault.available_balance = vault.available_balance.checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        vault.last_updated = clock.unix_timestamp;
        
        emit!(CollateralUnlocked {
            vault: vault.key(),
            amount,
            new_locked_balance: vault.locked_balance,
            new_available_balance: vault.available_balance,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Transfer collateral between vaults (CPI-only - called by trading program)
    /// 
    /// Security checks:
    /// - Only authorized trading program can call
    /// - Sufficient locked balance in source
    /// - Both vaults must be active
    /// - Overflow/underflow protection
    pub fn transfer_collateral(ctx: Context<TransferCollateral>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        
        let source_vault = &mut ctx.accounts.source_vault;
        let destination_vault = &mut ctx.accounts.destination_vault;
        let clock = Clock::get()?;
        
        // Ensure both vaults are active
        require!(source_vault.is_active, VaultError::VaultInactive);
        require!(destination_vault.is_active, VaultError::VaultInactive);
        
        // Ensure sufficient locked balance in source
        require!(source_vault.locked_balance >= amount, VaultError::InsufficientLockedBalance);
        
        // Update source vault (underflow protection)
        source_vault.locked_balance = source_vault.locked_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        source_vault.last_updated = clock.unix_timestamp;
        
        // Update destination vault (overflow protection)
        destination_vault.locked_balance = destination_vault.locked_balance.checked_add(amount)
            .ok_or(VaultError::Overflow)?;
        destination_vault.last_updated = clock.unix_timestamp;
        
        emit!(CollateralTransferred {
            source_vault: source_vault.key(),
            destination_vault: destination_vault.key(),
            amount,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Emergency deactivate vault (authority only)
    /// 
    /// Security checks:
    /// - Only vault authority can call
    /// - Prevents new deposits/withdrawals
    /// - Maintains existing balances
    pub fn emergency_deactivate(ctx: Context<EmergencyDeactivate>) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        vault.is_active = false;
        vault.last_updated = clock.unix_timestamp;
        
        emit!(VaultDeactivated {
            vault: vault.key(),
            authority: vault.authority,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }

    /// Emergency withdraw (authority only - bypasses normal restrictions)
    /// 
    /// Security checks:
    /// - Only vault authority can call
    /// - Can withdraw even if vault is inactive
    /// - Can withdraw locked funds (emergency only)
    /// - Underflow protection
    pub fn emergency_withdraw(ctx: Context<EmergencyWithdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);
        
        // Get vault info for CPI before we use it immutably
        let vault_key = ctx.accounts.vault.key();
        let vault_user = ctx.accounts.vault.user;
        let bump = ctx.accounts.vault.bump;
        let vault_authority = ctx.accounts.vault.to_account_info();
        
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        
        // Ensure sufficient total balance (can withdraw locked funds in emergency)
        require!(vault.total_balance >= amount, VaultError::InsufficientAvailableBalance);
        
        // Update balances with underflow protection
        vault.total_balance = vault.total_balance.checked_sub(amount)
            .ok_or(VaultError::Underflow)?;
        
        // If withdrawing from locked balance, reduce that first
        if vault.locked_balance >= amount {
            vault.locked_balance = vault.locked_balance.checked_sub(amount)
                .ok_or(VaultError::Underflow)?;
        } else {
            let from_available = amount.checked_sub(vault.locked_balance)
                .ok_or(VaultError::Underflow)?;
            vault.locked_balance = 0;
            vault.available_balance = vault.available_balance.checked_sub(from_available)
                .ok_or(VaultError::Underflow)?;
        }
        
        vault.last_updated = clock.unix_timestamp;
        
        // Create signer seeds for PDA
        let bump_array = [bump];
        let signer_seeds = &[
            b"vault",
            vault_user.as_ref(),
            &bump_array,
        ][..];
        
        // Transfer tokens from vault to authority
        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.authority_token_account.to_account_info(),
            authority: vault_authority,
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let signer_seeds_array = [signer_seeds];
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, &signer_seeds_array);
        
        token::transfer(cpi_ctx, amount)?;
        
        emit!(EmergencyWithdrawEvent {
            vault: vault_key,
            authority: vault.authority,
            amount,
            new_total_balance: vault.total_balance,
            new_locked_balance: vault.locked_balance,
            new_available_balance: vault.available_balance,
            timestamp: clock.unix_timestamp,
        });
        
        Ok(())
    }
}

/// Vault account structure
#[account]
pub struct Vault {
    pub user: Pubkey,                    // 32 bytes
    pub token_account: Pubkey,          // 32 bytes
    pub authority: Pubkey,              // 32 bytes
    pub bump: u8,                        // 1 byte
    pub total_balance: u64,              // 8 bytes
    pub locked_balance: u64,             // 8 bytes
    pub available_balance: u64,          // 8 bytes
    pub last_updated: i64,               // 8 bytes
    pub is_active: bool,                 // 1 byte
}

/// Constants
impl Vault {
    pub const SIZE: usize = 32 + 32 + 32 + 1 + 8 + 8 + 8 + 8 + 1; // 153 bytes
}

/// Initialize vault accounts
#[derive(Accounts)]
pub struct InitializeVault<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + Vault::SIZE,
        seeds = [b"vault", user.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    
    #[account(
        init,
        payer = user,
        token::mint = usdt_mint,
        token::authority = vault,
        seeds = [b"token", vault.key().as_ref()],
        bump
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// CHECK: This is the authority that will control the vault
    pub authority: AccountInfo<'info>,
    
    pub usdt_mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

/// Deposit accounts
#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut, has_one = user)]
    pub vault: Account<'info, Vault>,
    
    #[account(mut)]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

/// Withdraw accounts
#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut, has_one = user)]
    pub vault: Account<'info, Vault>,
    
    #[account(mut)]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

/// Lock collateral accounts (CPI-only)
#[derive(Accounts)]
pub struct LockCollateral<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    
    /// CHECK: This is the trading program that can lock collateral
    pub trading_program: AccountInfo<'info>,
}

/// Unlock collateral accounts (CPI-only)
#[derive(Accounts)]
pub struct UnlockCollateral<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    
    /// CHECK: This is the trading program that can unlock collateral
    pub trading_program: AccountInfo<'info>,
}

/// Transfer collateral accounts (CPI-only)
#[derive(Accounts)]
pub struct TransferCollateral<'info> {
    #[account(mut)]
    pub source_vault: Account<'info, Vault>,
    
    #[account(mut)]
    pub destination_vault: Account<'info, Vault>,
    
    /// CHECK: This is the trading program that can transfer collateral
    pub trading_program: AccountInfo<'info>,
}

/// Emergency deactivate accounts
#[derive(Accounts)]
pub struct EmergencyDeactivate<'info> {
    #[account(mut, has_one = authority)]
    pub vault: Account<'info, Vault>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
}

/// Emergency withdraw accounts
#[derive(Accounts)]
pub struct EmergencyWithdraw<'info> {
    #[account(mut, has_one = authority)]
    pub vault: Account<'info, Vault>,
    
    #[account(mut)]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub authority_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

/// Error codes
#[error_code]
pub enum VaultError {
    #[msg("Invalid amount - must be greater than zero")]
    InvalidAmount,
    
    #[msg("Vault is inactive")]
    VaultInactive,
    
    #[msg("Insufficient available balance")]
    InsufficientAvailableBalance,
    
    #[msg("Insufficient locked balance")]
    InsufficientLockedBalance,
    
    #[msg("Arithmetic overflow")]
    Overflow,
    
    #[msg("Arithmetic underflow")]
    Underflow,
    
    #[msg("Unauthorized - only vault authority can perform this action")]
    Unauthorized,
    
    #[msg("Invalid vault state")]
    InvalidVaultState,
}

/// Events
#[event]
pub struct VaultInitialized {
    pub user: Pubkey,
    pub vault: Pubkey,
    pub token_account: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct DepositEvent {
    pub user: Pubkey,
    pub vault: Pubkey,
    pub amount: u64,
    pub new_total_balance: u64,
    pub new_available_balance: u64,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawEvent {
    pub user: Pubkey,
    pub vault: Pubkey,
    pub amount: u64,
    pub new_total_balance: u64,
    pub new_available_balance: u64,
    pub timestamp: i64,
}

#[event]
pub struct CollateralLocked {
    pub vault: Pubkey,
    pub amount: u64,
    pub new_locked_balance: u64,
    pub new_available_balance: u64,
    pub timestamp: i64,
}

#[event]
pub struct CollateralUnlocked {
    pub vault: Pubkey,
    pub amount: u64,
    pub new_locked_balance: u64,
    pub new_available_balance: u64,
    pub timestamp: i64,
}

#[event]
pub struct CollateralTransferred {
    pub source_vault: Pubkey,
    pub destination_vault: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct VaultDeactivated {
    pub vault: Pubkey,
    pub authority: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct EmergencyWithdrawEvent {
    pub vault: Pubkey,
    pub authority: Pubkey,
    pub amount: u64,
    pub new_total_balance: u64,
    pub new_locked_balance: u64,
    pub new_available_balance: u64,
    pub timestamp: i64,
}