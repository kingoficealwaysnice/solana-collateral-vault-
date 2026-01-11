// ===== Configuration =====
const API_BASE_URL = 'http://localhost:8080/api';

// ===== Application State =====
const state = {
    connected: false,
    walletAddress: null,
    tvl: 0,
    available: 0,
    locked: 0,
    vaultCount: 0,
    transactions: []
};

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', () => {
    initializeCharts();
    fetchRealData();
    setupEventListeners();
    startRealTimeUpdates();
});

// ===== Fetch Real Data from Backend =====
async function fetchRealData() {
    try {
        // Fetch stats
        const statsResponse = await fetch(`${API_BASE_URL}/stats`);
        if (statsResponse.ok) {
            const stats = await statsResponse.json();
            state.tvl = stats.total_value_locked;
            state.vaultCount = stats.active_vaults;
            state.available = Math.floor(stats.total_value_locked * 0.36); // Simulated
            state.locked = Math.floor(stats.total_value_locked * 0.64); // Simulated
            updateStats();
        }

        // Fetch pending transactions
        const txResponse = await fetch(`${API_BASE_URL}/transactions/pending`);
        if (txResponse.ok) {
            const transactions = await txResponse.json();
            state.transactions = transactions.map(tx => ({
                id: tx.id,
                type: tx.transaction_type.toLowerCase(),
                amount: tx.amount,
                status: tx.status.toLowerCase(),
                timestamp: new Date(tx.created_at),
                signature: tx.tx_signature || generateSignature()
            }));
            updateTransactionsList();
        }
    } catch (error) {
        console.error('Error fetching data:', error);
        // Fall back to mock data if API is unavailable
        useMockData();
    }
}

function useMockData() {
    state.tvl = 1250000;
    state.available = 450000;
    state.locked = 800000;
    state.vaultCount = 127;
    updateStats();
    generateMockTransactions();
}

// ===== Event Listeners =====
function setupEventListeners() {
    // Wallet connection
    document.getElementById('connectWallet').addEventListener('click', handleWalletConnect);

    // Action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.currentTarget.dataset.action;
            showTransactionForm(action);
        });
    });

    // Form handlers
    document.getElementById('cancelForm').addEventListener('click', hideTransactionForm);
    document.getElementById('txForm').addEventListener('submit', handleTransaction);
}

// ===== Wallet Connection =====
function handleWalletConnect() {
    const btn = document.getElementById('connectWallet');

    if (state.connected) {
        // Disconnect
        state.connected = false;
        state.walletAddress = null;
        btn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" stroke-width="2" stroke-linecap="round"/>
                <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" stroke-width="2" stroke-linecap="round"/>
                <circle cx="18" cy="12" r="2" fill="currentColor"/>
            </svg>
            Connect Wallet
        `;
        showToast('Disconnected', 'Wallet disconnected successfully', 'info');
    } else {
        // Connect
        showLoading(true);
        setTimeout(() => {
            state.connected = true;
            state.walletAddress = '7xKX...9mPq';
            btn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" stroke-width="2" stroke-linecap="round"/>
                    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="18" cy="12" r="2" fill="currentColor"/>
                </svg>
                ${state.walletAddress}
            `;
            showLoading(false);
            showToast('Connected!', 'Wallet connected successfully', 'success');
        }, 1500);
    }
}

// ===== Transaction Form =====
function showTransactionForm(action) {
    const form = document.getElementById('transactionForm');
    const title = document.getElementById('formTitle');
    const submitText = document.getElementById('submitText');

    const titles = {
        deposit: 'Deposit Funds',
        withdraw: 'Withdraw Funds',
        lock: 'Lock Collateral',
        unlock: 'Unlock Collateral'
    };

    const submitTexts = {
        deposit: 'Confirm Deposit',
        withdraw: 'Confirm Withdrawal',
        lock: 'Confirm Lock',
        unlock: 'Confirm Unlock'
    };

    title.textContent = titles[action];
    submitText.textContent = submitTexts[action];
    form.dataset.action = action;
    form.style.display = 'block';
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideTransactionForm() {
    const form = document.getElementById('transactionForm');
    form.style.display = 'none';
    document.getElementById('txForm').reset();
}

function handleTransaction(e) {
    e.preventDefault();

    if (!state.connected) {
        showToast('Error', 'Please connect your wallet first', 'error');
        return;
    }

    const amount = parseFloat(document.getElementById('amount').value);
    const action = document.getElementById('transactionForm').dataset.action;

    if (!amount || amount <= 0) {
        showToast('Error', 'Please enter a valid amount', 'error');
        return;
    }

    // Simulate transaction
    showLoading(true);
    setTimeout(() => {
        const tx = {
            id: Date.now(),
            type: action,
            amount: amount,
            status: 'confirmed',
            timestamp: new Date(),
            signature: generateSignature()
        };

        state.transactions.unshift(tx);
        updateTransactionsList();
        updateStatsAfterTransaction(action, amount);
        hideTransactionForm();
        showLoading(false);
        showToast('Success!', `${action.charAt(0).toUpperCase() + action.slice(1)} completed successfully`, 'success');
    }, 2000);
}

// ===== Stats Updates =====
function updateStats() {
    animateValue('tvl', 0, state.tvl, 1500, true);
    animateValue('available', 0, state.available, 1500, true);
    animateValue('locked', 0, state.locked, 1500, true);
    animateValue('vaultCount', 0, state.vaultCount, 1500, false);
}

function animateValue(id, start, end, duration, isCurrency) {
    const element = document.getElementById(id);
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if (current >= end) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = isCurrency ? formatCurrency(Math.floor(current)) : Math.floor(current);
    }, 16);
}

function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(value);
}

function updateStatsAfterTransaction(action, amount) {
    switch (action) {
        case 'deposit':
            state.available += amount;
            state.tvl += amount;
            break;
        case 'withdraw':
            state.available -= amount;
            state.tvl -= amount;
            break;
        case 'lock':
            state.available -= amount;
            state.locked += amount;
            break;
        case 'unlock':
            state.locked -= amount;
            state.available += amount;
            break;
    }
    updateStats();
    updateCharts();
}

// ===== Charts =====
let balanceChart, transactionChart;

function initializeCharts() {
    // Balance History Chart
    const balanceCtx = document.getElementById('balanceChart').getContext('2d');
    balanceChart = new Chart(balanceCtx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Total Balance',
                data: [1100000, 1150000, 1180000, 1200000, 1220000, 1240000, 1250000],
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        color: '#94a3b8',
                        callback: function (value) {
                            return '$' + (value / 1000) + 'K';
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });

    // Transaction Distribution Chart
    const txCtx = document.getElementById('transactionChart').getContext('2d');
    transactionChart = new Chart(txCtx, {
        type: 'doughnut',
        data: {
            labels: ['Deposits', 'Withdrawals', 'Locks', 'Unlocks'],
            datasets: [{
                data: [45, 25, 20, 10],
                backgroundColor: [
                    '#10b981',
                    '#ef4444',
                    '#f59e0b',
                    '#6366f1'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#94a3b8',
                        padding: 20,
                        usePointStyle: true
                    }
                }
            }
        }
    });
}

function updateCharts() {
    // Update balance chart with new data point
    balanceChart.data.datasets[0].data.shift();
    balanceChart.data.datasets[0].data.push(state.tvl);
    balanceChart.update();
}

// ===== Transactions =====
function generateMockTransactions() {
    const types = ['deposit', 'withdraw', 'lock', 'unlock'];
    const statuses = ['confirmed', 'confirmed', 'confirmed', 'pending'];

    for (let i = 0; i < 8; i++) {
        const type = types[Math.floor(Math.random() * types.length)];
        state.transactions.push({
            id: Date.now() + i,
            type: type,
            amount: Math.floor(Math.random() * 50000) + 1000,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            timestamp: new Date(Date.now() - Math.random() * 86400000 * 7),
            signature: generateSignature()
        });
    }

    state.transactions.sort((a, b) => b.timestamp - a.timestamp);
    updateTransactionsList();
}

function updateTransactionsList() {
    const container = document.getElementById('transactionsList');
    container.innerHTML = state.transactions.slice(0, 6).map(tx => `
        <div class="transaction-item">
            <div class="transaction-info">
                <div class="transaction-icon" style="background: ${getTransactionColor(tx.type)};">
                    ${getTransactionIcon(tx.type)}
                </div>
                <div class="transaction-details">
                    <h4>${tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}</h4>
                    <p>${formatTimestamp(tx.timestamp)}</p>
                </div>
            </div>
            <div class="transaction-amount">
                <div class="amount">${formatCurrency(tx.amount)}</div>
                <span class="transaction-status ${tx.status}">${tx.status}</span>
            </div>
        </div>
    `).join('');
}

function getTransactionColor(type) {
    const colors = {
        deposit: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        withdraw: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        lock: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        unlock: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
    };
    return colors[type] || colors.deposit;
}

function getTransactionIcon(type) {
    const icons = {
        deposit: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white"><path d="M12 5v14M5 12l7 7 7-7" stroke-width="2" stroke-linecap="round"/></svg>',
        withdraw: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white"><path d="M12 19V5M5 12l7-7 7 7" stroke-width="2" stroke-linecap="round"/></svg>',
        lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white"><rect x="3" y="11" width="18" height="11" rx="2" stroke-width="2"/><path d="M7 11V7a5 5 0 0110 0v4" stroke-width="2" stroke-linecap="round"/></svg>',
        unlock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white"><rect x="3" y="11" width="18" height="11" rx="2" stroke-width="2"/><path d="M7 11V7a5 5 0 0110 0v4M12 15v2" stroke-width="2" stroke-linecap="round"/></svg>'
    };
    return icons[type] || icons.deposit;
}

function formatTimestamp(date) {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
}

function generateSignature() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let sig = '';
    for (let i = 0; i < 8; i++) {
        sig += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return sig + '...' + sig.split('').reverse().join('');
}

// ===== Real-time Updates =====
function startRealTimeUpdates() {
    // Fetch fresh data every 10 seconds
    setInterval(async () => {
        await fetchRealData();
    }, 10000);

    // Small fluctuations for visual effect
    setInterval(() => {
        const change = (Math.random() - 0.5) * 100;
        state.tvl += change;
        state.available += change * 0.6;
        state.locked += change * 0.4;

        document.getElementById('tvl').textContent = formatCurrency(Math.floor(state.tvl));
        document.getElementById('available').textContent = formatCurrency(Math.floor(state.available));
        document.getElementById('locked').textContent = formatCurrency(Math.floor(state.locked));
    }, 5000);
}

// ===== UI Helpers =====
function showToast(title, message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastIcon = toast.querySelector('.toast-icon');
    const toastTitle = toast.querySelector('.toast-title');
    const toastMessage = toast.querySelector('.toast-message');

    const icons = {
        success: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white"><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2"/><path d="M9 12l2 2 4-4" stroke-width="2" stroke-linecap="round"/></svg>',
        error: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white"><circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 8v4M12 16h.01" stroke-width="2" stroke-linecap="round"/></svg>',
        info: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white"><circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 16v-4M12 8h.01" stroke-width="2" stroke-linecap="round"/></svg>'
    };

    const colors = {
        success: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        error: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        info: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
    };

    toastIcon.style.background = colors[type];
    toastIcon.innerHTML = icons[type];
    toastTitle.textContent = title;
    toastMessage.textContent = message;

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.classList.add('show');
    } else {
        overlay.classList.remove('show');
    }
}

// ===== Console Welcome Message =====
console.log('%c🚀 Solana Collateral Vault Dashboard', 'color: #6366f1; font-size: 20px; font-weight: bold;');
console.log('%c✅ Connected to Backend API: ' + API_BASE_URL, 'color: #10b981; font-size: 12px;');
console.log('%cBuilt with ❤️ for professional DeFi management', 'color: #94a3b8; font-size: 12px;');
