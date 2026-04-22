// ═══════════════════════════════════════
// STATE & DATA MANAGEMENT
// ═══════════════════════════════════════
let currentUser = null;

// User-specific data
let members = [];
let expenses = [];
let historyList = [];

let currentSplitType = 'equal';

// API Call Functions
async function apiCall(method, endpoint, body = null) {
  try {
    const options = {
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    const response = await fetch(endpoint, options);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || `API Error: ${response.status}`);
    }
    return data;
  } catch (error) {
    console.error('API Error:', error);
    showToast('❌ Error: ' + error.message);
    throw error;
  }
}

async function loadData(email) {
  try {
    const data = await apiCall('GET', `/api/data/${email}`);
    members = data.members || [];
    expenses = data.expenses || [];
    historyList = data.historyList || [];
  } catch (error) {
    console.error('Error loading data:', error);
    members = [];
    expenses = [];
    historyList = [];
  }
}

async function saveData() {
  if (!currentUser) return;
  try {
    await apiCall('POST', `/api/data/${currentUser.email}`, {
      members, 
      expenses, 
      historyList
    });
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// ═══════════════════════════════════════
// UTILS
// ═══════════════════════════════════════
function fmt(num) { return '₹' + parseFloat(num).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2}); }
function initials(name) { return name.trim().split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2) || '?'; }
function getColors(str) {
  const c = ['#FF2A55', '#0066FF', '#8A2BE2', '#00C853', '#f5a623', '#4f8ef7'];
  let hash = 0; for(let i=0; i<str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return c[Math.abs(hash) % c.length];
}

function getAvatarHtml(name, avUrl, size=38) {
  if(avUrl && avUrl !== 'none') {
    return `<div class="user-avatar" style="width:${size}px;height:${size}px;background-image:url('${avUrl}');background-size:cover;background-position:center;"></div>`;
  }
  return `<div class="user-avatar" style="width:${size}px;height:${size}px;background:${getColors(name)}">${initials(name)}</div>`;
}

// Background Animation Logic
function initBgAnimation() {
  const bg = document.getElementById('bgAnimation');
  bg.innerHTML = '';
  for(let i=0; i<15; i++) {
    const coin = document.createElement('div');
    coin.className = 'coin';
    coin.style.left = Math.random() * 100 + 'vw';
    coin.style.animationDuration = (Math.random() * 5 + 5) + 's';
    coin.style.animationDelay = (Math.random() * 5) + 's';
    bg.appendChild(coin);
  }
}
initBgAnimation();

// Offline Game Logic
const canvas = document.getElementById('offlineGameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let gameInterval;
let game = { basket: 180, coins: [], score: 0, active: false };

window.addEventListener('offline', () => {
  document.getElementById('offlineOverlay').classList.add('active');
  startGame();
});
window.addEventListener('online', () => {
  document.getElementById('offlineOverlay').classList.remove('active');
  stopGame();
});

function startGame() {
  if(!ctx) return;
  game = { basket: 180, coins: [], score: 0, active: true };
  document.getElementById('gameScore').textContent = 0;
  gameInterval = requestAnimationFrame(gameLoop);
  document.addEventListener('keydown', gameInput);
}
function stopGame() {
  game.active = false;
  cancelAnimationFrame(gameInterval);
  document.removeEventListener('keydown', gameInput);
}
function gameInput(e) {
  if(e.key === 'ArrowLeft') game.basket = Math.max(0, game.basket - 30);
  if(e.key === 'ArrowRight') game.basket = Math.min(350, game.basket + 30);
}
function gameLoop() {
  if(!game.active) return;
  ctx.clearRect(0,0,400,400);
  
  // Draw Basket
  ctx.fillStyle = '#4F46E5';
  ctx.fillRect(game.basket, 380, 50, 20);
  
  // Manage Coins
  if(Math.random() < 0.05) {
    game.coins.push({ x: Math.random() * 380, y: 0 });
  }
  
  ctx.fillStyle = '#F59E0B';
  for(let i=game.coins.length-1; i>=0; i--) {
    let c = game.coins[i];
    c.y += 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 10, 0, Math.PI*2);
    ctx.fill();
    
    // Collision
    if(c.y > 370 && c.x > game.basket && c.x < game.basket + 50) {
      game.score += 10;
      document.getElementById('gameScore').textContent = game.score;
      game.coins.splice(i, 1);
    } else if (c.y > 400) {
      game.coins.splice(i, 1);
    }
  }
  requestAnimationFrame(gameLoop);
}

// Avatar selection UI logic
let selectedRegAvatar = 'none';
document.addEventListener('click', e => {
  if(e.target.classList.contains('avatar-option')) {
    document.querySelectorAll('.avatar-option').forEach(el => el.classList.remove('selected'));
    e.target.classList.add('selected');
    selectedRegAvatar = e.target.getAttribute('data-av');
  }
});

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ═══════════════════════════════════════
// UI & ROUTING
// ═══════════════════════════════════════
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}


function openModal(id) { 
  document.getElementById(id).classList.add('active'); 
  if(id === 'modalExpense') setSplitType('equal');
}

function closeModal(id) { document.getElementById(id).classList.remove('active'); }
function handleModalOverlayClick(e, id) {
  if(e.target.id === id) closeModal(id);
}

// ═══════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════

async function doRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const pass = document.getElementById('regPass').value;
  if(!name || !email || !pass) return showToast('⚠️ Fill all fields');
  
  try {
    await apiCall('POST', '/api/register', {
      name, email, password: pass, avatar: selectedRegAvatar
    });
    showToast('✅ Account created! Please sign in.');
    showPage('pageLogin');
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  
  try {
    const result = await apiCall('POST', '/api/login', {
      email, password: pass
    });
    
    currentUser = result.user;
    members = result.data.members || [];
    expenses = result.data.expenses || [];
    historyList = result.data.historyList || [];
    
    await renderLoginHistory();
    initDashboard();
    showPage('pageApp');
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function renderLoginHistory() {
  const list = document.getElementById('loginHistoryList');
  if(!list) return;
  
  try {
    const logs = await apiCall('GET', `/api/login-history?email=${currentUser.email}`);
    if(!logs.length) {
      list.innerHTML = `<div class="empty-state"><div class="empty-title">No history found.</div></div>`;
      return;
    }
    list.innerHTML = logs.map(l => `
      <div class="history-log-item">
        <div>
          <div style="font-weight:600;font-size:0.9rem;">Successful Login</div>
          <div style="font-size:0.75rem;color:var(--muted);">${l.device}</div>
        </div>
        <div style="font-family:'JetBrains Mono';font-size:0.85rem;color:var(--muted);">
          ${new Date(l.time).toLocaleString()}
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading login history:', error);
  }
}

function doLogout() {
  currentUser = null;
  document.getElementById('loginPass').value = '';
  showPage('pageLogin');
}

// ═══════════════════════════════════════
// DASHBOARD LOGIC
// ═══════════════════════════════════════
function initDashboard() {
  document.getElementById('navUserName').textContent = currentUser.name.split(' ')[0];
  document.getElementById('navUserAvatar').outerHTML = getAvatarHtml(currentUser.name, currentUser.avatar, 38);
  document.querySelector('.user-avatar').id = 'navUserAvatar';
  refreshUI();
}

function refreshUI() {
  document.getElementById('countPeople').textContent = members.length;
  
  // Update Modals
  renderMembersModal();
  populateExpensePayerDropdown();
  
  // Calculate Totals
  const totalSpend = expenses.reduce((s, e) => s + e.amount, 0);
  const mySpend = expenses.filter(e => e.paidBy === currentUser.name).reduce((s,e) => s+e.amount, 0);
  
  document.getElementById('dashTotalSpend').textContent = fmt(totalSpend);
  document.getElementById('dashYourSpend').textContent = fmt(mySpend);
  document.getElementById('dashExpCount').textContent = expenses.length;
  
  renderExpenseFeed();
  renderBalances();
}

// ═══════════════════════════════════════
// PEOPLE MANAGEMENT
// ═══════════════════════════════════════

function renderMembersModal() {
  const wrap = document.getElementById('membersListWrap');
  wrap.innerHTML = members.map(m => {
    let avHtml = getAvatarHtml(m.name, 'none', 24);
    return `
    <div class="member-tag">
      ${avHtml}
      ${m.name} ${m.isOwner ? '(You)' : ''}
      ${!m.isOwner ? `<span class="del" onclick="removeMember('${m.id}')">✕</span>` : ''}
    </div>
  `}).join('');
}

async function addMember() {
  const input = document.getElementById('newMemName');
  const name = input.value.trim();
  if(!name) return;
  if(members.find(m => m.name.toLowerCase() === name.toLowerCase())) return showToast('⚠️ Person already exists');
  
  try {
    const result = await apiCall('POST', `/api/members/${currentUser.email}`, { name });
    members = result.members;
    input.value = '';
    refreshUI();
    showToast(`✅ Added ${name}`);
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function removeMember(id) {
  const mem = members.find(m=>m.id===id);
  // Check if they have expenses
  if(expenses.some(e => e.paidBy === mem.name)) {
    return showToast(`⚠️ Cannot remove ${mem.name}, they have paid for expenses.`);
  }
  
  try {
    await apiCall('DELETE', `/api/members/${currentUser.email}/${id}`);
    members = members.filter(m => m.id !== id);
    refreshUI();
  } catch (error) {
    // Error already shown by apiCall
  }
}

// ═══════════════════════════════════════
// EXPENSE MANAGEMENT
// ═══════════════════════════════════════

function setSplitType(type) {
  currentSplitType = type;
  document.querySelectorAll('.split-tab').forEach(el => el.classList.remove('active'));
  document.querySelector(`.split-tab[data-type="${type}"]`).classList.add('active');
  
  const container = document.getElementById('dynamicSplitInputs');
  const err = document.getElementById('splitError');
  err.style.display = 'none';
  
  if(type === 'equal') {
    container.classList.remove('active');
  } else {
    container.classList.add('active');
    let placeholder = type === 'percentage' ? '0 %' : '₹0.00';
    container.innerHTML = members.map(m => `
      <div class="split-member-row">
        <span>${m.name}</span>
        <input type="number" class="form-input split-val-input" data-name="${m.name}" placeholder="${placeholder}" min="0" step="0.01">
      </div>
    `).join('');
  }
}

function populateExpensePayerDropdown() {
  const sel = document.getElementById('expPaidBy');
  sel.innerHTML = members.map(m => `<option value="${m.name}" ${m.isOwner?'selected':''}>${m.name}</option>`).join('');
}


function addExpense() {
  const desc = document.getElementById('expDesc').value.trim();
  const amt = parseFloat(document.getElementById('expAmt').value);
  const cat = document.getElementById('expCat').value;
  const paidBy = document.getElementById('expPaidBy').value;
  const err = document.getElementById('splitError');
  err.style.display = 'none';
  
  if(!desc || !amt || amt <= 0) return showToast('⚠️ Enter valid description and amount');
  if(members.length < 2) return showToast('⚠️ Add more people to split with first!');
  
  let splitDetails = {};
  
  if(currentSplitType === 'equal') {
    const share = amt / members.length;
    members.forEach(m => splitDetails[m.name] = share);
  } else {
    let inputs = document.querySelectorAll('.split-val-input');
    let totalInput = 0;
    inputs.forEach(inp => {
      let val = parseFloat(inp.value) || 0;
      totalInput += val;
      splitDetails[inp.getAttribute('data-name')] = val;
    });
    
    if(currentSplitType === 'percentage') {
      if(Math.abs(totalInput - 100) > 0.01) {
        err.textContent = `Percentages must add up to 100%. Currently: ${totalInput}%`;
        err.style.display = 'block';
        return;
      }
      // Convert % to actual amounts
      for(let k in splitDetails) splitDetails[k] = (splitDetails[k] / 100) * amt;
    } else if(currentSplitType === 'exact') {
      if(Math.abs(totalInput - amt) > 0.01) {
        err.textContent = `Exact amounts must add up to the total (₹${amt}). Currently: ₹${totalInput}`;
        err.style.display = 'block';
        return;
      }
    }
  }
  
  apiCall('POST', `/api/expenses/${currentUser.email}`, {
    desc, amount: amt, cat, paidBy, splitType: currentSplitType, splitDetails
  }).then(result => {
    expenses.push(result.expense);
    document.getElementById('expDesc').value = '';
    document.getElementById('expAmt').value = '';
    refreshUI();
    closeModal('modalExpense');
    showToast('✅ Expense logged!');
  }).catch(error => {
    // Error already shown by apiCall
  });
}

async function deleteExpense(id) {
  try {
    await apiCall('DELETE', `/api/expenses/${currentUser.email}/${id}`);
    expenses = expenses.filter(e => e.id !== id);
    refreshUI();
  } catch (error) {
    // Error already shown by apiCall
  }
}

function renderExpenseFeed() {
  const feed = document.getElementById('expenseFeed');
  if(!expenses.length) {
    feed.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🧾</div>
        <div class="empty-title">No expenses yet</div>
        <div class="empty-desc">Click 'Add Expense' to start tracking.</div>
      </div>`;
    return;
  }
  
  feed.innerHTML = [...expenses].reverse().map(e => `
    <div class="expense-item">
      <div class="exp-icon">${e.cat.split(' ')[0]}</div>
      <div class="exp-details">
        <div class="exp-title">${e.desc}</div>
        <div class="exp-meta">
          <span>${new Date(e.date).toLocaleDateString('en-IN', {month:'short', day:'numeric'})}</span>
          <span>•</span>
          <span>${e.cat.substring(3)}</span>
        </div>
      </div>
      <div class="exp-amount">
        ${fmt(e.amount)}
        <div class="paid-by">Paid by ${e.paidBy}</div>
      </div>
      <button class="btn-del" onclick="deleteExpense('${e.id}')">✕</button>
    </div>
  `).join('');
}

// ═══════════════════════════════════════
// BALANCES & SETTLEMENT ALGORITHM
// ═══════════════════════════════════════

function computeBalances() {
  let bals = {};
  members.forEach(m => bals[m.name] = 0);
  
  const numMembers = members.length;
  if(numMembers === 0) return bals;
  
  expenses.forEach(e => {
    if(bals[e.paidBy] !== undefined) bals[e.paidBy] += e.amount;
    
    // If it's an old expense without splitDetails, fallback to equal
    if(!e.splitDetails) {
      const share = e.amount / numMembers;
      members.forEach(m => bals[m.name] -= share);
    } else {
      for(let name in e.splitDetails) {
        if(bals[name] !== undefined) bals[name] -= e.splitDetails[name];
      }
    }
  });
  
  return bals;
}
function renderBalances() {
  const list = document.getElementById('balanceList');
  if(!expenses.length) {
    list.innerHTML = '<div class="empty-state" style="padding:20px;"><div class="empty-title" style="font-size:0.9rem;">No active expenses.</div></div>';
    return;
  }
  
  const bals = computeBalances();
  let html = '';
  Object.entries(bals).sort((a,b)=>b[1]-a[1]).forEach(([name, amt]) => {
    if(Math.abs(amt) < 0.01) return; // ignore 0 balances due to floating point
    const isPos = amt > 0;
    html += `
      <div class="balance-item">
        <div class="bal-avatar" style="background:${getColors(name)}">${initials(name)}</div>
        <div class="bal-info">
          <div class="bal-name">${name}</div>
          <div style="font-size:0.75rem;color:var(--muted)">${isPos ? 'Gets back' : 'Owes'}</div>
        </div>
        <div class="bal-amt ${isPos ? 'positive' : 'negative'}">
          ${isPos ? '+' : ''}${fmt(Math.abs(amt))}
        </div>
      </div>
    `;
  });
  
  list.innerHTML = html || '<div class="empty-state" style="padding:20px;"><div class="empty-title" style="font-size:0.9rem;">All settled up!</div></div>';
}

function generateTransactions() {
  const bals = computeBalances();
  let debtors = [];
  let creditors = [];
  
  Object.entries(bals).forEach(([name, amt]) => {
    if(amt < -0.01) debtors.push({name, amt: Math.abs(amt)});
    else if(amt > 0.01) creditors.push({name, amt});
  });
  
  // Sort descending
  debtors.sort((a,b) => b.amt - a.amt);
  creditors.sort((a,b) => b.amt - a.amt);
  
  let transactions = [];
  let i = 0, j = 0;
  
  while(i < debtors.length && j < creditors.length) {
    let debtor = debtors[i];
    let creditor = creditors[j];
    
    let settleAmt = Math.min(debtor.amt, creditor.amt);
    
    transactions.push({
      from: debtor.name,
      to: creditor.name,
      amount: settleAmt
    });
    
    debtor.amt -= settleAmt;
    creditor.amt -= settleAmt;
    
    if(debtor.amt < 0.01) i++;
    if(creditor.amt < 0.01) j++;
  }
  return transactions;
}

function openSettleModal() {
  const totalSpend = expenses.reduce((s, e) => s + e.amount, 0);
  document.getElementById('settleTotalVal').textContent = fmt(totalSpend);
  
  const trans = generateTransactions();
  const list = document.getElementById('transactionList');
  
  if(!trans.length) {
    list.innerHTML = `
      <div class="empty-state" style="padding:20px">
        <div class="empty-title">Balances are settled!</div>
        <div class="empty-desc">There are no outstanding debts.</div>
      </div>
    `;
  } else {
    list.innerHTML = trans.map(t => `
      <div class="transaction-item">
        <div class="trans-person">
          <div class="bal-avatar" style="background:${getColors(t.from)}">${initials(t.from)}</div>
          ${t.from}
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="font-size:0.75rem;color:var(--muted);text-transform:uppercase;font-weight:700;">Owes</div>
          <div class="trans-arrow">→</div>
        </div>
        <div class="trans-person">
          ${t.to}
          <div class="bal-avatar" style="background:${getColors(t.to)}">${initials(t.to)}</div>
        </div>
        <div style="font-family:'JetBrains Mono';font-size:1.1rem;font-weight:700;color:var(--green);margin-left:auto;">
          ${fmt(t.amount)}
        </div>
      </div>
    `).join('');
  }
  
  openModal('modalSettle');
}

function confirmSettlement() {
  if(!expenses.length) return showToast('⚠️ Nothing to settle!');
  
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const trans = generateTransactions();
  
  apiCall('POST', `/api/settlement/${currentUser.email}`, {
    totalSpend: total,
    expenseCount: expenses.length,
    transactions: trans
  }).then(result => {
    expenses = [];
    refreshUI();
    closeModal('modalSettle');
    renderHistory();
    showToast('✅ Group settled and saved to history!');
  }).catch(error => {
    // Error already shown by apiCall
  });
}

// ═══════════════════════════════════════
// HISTORY
// ═══════════════════════════════════════
function renderHistory() {
  const list = document.getElementById('historyList');
  if(!historyList.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-title">No history yet</div>
      </div>
    `;
    return;
  }
  
  list.innerHTML = historyList.map(h => `
    <div style="background:rgba(0,0,0,0.03);border:1px solid var(--border);border-radius:16px;padding:20px;margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid var(--border);padding-bottom:12px;">
        <div>
          <div style="font-weight:700;font-size:1.1rem;">${new Date(h.date).toLocaleDateString('en-IN', {month:'long', day:'numeric', year:'numeric'})}</div>
          <div style="font-size:0.8rem;color:var(--muted);">${h.expenseCount} expenses cleared</div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:'JetBrains Mono';font-size:1.4rem;font-weight:700;color:var(--accent);">${fmt(h.totalSpend)}</div>
          <div style="font-size:0.75rem;color:var(--muted);text-transform:uppercase;">Total Trip Spend</div>
        </div>
      </div>
      
      <div style="font-size:0.85rem;font-weight:600;color:var(--muted);margin-bottom:8px;">SETTLEMENTS MADE</div>
      ${h.transactions.map(t => `
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:0.95rem;">
          <div><span style="font-weight:600;">${t.from}</span> paid <span style="font-weight:600;">${t.to}</span></div>
          <div style="font-family:'JetBrains Mono';color:var(--green);font-weight:600;">${fmt(t.amount)}</div>
        </div>
      `).join('') || '<div style="font-size:0.9rem;color:var(--muted);">Everyone was even.</div>'}
    </div>
  `).join('');
}

// ═══════════════════════════════════════
// QUICK SPLIT
// ═══════════════════════════════════════
function calculateQuickSplit() {
  const total = parseFloat(document.getElementById('quickTotal').value);
  if(!total || total <= 0) return showToast('⚠️ Enter a valid total amount');
  if(members.length === 0) return showToast('⚠️ Add people first!');
  
  const share = total / members.length;
  document.getElementById('quickShareVal').textContent = fmt(share);
  
  const list = document.getElementById('quickBreakdownList');
  list.innerHTML = members.map(m => `
    <div class="transaction-item" style="padding:12px;">
      <div class="trans-person">
        <div class="bal-avatar" style="background:${getColors(m.name)}">${initials(m.name)}</div>
        ${m.name}
      </div>
      <div style="font-family:'JetBrains Mono';font-size:1rem;font-weight:600;color:var(--text);">
        ${fmt(share)}
      </div>
    </div>
  `).join('');
  
  document.getElementById('quickSplitResult').style.display = 'block';
}

// Ensure history is rendered initially (will be called after login)
// renderHistory();
