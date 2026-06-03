// =============================================
//  PostAI Admin — admin-inv8.js
// =============================================

// uses sb client from supabase.js (already loaded before this file)
const adminSb = (typeof sb !== 'undefined' && sb) || (() => {
  try { return window.supabase.createClient('https://pdptoqbzkphqplrulboe.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBkcHRvcWJ6a3BocXBscnVsYm9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0NjIzMTgsImV4cCI6MjA5NjAzODMxOH0.52DIx15ecrqq5ZIrzgFiJ5A6aF2gPEKBVrgmD5GHz8E'); } catch(e) { return null; }
})();

// ── cached data ──
let allUsers = [], allPosts = [], allReferrals = [], allRefEvents = [];
let postsFilter = 'all';

// =============================================
//  GATE
// =============================================

async function gateLogin() {
  const email = document.getElementById('gateEmail').value.trim().toLowerCase();
  const errEl = document.getElementById('gateError');
  errEl.textContent = '';
  if (!email) { errEl.textContent = 'Please enter your email.'; return; }

  const btn = document.querySelector('.gate-btn');
  btn.textContent = 'Checking…';
  btn.disabled = true;

  const { data, error } = await adminSb
    .from('users')
    .select('id, email, biz_name, is_admin')
    .eq('email', email)
    .maybeSingle();

  btn.textContent = 'Continue →';
  btn.disabled = false;

  if (error || !data) { errEl.textContent = 'No account found with that email.'; return; }
  if (!data.is_admin)  { errEl.textContent = 'Access denied — not an admin account.'; return; }

  sessionStorage.setItem('postai_admin', JSON.stringify({ email: data.email, biz: data.biz_name || '' }));
  bootAdmin(data);
}

function bootAdmin(user) {
  document.getElementById('gate').style.display = 'none';
  document.getElementById('adminShell').style.display = 'flex';
  document.getElementById('adminLabel').textContent = user.email;
  loadAll();
}

function adminLogout() {
  sessionStorage.removeItem('postai_admin');
  location.reload();
}

// Auto-restore session
window.addEventListener('DOMContentLoaded', () => {
  const saved = sessionStorage.getItem('postai_admin');
  if (saved) {
    const u = JSON.parse(saved);
    document.getElementById('gate').style.display = 'none';
    document.getElementById('adminShell').style.display = 'flex';
    document.getElementById('adminLabel').textContent = u.email;
    loadAll();
  }

  document.getElementById('gateEmail').addEventListener('keydown', e => {
    if (e.key === 'Enter') gateLogin();
  });
});

// =============================================
//  NAVIGATION
// =============================================

const sectionTitles = {
  overview: 'Overview', users: 'Users',
  posts: 'Posts', credits: 'Credits', referrals: 'Referrals'
};

function showSection(id, el) {
  document.querySelectorAll('.adm-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.adm-link').forEach(a => a.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  if (el) el.classList.add('active');
  document.getElementById('sectionTitle').textContent = sectionTitles[id] || id;
}

// =============================================
//  LOAD ALL DATA
// =============================================

async function loadAll() {
  showToast('Refreshing data…');
  await Promise.all([loadUsers(), loadPosts(), loadReferrals(), loadRefEvents()]);
  renderOverview();
  renderUsers();
  renderPosts();
  renderCredits();
  renderReferrals();
  showToast('Data refreshed ✓');
}

async function loadUsers() {
  const { data } = await adminSb.from('users').select('*').order('created_at', { ascending: false });
  allUsers = data || [];
}

async function loadPosts() {
  const { data } = await adminSb.from('posts').select('*').order('created_at', { ascending: false });
  allPosts = data || [];
}

async function loadReferrals() {
  const { data } = await adminSb.from('referrals').select('*').order('signed_up_at', { ascending: false });
  allReferrals = data || [];
}

async function loadRefEvents() {
  const { data } = await adminSb.from('referral_events').select('*').order('created_at', { ascending: false });
  allRefEvents = data || [];
}

// =============================================
//  OVERVIEW
// =============================================

function renderOverview() {
  const now = new Date();
  const weekAgo = new Date(now - 7 * 86400000);

  const newThisWeek = allUsers.filter(u => new Date(u.created_at) >= weekAgo).length;
  const published   = allPosts.filter(p => p.status === 'published').length;
  const totalCredits = allUsers.reduce((s, u) => s + (u.credits || 0), 0);
  const creditsUsed  = allPosts.filter(p => p.status === 'published').length; // 1 credit = 1 published post
  const toppedUp    = allReferrals.filter(r => r.topped_up).length;

  document.getElementById('ovTotalUsers').textContent    = allUsers.length;
  document.getElementById('ovNewUsers').textContent      = `+${newThisWeek} this week`;
  document.getElementById('ovTotalPosts').textContent    = allPosts.length;
  document.getElementById('ovPublishedPosts').textContent= `${published} published`;
  document.getElementById('ovCreditsUsed').textContent   = creditsUsed;
  document.getElementById('ovCreditsTotal').textContent  = `${totalCredits} total in system`;
  document.getElementById('ovTotalReferrals').textContent= allReferrals.length;
  document.getElementById('ovToppedUp').textContent      = `${toppedUp} converted`;

  // Recent users (top 8)
  const tbody = document.getElementById('recentUsersTbody');
  tbody.innerHTML = allUsers.slice(0, 8).map(u => `
    <tr>
      <td><div class="td-name">${esc(u.biz_name || u.email)}</div><div class="td-email">${esc(u.email)}</div></td>
      <td>${esc(u.biz_name || '—')}</td>
      <td>${esc(u.category || '—')}</td>
      <td><strong>${u.credits ?? 0}</strong></td>
      <td>${fmtDate(u.created_at)}</td>
    </tr>`).join('') || emptyRow(5, 'No users yet');

  // Category bars
  const catMap = {};
  allUsers.forEach(u => { const c = u.category || 'Unknown'; catMap[c] = (catMap[c] || 0) + 1; });
  const cats = Object.entries(catMap).sort((a,b) => b[1]-a[1]);
  const maxCat = cats[0]?.[1] || 1;
  document.getElementById('categoryBars').innerHTML = cats.map(([name, count]) => `
    <div class="adm-bar-item">
      <div class="adm-bar-label-row">
        <span class="adm-bar-name">${esc(name)}</span>
        <span class="adm-bar-count">${count}</span>
      </div>
      <div class="adm-bar-track"><div class="adm-bar-fill" style="width:${Math.round(count/maxCat*100)}%"></div></div>
    </div>`).join('') || '<div style="color:var(--gray-400);font-size:13px">No data</div>';

  // Recent posts (top 10)
  const ptbody = document.getElementById('recentPostsTbody');
  const userMap = Object.fromEntries(allUsers.map(u => [u.id, u]));
  ptbody.innerHTML = allPosts.slice(0, 10).map(p => {
    const u = userMap[p.user_id];
    return `<tr>
      <td class="td-name">${esc(u?.biz_name || u?.email || '—')}</td>
      <td>${esc(p.theme_icon || '')} ${esc(p.theme || '—')}</td>
      <td class="td-trunc">${esc(p.caption || '—')}</td>
      <td><span class="adm-badge-status adm-badge-status--${p.status}">${esc(p.status)}</span></td>
      <td>${fmtDate(p.created_at)}</td>
    </tr>`;
  }).join('') || emptyRow(5, 'No posts yet');
}

// =============================================
//  USERS
// =============================================

function renderUsers() {
  const q = (document.getElementById('userSearch')?.value || '').toLowerCase();
  const filtered = allUsers.filter(u =>
    !q ||
    (u.email || '').toLowerCase().includes(q) ||
    (u.biz_name || '').toLowerCase().includes(q) ||
    (u.category || '').toLowerCase().includes(q)
  );
  document.getElementById('userCount').textContent = `${filtered.length} user${filtered.length !== 1 ? 's' : ''}`;
  document.getElementById('usersTbody').innerHTML = filtered.map(u => `
    <tr>
      <td class="td-name">${esc(u.biz_name || u.email)}</td>
      <td><div class="td-email">${esc(u.email)}</div></td>
      <td>${esc(u.biz_name || '—')}</td>
      <td>${esc(u.category || '—')}</td>
      <td><strong>${u.credits ?? 0}</strong></td>
      <td>${esc(u.tone || '—')}</td>
      <td>${esc(u.language || '—')}</td>
      <td>${fmtDate(u.created_at)}</td>
    </tr>`).join('') || emptyRow(8, 'No users found');
}

function filterUsers() { renderUsers(); }

// =============================================
//  POSTS
// =============================================

function renderPosts() {
  const userMap = Object.fromEntries(allUsers.map(u => [u.id, u]));
  const filtered = postsFilter === 'all'
    ? allPosts
    : allPosts.filter(p => p.status === postsFilter);

  document.getElementById('postCount').textContent = `${filtered.length} post${filtered.length !== 1 ? 's' : ''}`;
  document.getElementById('postsTbody').innerHTML = filtered.map(p => {
    const u = userMap[p.user_id];
    return `<tr>
      <td class="td-name">${esc(u?.biz_name || u?.email || '—')}</td>
      <td>${esc(p.theme_icon || '')} ${esc(p.theme || '—')}</td>
      <td class="td-trunc">${esc(p.caption || '—')}</td>
      <td>${esc(p.language || '—')}</td>
      <td><span class="adm-badge-status adm-badge-status--${p.status}">${esc(p.status)}</span></td>
      <td>${esc(p.scheduled_for || '—')}</td>
      <td>${fmtDate(p.created_at)}</td>
    </tr>`;
  }).join('') || emptyRow(7, 'No posts found');
}

function filterPostsAdmin(filter, el) {
  postsFilter = filter;
  document.querySelectorAll('.adm-ftab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderPosts();
}

// =============================================
//  CREDITS
// =============================================

function renderCredits() {
  const total   = allUsers.reduce((s, u) => s + (u.credits || 0), 0);
  const refCred = allRefEvents.reduce((s, e) => s + (e.credits_earned || 0), 0);
  const avg     = allUsers.length ? (total / allUsers.length).toFixed(1) : '0';

  document.getElementById('crTotalCredits').textContent   = total;
  document.getElementById('crReferralCredits').textContent = refCred;
  document.getElementById('crAvgCredits').textContent     = avg;

  const sorted = [...allUsers].sort((a,b) => (b.credits||0) - (a.credits||0));

  document.getElementById('topCreditsTbody').innerHTML = sorted.slice(0, 10).map(u => `
    <tr>
      <td><div class="td-name">${esc(u.biz_name || u.email)}</div><div class="td-email">${esc(u.email)}</div></td>
      <td>${esc(u.biz_name || '—')}</td>
      <td><strong>${u.credits ?? 0}</strong></td>
    </tr>`).join('') || emptyRow(3, 'No data');

  document.getElementById('lowCreditsTbody').innerHTML = sorted.filter(u => (u.credits||0) <= 2).map(u => `
    <tr>
      <td><div class="td-name">${esc(u.biz_name || u.email)}</div><div class="td-email">${esc(u.email)}</div></td>
      <td>${esc(u.biz_name || '—')}</td>
      <td style="color:var(--red-500);font-weight:800">${u.credits ?? 0}</td>
    </tr>`).join('') || emptyRow(3, 'No users with low credits');
}

// =============================================
//  REFERRALS
// =============================================

function renderReferrals() {
  const converted   = allReferrals.filter(r => r.topped_up).length;
  const credAwarded = allRefEvents.reduce((s, e) => s + (e.credits_earned || 0), 0);

  document.getElementById('refTotal').textContent        = allReferrals.length;
  document.getElementById('refConverted').textContent    = converted;
  document.getElementById('refCreditsAwarded').textContent = credAwarded;

  // Referrals table
  const userMap = Object.fromEntries(allUsers.map(u => [u.id, u]));
  document.getElementById('refTableTbody').innerHTML = allReferrals.map(r => {
    const referrer = userMap[r.referrer_id];
    return `<tr>
      <td class="td-name">${esc(referrer?.biz_name || referrer?.email || '—')}</td>
      <td>${esc(r.referred_name || '—')}</td>
      <td><span class="adm-badge-status adm-badge-status--${r.topped_up ? 'yes' : 'no'}">${r.topped_up ? 'Yes' : 'No'}</span></td>
      <td>${fmtDate(r.signed_up_at)}</td>
    </tr>`;
  }).join('') || emptyRow(4, 'No referrals yet');

  // Top referrers bar chart
  const refMap = {};
  allReferrals.forEach(r => {
    const u = userMap[r.referrer_id];
    const name = u?.biz_name || u?.email || r.referrer_id;
    refMap[name] = (refMap[name] || 0) + 1;
  });
  const refs = Object.entries(refMap).sort((a,b) => b[1]-a[1]).slice(0, 8);
  const maxRef = refs[0]?.[1] || 1;
  document.getElementById('topReferrerBars').innerHTML = refs.map(([name, count]) => `
    <div class="adm-bar-item">
      <div class="adm-bar-label-row">
        <span class="adm-bar-name">${esc(name)}</span>
        <span class="adm-bar-count">${count}</span>
      </div>
      <div class="adm-bar-track"><div class="adm-bar-fill" style="width:${Math.round(count/maxRef*100)}%;background:var(--purple-500)"></div></div>
    </div>`).join('') || '<div style="color:var(--gray-400);font-size:13px">No referrals yet</div>';

  // Events log
  document.getElementById('refEventsTbody').innerHTML = allRefEvents.map(e => {
    const u = userMap[e.user_id];
    return `<tr>
      <td class="td-name">${esc(u?.biz_name || u?.email || '—')}</td>
      <td>${esc(e.event_type || '—')}</td>
      <td><strong>+${e.credits_earned || 0}</strong></td>
      <td>${esc(e.referred_name || '—')}</td>
      <td class="td-trunc">${esc(e.note || '—')}</td>
      <td>${fmtDate(e.created_at)}</td>
    </tr>`;
  }).join('') || emptyRow(6, 'No events yet');
}

// =============================================
//  HELPERS
// =============================================

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function emptyRow(cols, msg) {
  return `<tr class="empty-row"><td colspan="${cols}">${msg}</td></tr>`;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2500);
}
