// Professional Trading UI - Full Featured
const API_URL = 'http://localhost:8080/api';

const state = {
    connected: false,
    wallet: null,
    price: 1250000,
    change: 12.5,
    tvl: 0,
    available: 450000,
    locked: 800000,
    equity: 1250000,
    currentTimeframe: '15m',
    currentPage: 'trade',
    tradingMode: 'spot', // 'spot' or 'margin'
    leverage: 1,
    positions: [],
    markets: [
        // DeFi Tokens
        { pair: 'VAULT/USDT', price: 1250000, change: 12.5, volume: 45200000, high: 1285000, low: 1195000, category: 'defi' },
        { pair: 'UNI/USDT', price: 6.45, change: 3.21, volume: 85000000, high: 6.78, low: 6.12, category: 'defi' },
        { pair: 'AAVE/USDT', price: 95.30, change: 5.67, volume: 42000000, high: 98.50, low: 89.20, category: 'defi' },
        { pair: 'LINK/USDT', price: 14.85, change: 2.45, volume: 125000000, high: 15.20, low: 14.30, category: 'defi' },
        { pair: 'MKR/USDT', price: 1580, change: 4.12, volume: 28000000, high: 1620, low: 1510, category: 'defi' },
        { pair: 'CRV/USDT', price: 0.85, change: -1.23, volume: 35000000, high: 0.89, low: 0.82, category: 'defi' },
        { pair: 'SUSHI/USDT', price: 1.25, change: 1.89, volume: 22000000, high: 1.32, low: 1.18, category: 'defi' },

        // Layer 1 Blockchains
        { pair: 'SOL/USDT', price: 98.45, change: 2.34, volume: 125000000, high: 102.50, low: 95.20, category: 'layer1' },
        { pair: 'BTC/USDT', price: 43250, change: 1.12, volume: 2500000000, high: 44100, low: 42800, category: 'layer1' },
        { pair: 'ETH/USDT', price: 2245, change: -0.45, volume: 850000000, high: 2298, low: 2210, category: 'layer1' },
        { pair: 'BNB/USDT', price: 315.80, change: 3.45, volume: 420000000, high: 325.00, low: 305.50, category: 'layer1' },
        { pair: 'ADA/USDT', price: 0.52, change: 1.98, volume: 180000000, high: 0.54, low: 0.50, category: 'layer1' },
        { pair: 'AVAX/USDT', price: 36.75, change: 4.56, volume: 95000000, high: 38.20, low: 34.90, category: 'layer1' },
        { pair: 'DOT/USDT', price: 7.25, change: 2.15, volume: 72000000, high: 7.50, low: 6.95, category: 'layer1' },
        { pair: 'ATOM/USDT', price: 10.45, change: 3.78, volume: 58000000, high: 10.85, low: 9.95, category: 'layer1' },

        // Layer 2 & Scaling
        { pair: 'MATIC/USDT', price: 0.88, change: 2.67, volume: 145000000, high: 0.92, low: 0.84, category: 'layer2' },
        { pair: 'ARB/USDT', price: 1.35, change: 5.23, volume: 68000000, high: 1.42, low: 1.25, category: 'layer2' },
        { pair: 'OP/USDT', price: 2.15, change: 3.89, volume: 52000000, high: 2.25, low: 2.05, category: 'layer2' },

        // Meme & Community
        { pair: 'DOGE/USDT', price: 0.085, change: 8.45, volume: 320000000, high: 0.092, low: 0.078, category: 'meme' },
        { pair: 'SHIB/USDT', price: 0.00001025, change: 12.34, volume: 280000000, high: 0.00001150, low: 0.00000950, category: 'meme' },
        { pair: 'PEPE/USDT', price: 0.00000125, change: 15.67, volume: 195000000, high: 0.00000145, low: 0.00000110, category: 'meme' },

        // Stablecoins & Others
        { pair: 'XRP/USDT', price: 0.58, change: 1.45, volume: 425000000, high: 0.60, low: 0.56, category: 'payment' },
        { pair: 'LTC/USDT', price: 72.50, change: 2.12, volume: 185000000, high: 75.00, low: 70.20, category: 'payment' },
        { pair: 'APT/USDT', price: 8.95, change: 6.78, volume: 78000000, high: 9.45, low: 8.35, category: 'layer1' },
        { pair: 'SUI/USDT', price: 1.15, change: 9.23, volume: 92000000, high: 1.25, low: 1.05, category: 'layer1' }
    ],
    currentPair: 'VAULT/USDT',
    marketFilter: 'all'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initChart();
    initOrderBook();
    initRecentTrades();
    setupEventListeners();
    setupNavigation();
    fetchData();
    startRealTime();
});

// Navigation
function setupNavigation() {
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.target.textContent.toLowerCase();
            switchPage(page);
        });
    });
}

function switchPage(page) {
    state.currentPage = page;
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    document.querySelector(`.nav-links a[href="#"]:nth-child(${page === 'trade' ? 1 : page === 'markets' ? 2 : 3})`).classList.add('active');

    const main = document.querySelector('.main');

    if (page === 'markets') {
        showMarketsPage();
    } else if (page === 'portfolio') {
        showPortfolioPage();
    } else {
        showTradePage();
    }
}

function showTradePage() {
    document.querySelector('.main').innerHTML = `
        <div class="left">
            <div class="chart-panel">
                <div class="chart-header">
                    <div class="pair-info">
                        <h2>${state.currentPair}</h2>
                        <div class="price-info">
                            <span class="price" id="price">$${state.price.toLocaleString()}</span>
                            <span class="change ${state.change >= 0 ? 'up' : 'down'}" id="change">${state.change >= 0 ? '+' : ''}${state.change}%</span>
                        </div>
                    </div>
                    <div class="timeframes">
                        <button>1m</button><button>5m</button><button class="active">15m</button>
                        <button>1H</button><button>4H</button><button>1D</button>
                    </div>
                </div>
                <canvas id="chart"></canvas>
                <div class="stats">
                    <div><span>24h High</span><span>$1,285,000</span></div>
                    <div><span>24h Low</span><span>$1,195,000</span></div>
                    <div><span>24h Vol</span><span>$45.2M</span></div>
                </div>
            </div>
            <div class="orderbook">
                <h3>Order Book</h3>
                <div class="ob-header"><span>Price</span><span>Amount</span><span>Total</span></div>
                <div class="asks" id="asks"></div>
                <div class="spread"><span id="spreadPrice">$${state.price.toLocaleString()}</span><span>0.01%</span></div>
                <div class="bids" id="bids"></div>
            </div>
        </div>
        <div class="center">
            <div class="trade-form">
                <div class="tabs">
                    <button class="${state.tradingMode === 'spot' ? 'active' : ''}" data-mode="spot">Spot</button>
                    <button class="${state.tradingMode === 'margin' ? 'active' : ''}" data-mode="margin">Margin</button>
                </div>
                <div class="types">
                    <button class="active">Limit</button>
                    <button>Market</button>
                    <button>Stop</button>
                </div>
                ${state.tradingMode === 'margin' ? `
                <div class="leverage-control">
                    <label>Leverage: <span id="leverageValue">${state.leverage}x</span></label>
                    <input type="range" id="leverageSlider" min="1" max="10" value="${state.leverage}" step="1">
                    <div class="leverage-marks">
                        <span>1x</span><span>5x</span><span>10x</span>
                    </div>
                </div>
                ` : ''}
                <div class="balance">Available: <span id="avail">$${state.available.toLocaleString()}</span></div>
                <div class="form">
                    <div class="group">
                        <label>Price</label>
                        <input type="number" id="priceInput" value="${state.price}">
                        <span>USDT</span>
                    </div>
                    <div class="group">
                        <label>Amount</label>
                        <input type="number" id="amountInput">
                        <span>VAULT</span>
                    </div>
                    <div class="pct">
                        <button data-pct="25">25%</button>
                        <button data-pct="50">50%</button>
                        <button data-pct="75">75%</button>
                        <button data-pct="100">100%</button>
                    </div>
                    <div class="group">
                        <label>Total</label>
                        <input type="number" id="totalInput" readonly>
                        <span>USDT</span>
                    </div>
                    <div class="actions">
                        <button class="buy" id="buyBtn">Buy VAULT</button>
                        <button class="sell" id="sellBtn">Sell VAULT</button>
                    </div>
                </div>
            </div>
            <div class="trades">
                <h3>Recent Trades</h3>
                <div class="trades-header"><span>Price</span><span>Amount</span><span>Time</span></div>
                <div id="tradesList"></div>
            </div>
        </div>
        <div class="right">
            <div class="portfolio">
                <div class="port-header"><h3>Portfolio</h3><button id="refresh">↻</button></div>
                <div class="port-stats">
                    <div><span>Total Equity</span><span class="big" id="equity">$${state.equity.toLocaleString()}</span></div>
                    <div><span>Available</span><span id="portAvail">$${state.available.toLocaleString()}</span></div>
                    <div><span>In Positions</span><span id="portLocked">$${state.locked.toLocaleString()}</span></div>
                    <div><span>24h P&L</span><span class="up" id="pnl">+$${Math.floor(state.equity * 0.125).toLocaleString()} (+12.5%)</span></div>
                </div>
            </div>
            <div class="positions">
                <h3>Open Positions <span id="posCount">${state.positions.length}</span></h3>
                <div id="posList">${state.positions.length === 0 ? '<div class="empty">No open positions</div>' : ''}</div>
            </div>
            <div class="history">
                <h3>Recent Activity</h3>
                <div id="histList"></div>
            </div>
        </div>
    `;

    initChart();
    initOrderBook();
    initRecentTrades();
    setupEventListeners();
}

function showMarketsPage() {
    document.querySelector('.main').innerHTML = `
        <div class="markets-page">
            <div class="markets-header">
                <h2>Markets</h2>
                <div class="market-filters">
                    <button class="filter-btn ${state.marketFilter === 'all' ? 'active' : ''}" data-filter="all">All</button>
                    <button class="filter-btn ${state.marketFilter === 'defi' ? 'active' : ''}" data-filter="defi">DeFi</button>
                    <button class="filter-btn ${state.marketFilter === 'layer1' ? 'active' : ''}" data-filter="layer1">Layer 1</button>
                    <button class="filter-btn ${state.marketFilter === 'layer2' ? 'active' : ''}" data-filter="layer2">Layer 2</button>
                    <button class="filter-btn ${state.marketFilter === 'meme' ? 'active' : ''}" data-filter="meme">Meme</button>
                    <button class="filter-btn ${state.marketFilter === 'favorites' ? 'active' : ''}" data-filter="favorites">⭐ Favorites</button>
                </div>
            </div>
            <div class="markets-table">
                <div class="markets-table-header">
                    <span>Pair</span>
                    <span>Price</span>
                    <span>24h Change</span>
                    <span>24h High</span>
                    <span>24h Low</span>
                    <span>24h Volume</span>
                    <span>Action</span>
                </div>
                <div class="markets-list" id="marketsList"></div>
            </div>
        </div>
    `;

    // Add filter button listeners
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            state.marketFilter = e.target.dataset.filter;
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            updateMarketsList();
        });
    });

    updateMarketsList();
}

function updateMarketsList() {
    const list = document.getElementById('marketsList');
    if (!list) return;

    let filteredMarkets = state.markets;
    if (state.marketFilter !== 'all' && state.marketFilter !== 'favorites') {
        filteredMarkets = state.markets.filter(m => m.category === state.marketFilter);
    } else if (state.marketFilter === 'favorites') {
        filteredMarkets = state.markets.filter(m => m.pair === 'VAULT/USDT' || m.pair === 'BTC/USDT' || m.pair === 'ETH/USDT');
    }

    list.innerHTML = filteredMarkets.map(market => `
        <div class="market-row" data-pair="${market.pair}">
            <span class="market-pair">${market.pair}</span>
            <span class="market-price">$${market.price.toLocaleString()}</span>
            <span class="market-change ${market.change >= 0 ? 'up' : 'down'}">${market.change >= 0 ? '+' : ''}${market.change}%</span>
            <span>$${market.high.toLocaleString()}</span>
            <span>$${market.low.toLocaleString()}</span>
            <span>$${(market.volume / 1000000).toFixed(2)}M</span>
            <button class="trade-btn" onclick="tradePair('${market.pair}')">Trade</button>
        </div>
    `).join('');
}

function tradePair(pair) {
    state.currentPair = pair;
    const market = state.markets.find(m => m.pair === pair);
    if (market) {
        state.price = market.price;
        state.change = market.change;
    }
    switchPage('trade');
}

function showPortfolioPage() {
    const totalPnl = state.positions.reduce((sum, pos) => sum + pos.pnl, 0);
    const totalValue = state.positions.reduce((sum, pos) => sum + pos.value, 0);

    document.querySelector('.main').innerHTML = `
        <div class="portfolio-page">
            <div class="portfolio-overview">
                <div class="overview-card">
                    <h3>Total Portfolio Value</h3>
                    <div class="big-value">$${state.equity.toLocaleString()}</div>
                    <div class="value-change ${state.change >= 0 ? 'up' : 'down'}">
                        ${state.change >= 0 ? '+' : ''}$${Math.floor(state.equity * state.change / 100).toLocaleString()} (${state.change >= 0 ? '+' : ''}${state.change}%)
                    </div>
                </div>
                <div class="overview-card">
                    <h3>Available Balance</h3>
                    <div class="big-value">$${state.available.toLocaleString()}</div>
                    <div class="value-label">Ready to trade</div>
                </div>
                <div class="overview-card">
                    <h3>In Positions</h3>
                    <div class="big-value">$${state.locked.toLocaleString()}</div>
                    <div class="value-label">${state.positions.length} open positions</div>
                </div>
                <div class="overview-card">
                    <h3>Total P&L (24h)</h3>
                    <div class="big-value ${totalPnl >= 0 ? 'up' : 'down'}">
                        ${totalPnl >= 0 ? '+' : ''}$${Math.floor(state.equity * 0.125).toLocaleString()}
                    </div>
                    <div class="value-change ${state.change >= 0 ? 'up' : 'down'}">
                        ${state.change >= 0 ? '+' : ''}${state.change}%
                    </div>
                </div>
            </div>
            
            <div class="positions-section">
                <h3>Open Positions</h3>
                <div class="positions-table">
                    <div class="positions-header">
                        <span>Pair</span>
                        <span>Side</span>
                        <span>Size</span>
                        <span>Entry Price</span>
                        <span>Current Price</span>
                        <span>P&L</span>
                        <span>Action</span>
                    </div>
                    <div id="positionsTableBody">
                        ${state.positions.length === 0 ? '<div class="empty-positions">No open positions</div>' : ''}
                    </div>
                </div>
            </div>
        </div>
    `;

    if (state.positions.length > 0) {
        updatePositionsTable();
    }
}

function updatePositionsTable() {
    const tbody = document.getElementById('positionsTableBody');
    if (!tbody || state.positions.length === 0) return;

    tbody.innerHTML = state.positions.map(pos => `
        <div class="position-row">
            <span>${pos.pair}</span>
            <span class="${pos.side === 'long' ? 'up' : 'down'}">${pos.side.toUpperCase()}</span>
            <span>${pos.size}</span>
            <span>$${pos.entryPrice.toLocaleString()}</span>
            <span>$${pos.currentPrice.toLocaleString()}</span>
            <span class="${pos.pnl >= 0 ? 'up' : 'down'}">${pos.pnl >= 0 ? '+' : ''}$${pos.pnl.toLocaleString()}</span>
            <button class="close-btn" onclick="closePosition('${pos.id}')">Close</button>
        </div>
    `).join('');
}

function closePosition(id) {
    state.positions = state.positions.filter(p => p.id !== id);
    showToast('Position Closed', 'Position closed successfully', 'success');
    if (state.currentPage === 'portfolio') {
        showPortfolioPage();
    }
}

function initPortfolioChart() {
    const ctx = document.getElementById('portfolioChart');
    if (!ctx) {
        console.error('Portfolio chart canvas not found');
        return;
    }

    const data = generatePortfolioData();

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Portfolio Value',
                data: data.values,
                borderColor: '#0ECB81',
                backgroundColor: 'rgba(14, 203, 129, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: '#0ECB81',
                pointBorderColor: '#0B0E11',
                pointBorderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: '#2B3139',
                    titleColor: '#EAECEF',
                    bodyColor: '#EAECEF',
                    borderColor: '#0ECB81',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: (context) => 'Value: $' + context.parsed.y.toLocaleString()
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: '#2B3139',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#848E9C',
                        font: { size: 11 },
                        callback: v => '$' + (v / 1000).toFixed(0) + 'K'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#848E9C',
                        font: { size: 10 },
                        maxTicksLimit: 8
                    }
                }
            },
            interaction: {
                mode: 'index',
                intersect: false
            }
        }
    });
}

function generatePortfolioData() {
    const labels = [];
    const values = [];

    // Use current equity as the end point
    const endValue = state.equity;
    const startValue = endValue * 0.88; // Start at 88% of current value
    const days = 30;

    for (let i = 0; i <= days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (days - i));
        labels.push((date.getMonth() + 1) + '/' + date.getDate());

        // Create smooth upward curve
        const progress = i / days;

        // Use easing function for smooth growth
        const easedProgress = progress * progress * (3 - 2 * progress); // Smoothstep
        const baseValue = startValue + (endValue - startValue) * easedProgress;

        // Add small controlled volatility (±1%)
        const volatility = baseValue * 0.01 * Math.sin(i * 0.5) * Math.random();
        const value = baseValue + volatility;

        // Ensure value stays within bounds
        const boundedValue = Math.max(startValue, Math.min(endValue * 1.02, value));
        values.push(boundedValue);
    }

    return { labels, values };
}

// Event Listeners
function setupEventListeners() {
    const walletBtn = document.getElementById('walletBtn');
    const buyBtn = document.getElementById('buyBtn');
    const sellBtn = document.getElementById('sellBtn');
    const refresh = document.getElementById('refresh');

    if (walletBtn) walletBtn.addEventListener('click', toggleWallet);
    if (buyBtn) buyBtn.addEventListener('click', () => executeTrade('buy'));
    if (sellBtn) sellBtn.addEventListener('click', () => executeTrade('sell'));
    if (refresh) refresh.addEventListener('click', fetchData);

    // Trading mode tabs
    document.querySelectorAll('.tabs button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            state.tradingMode = e.target.dataset.mode;
            showTradePage();
        });
    });

    // Leverage slider
    const leverageSlider = document.getElementById('leverageSlider');
    if (leverageSlider) {
        leverageSlider.addEventListener('input', (e) => {
            state.leverage = parseInt(e.target.value);
            document.getElementById('leverageValue').textContent = state.leverage + 'x';
        });
    }

    // Timeframe buttons
    document.querySelectorAll('.timeframes button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.timeframes button').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.currentTimeframe = e.target.textContent;
            updateChart();
        });
    });

    // Percentage buttons
    document.querySelectorAll('.pct button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const pct = parseInt(e.target.dataset.pct);
            const available = state.available * (state.tradingMode === 'margin' ? state.leverage : 1);
            const price = parseFloat(document.getElementById('priceInput').value) || state.price;
            const amount = (available * pct / 100) / price;
            document.getElementById('amountInput').value = amount.toFixed(4);
            updateTotal();
        });
    });

    // Auto-calculate total
    const priceInput = document.getElementById('priceInput');
    const amountInput = document.getElementById('amountInput');
    if (priceInput) priceInput.addEventListener('input', updateTotal);
    if (amountInput) amountInput.addEventListener('input', updateTotal);
}

function updateTotal() {
    const price = parseFloat(document.getElementById('priceInput')?.value) || 0;
    const amount = parseFloat(document.getElementById('amountInput')?.value) || 0;
    const totalInput = document.getElementById('totalInput');
    if (totalInput) {
        totalInput.value = (price * amount).toFixed(2);
    }
}

// Wallet
function toggleWallet() {
    const btn = document.getElementById('walletBtn');
    if (state.connected) {
        state.connected = false;
        state.wallet = null;
        btn.textContent = 'Connect Wallet';
        showToast('Disconnected', 'Wallet disconnected', 'info');
    } else {
        state.connected = true;
        state.wallet = '7xKX...9mPq';
        btn.textContent = state.wallet;
        showToast('Connected', 'Wallet connected successfully', 'success');
    }
}

// Fetch Data
async function fetchData() {
    try {
        const stats = await fetch(`${API_URL}/stats`).then(r => r.json());
        state.tvl = stats.total_value_locked;
        state.equity = stats.total_value_locked;
        state.available = Math.floor(stats.total_value_locked * 0.36);
        state.locked = Math.floor(stats.total_value_locked * 0.64);
        updateUI();
    } catch (e) {
        console.log('Using mock data');
        updateUI();
    }
}

function updateUI() {
    const priceEl = document.getElementById('price');
    const changeEl = document.getElementById('change');
    const equityEl = document.getElementById('equity');
    const availEl = document.getElementById('avail');
    const portAvailEl = document.getElementById('portAvail');
    const portLockedEl = document.getElementById('portLocked');
    const pnlEl = document.getElementById('pnl');
    const spreadPriceEl = document.getElementById('spreadPrice');

    if (priceEl) priceEl.textContent = '$' + state.price.toLocaleString();
    if (changeEl) {
        changeEl.textContent = (state.change >= 0 ? '+' : '') + state.change + '%';
        changeEl.className = 'change ' + (state.change >= 0 ? 'up' : 'down');
    }
    if (equityEl) equityEl.textContent = '$' + state.equity.toLocaleString();
    if (availEl) availEl.textContent = '$' + state.available.toLocaleString();
    if (portAvailEl) portAvailEl.textContent = '$' + state.available.toLocaleString();
    if (portLockedEl) portLockedEl.textContent = '$' + state.locked.toLocaleString();
    if (pnlEl) pnlEl.textContent = '+$' + Math.floor(state.equity * 0.125).toLocaleString() + ' (+12.5%)';
    if (spreadPriceEl) spreadPriceEl.textContent = '$' + state.price.toLocaleString();
}

// Chart (same as before)
let chart;
function initChart() {
    const ctx = document.getElementById('chart');
    if (!ctx) return;

    const data = generateChartData(state.currentTimeframe);

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Price',
                data: data.prices,
                borderColor: '#0ECB81',
                backgroundColor: 'rgba(14, 203, 129, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: '#2B3139',
                    titleColor: '#EAECEF',
                    bodyColor: '#EAECEF',
                    borderColor: '#2B3139',
                    borderWidth: 1,
                    callbacks: {
                        label: (context) => '$' + context.parsed.y.toLocaleString()
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: '#2B3139', drawBorder: false },
                    ticks: {
                        color: '#848E9C',
                        font: { size: 10 },
                        maxTicksLimit: 12
                    }
                },
                y: {
                    position: 'right',
                    grid: { color: '#2B3139', drawBorder: false },
                    ticks: {
                        color: '#848E9C',
                        font: { size: 10 },
                        callback: v => '$' + (v / 1000) + 'K'
                    }
                }
            },
            interaction: {
                mode: 'index',
                intersect: false
            }
        }
    });
}

function updateChart() {
    if (!chart) return;
    const data = generateChartData(state.currentTimeframe);
    chart.data.labels = data.labels;
    chart.data.datasets[0].data = data.prices;
    chart.update('none');
}

function generateChartData(timeframe) {
    const labels = [];
    const prices = [];

    const configs = {
        '1m': { points: 60, interval: 60000, format: 'time' },
        '5m': { points: 60, interval: 5 * 60000, format: 'time' },
        '15m': { points: 60, interval: 15 * 60000, format: 'time' },
        '1H': { points: 48, interval: 60 * 60000, format: 'time' },
        '4H': { points: 42, interval: 4 * 60 * 60000, format: 'datetime' },
        '1D': { points: 30, interval: 24 * 60 * 60000, format: 'date' }
    };

    const config = configs[timeframe] || configs['15m'];
    const now = Date.now();
    let price = state.price;

    // Gentle, constant movement - smooth waves
    const baseVolatility = {
        '1m': 2000,       // ±$2,000 per minute
        '5m': 5000,       // ±$5,000 per 5 min
        '15m': 8000,      // ±$8,000 per 15 min
        '1H': 15000,      // ±$15,000 per hour
        '4H': 25000,      // ±$25,000 per 4 hours
        '1D': 40000       // ±$40,000 per day
    };

    const baseVol = baseVolatility[timeframe] || 8000;

    for (let i = config.points; i >= 0; i--) {
        const time = new Date(now - i * config.interval);

        let label;
        if (config.format === 'time') {
            label = time.getHours() + ':' + String(time.getMinutes()).padStart(2, '0');
        } else if (config.format === 'datetime') {
            label = (time.getMonth() + 1) + '/' + time.getDate() + ' ' + time.getHours() + ':00';
        } else {
            label = (time.getMonth() + 1) + '/' + time.getDate();
        }

        labels.push(label);

        // Smooth, constant wave movement
        const wave1 = Math.sin(i / config.points * Math.PI * 2) * baseVol * 0.8;
        const wave2 = Math.cos(i / config.points * Math.PI * 1.5) * baseVol * 0.5;
        const wave3 = Math.sin(i / config.points * Math.PI * 3) * baseVol * 0.3;

        // Small random noise for realism
        const noise = (Math.random() - 0.5) * baseVol * 0.2;

        // Gentle trend
        const trend = Math.sin(i / config.points * Math.PI) * baseVol * 0.6;

        // Combine for smooth, constant movement
        const totalChange = wave1 + wave2 + wave3 + noise + trend;
        price += totalChange;

        // Keep within reasonable bounds (90% to 110% of base)
        const minPrice = state.price * 0.9;
        const maxPrice = state.price * 1.1;
        price = Math.max(minPrice, Math.min(maxPrice, price));

        prices.push(price);
    }

    return { labels, prices };
}

// Order Book
function initOrderBook() {
    updateOrderBook();
}

function updateOrderBook() {
    const asks = document.getElementById('asks');
    const bids = document.getElementById('bids');

    if (!asks || !bids) return;

    asks.innerHTML = '';
    bids.innerHTML = '';

    for (let i = 10; i > 0; i--) {
        const price = state.price + (i * 100);
        const amount = (Math.random() * 5).toFixed(4);
        const total = (price * amount).toFixed(0);

        const row = document.createElement('div');
        row.className = 'ob-row ask';
        row.innerHTML = `
            <span>${price.toLocaleString()}</span>
            <span>${amount}</span>
            <span>${parseInt(total).toLocaleString()}</span>
        `;
        asks.appendChild(row);
    }

    for (let i = 1; i <= 10; i++) {
        const price = state.price - (i * 100);
        const amount = (Math.random() * 5).toFixed(4);
        const total = (price * amount).toFixed(0);

        const row = document.createElement('div');
        row.className = 'ob-row bid';
        row.innerHTML = `
            <span>${price.toLocaleString()}</span>
            <span>${amount}</span>
            <span>${parseInt(total).toLocaleString()}</span>
        `;
        bids.appendChild(row);
    }
}

// Recent Trades
function initRecentTrades() {
    updateRecentTrades();
}

function updateRecentTrades() {
    const list = document.getElementById('tradesList');
    if (!list) return;

    list.innerHTML = '';

    for (let i = 0; i < 20; i++) {
        const isBuy = Math.random() > 0.5;
        const price = state.price + (Math.random() - 0.5) * 1000;
        const amount = (Math.random() * 2).toFixed(4);
        const time = new Date(Date.now() - i * 30000);

        const row = document.createElement('div');
        row.className = 'trade-row';
        row.innerHTML = `
            <span class="${isBuy ? 'up' : 'down'}">${price.toLocaleString()}</span>
            <span>${amount}</span>
            <span>${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}:${String(time.getSeconds()).padStart(2, '0')}</span>
        `;
        list.appendChild(row);
    }
}

// Trade Execution
function executeTrade(side) {
    if (!state.connected) {
        showToast('Error', 'Please connect wallet first', 'error');
        return;
    }

    const price = parseFloat(document.getElementById('priceInput')?.value);
    const amount = parseFloat(document.getElementById('amountInput')?.value);

    if (!price || !amount) {
        showToast('Error', 'Please enter price and amount', 'error');
        return;
    }

    showLoading(true);

    setTimeout(() => {
        // Add position if margin trading
        if (state.tradingMode === 'margin') {
            const position = {
                id: Date.now().toString(),
                pair: state.currentPair,
                side: side === 'buy' ? 'long' : 'short',
                size: amount,
                entryPrice: price,
                currentPrice: price,
                pnl: 0,
                value: price * amount * state.leverage
            };
            state.positions.push(position);
        }

        showLoading(false);
        showToast('Success', `${side.toUpperCase()} order placed successfully`, 'success');

        addToHistory(side, amount, price);

        document.getElementById('amountInput').value = '';
        document.getElementById('totalInput').value = '';
    }, 1500);
}

function addToHistory(type, amount, price) {
    const list = document.getElementById('histList');
    if (!list) return;

    const item = document.createElement('div');
    item.className = 'hist-item';
    item.innerHTML = `
        <div>
            <div class="type ${type === 'buy' ? 'up' : 'down'}">${type.toUpperCase()}</div>
            <div class="amount">${amount.toFixed(4)} VAULT</div>
        </div>
        <div>
            <div>$${(price * amount).toLocaleString()}</div>
            <div class="amount">Just now</div>
        </div>
    `;
    list.prepend(item);

    if (list.children.length > 10) {
        list.removeChild(list.lastChild);
    }
}

// Real-time Updates - Smooth & Constant Movement
function startRealTime() {
    setInterval(() => {
        // Gentle, constant price changes - always moving
        const smoothChange = (Math.random() - 0.5) * 3000; // ±$1,500 base
        const waveComponent = Math.sin(Date.now() / 10000) * 2000; // Smooth wave

        state.price += smoothChange + waveComponent;

        // Tight bounds for smooth movement (95% to 105%)
        state.price = Math.max(1187500, Math.min(1312500, state.price));

        // Calculate change percentage
        state.change = ((state.price - 1250000) / 1250000 * 100);

        // Update market prices with gentle, constant movement
        state.markets.forEach(market => {
            let volatilityFactor;

            if (market.category === 'meme') {
                volatilityFactor = 0.015; // Meme: ±1.5%
            } else if (market.category === 'defi') {
                volatilityFactor = 0.01; // DeFi: ±1%
            } else if (market.category === 'layer2') {
                volatilityFactor = 0.008; // Layer2: ±0.8%
            } else {
                volatilityFactor = 0.006; // Others: ±0.6%
            }

            const smoothMove = (Math.random() - 0.5) * market.price * volatilityFactor * 2;
            const wave = Math.sin(Date.now() / 15000 + market.price) * market.price * volatilityFactor * 0.5;

            market.price += smoothMove + wave;

            // Tight bounds per coin (95% to 105%)
            const minBound = market.high * 0.95;
            const maxBound = market.high * 1.05;
            market.price = Math.max(minBound, Math.min(maxBound, market.price));
            market.change = ((market.price - market.high * 0.95) / (market.high * 0.95) * 100);
        });

        // Update positions with current prices
        state.positions.forEach(pos => {
            pos.currentPrice = state.price;
            const priceDiff = pos.currentPrice - pos.entryPrice;
            pos.pnl = priceDiff * pos.size * (pos.side === 'long' ? 1 : -1);
        });

        updateUI();
        updateOrderBook();

        // Update chart in real-time
        if (chart && state.currentPage === 'trade') {
            updateChart();
        }

        if (state.currentPage === 'markets') {
            updateMarketsList();
        } else if (state.currentPage === 'portfolio') {
            updatePositionsTable();
        }

        // Update recent trades
        const list = document.getElementById('tradesList');
        if (list && list.children.length > 0) {
            list.removeChild(list.lastChild);
        }
        const isBuy = Math.random() > 0.5;
        const row = document.createElement('div');
        row.className = 'trade-row';
        const now = new Date();
        if (list) {
            row.innerHTML = `
                <span class="${isBuy ? 'up' : 'down'}">${state.price.toLocaleString()}</span>
                <span>${(Math.random() * 2).toFixed(4)}</span>
                <span>${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}</span>
            `;
            list.prepend(row);
        }
    }, 3000); // Update every 3 seconds - smooth pace

    setInterval(fetchData, 10000);
}

// UI Helpers
function showToast(title, message, type) {
    const toast = document.getElementById('toast');
    const icon = toast.querySelector('.toast-icon');
    const titleEl = toast.querySelector('.toast-title');
    const msgEl = toast.querySelector('.toast-msg');

    const colors = {
        success: '#0ECB81',
        error: '#F6465D',
        info: '#3861FB'
    };

    icon.style.background = colors[type] || colors.info;
    titleEl.textContent = title;
    msgEl.textContent = message;

    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function showLoading(show) {
    document.getElementById('loading').classList.toggle('show', show);
}

console.log('%c🚀 Vault Pro Trading Platform', 'color: #F0B90B; font-size: 20px; font-weight: bold;');
console.log('%c✅ Markets, Portfolio & Margin Trading Active', 'color: #0ECB81; font-size: 12px;');

// Modal Functions
function openWalletModal() {
    document.getElementById('walletModal').classList.add('show');
}

function closeWalletModal() {
    document.getElementById('walletModal').classList.remove('show');
}

function connectWallet(walletType) {
    closeWalletModal();
    showLoading(true);

    setTimeout(() => {
        state.connected = true;
        state.wallet = '7xKX...9mPq';
        document.getElementById('walletBtn').textContent = state.wallet;
        showLoading(false);
        showToast('Connected', `${walletType.charAt(0).toUpperCase() + walletType.slice(1)} wallet connected successfully`, 'success');
    }, 1500);
}

function openWithdrawModal(amount, price) {
    const modal = document.getElementById('withdrawModal');
    const value = amount * price;

    document.getElementById('withdrawAmount').textContent = amount.toFixed(4) + ' VAULT';
    document.getElementById('withdrawValue').textContent = '$' + value.toLocaleString();
    document.getElementById('withdrawReceive').textContent = amount.toFixed(4) + ' VAULT';

    modal.classList.add('show');
}

function closeWithdrawModal() {
    document.getElementById('withdrawModal').classList.remove('show');
}

function confirmWithdraw() {
    closeWithdrawModal();
    showLoading(true);

    setTimeout(() => {
        showLoading(false);
        showToast('Success', 'Withdrawal processed successfully', 'success');
    }, 2000);
}

// Update wallet button click to show modal
const originalToggleWallet = toggleWallet;
toggleWallet = function () {
    if (state.connected) {
        originalToggleWallet();
    } else {
        openWalletModal();
    }
};

// Logout functionality
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            // Clear state
            state.connected = false;
            state.wallet = null;
            state.positions = [];
            
            // Redirect to login page
            window.location.href = 'login.html';
        });
    }
});
