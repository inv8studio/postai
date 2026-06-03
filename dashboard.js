// ===== LOAD USER =====
let user = JSON.parse(localStorage.getItem('postai_user') || '{}');

const catEmojis = {
  'Food & Carinderia':'🍲','Salon & Beauty':'✂️','Hardware Store':'🔧',
  'Resto-Bar':'🍻','Clothing & Fashion':'👗','Sari-Sari Store':'🛒','Other':'🏪'
};

document.addEventListener('DOMContentLoaded', () => {
  renderUser();
  renderStatCards();
  renderPosts();
  prefillBrandKit();

  // Description char counter
  const descEl = document.getElementById('bk-description');
  if (descEl) {
    descEl.value = user.description || '';
    updateBkDescCount(descEl.value.length);
    descEl.addEventListener('input', () => updateBkDescCount(descEl.value.length));
  }

  // Restore docs
  JSON.parse(localStorage.getItem('postai_docs') || '[]').forEach(doc => renderDocItem(doc));

  // Brand kit live preview listeners
  document.getElementById('bk-bizname')?.addEventListener('input', updateBkPreview);
  document.getElementById('bk-category')?.addEventListener('change', updateBkPreview);
  updateBkPreview();

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(overlay.id); });
  });

  // Pre-render calendar so it's ready when user clicks the tab
  renderCalendar();
});

// ===== RENDER USER INFO =====
function renderUser() {
  user = JSON.parse(localStorage.getItem('postai_user') || '{}');
  const name = user.name || 'User';
  const biz  = user.bizName || 'Your Business';
  const credits = user.credits ?? 3;

  document.getElementById('sbUserName').textContent = name;
  document.getElementById('sbUserBiz').textContent  = biz;
  setCreditsDisplay(credits);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  document.getElementById('homeGreeting').textContent = `${greeting}, ${name.split(' ')[0]}! 👋`;

  const slug = biz.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,10) || 'user123';
  document.getElementById('refLinkDisplay').textContent = `postai.ph/ref/${slug}`;
}

function setCreditsDisplay(n) {
  document.getElementById('sbCredits').textContent = n;
  document.getElementById('topbarCredits').textContent = n;
  document.getElementById('homeCredits').textContent = n;
  document.getElementById('creditsBalance').textContent = `${n} Credit${n !== 1 ? 's' : ''}`;
}

// ===== STAT CARDS =====
function renderStatCards() {
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  const upcoming  = posts.filter(p => p.status === 'upcoming').length;
  const published = posts.filter(p => p.status === 'published').length;
  const credits   = user.credits ?? 3;

  document.getElementById('homeCredits').textContent  = credits;
  document.getElementById('statScheduled').textContent = upcoming;
  document.getElementById('statPublished').textContent = published;
}

// ===== PAGE NAVIGATION =====
function showPage(pageId, linkEl) {
  document.querySelectorAll('.dash-page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${pageId}`).classList.add('active');

  document.querySelectorAll('.sb-link[data-page]').forEach(l => l.classList.remove('active'));
  if (linkEl) linkEl.classList.add('active');
  else {
    const match = document.querySelector(`.sb-link[data-page="${pageId}"]`);
    if (match) match.classList.add('active');
  }

  if (pageId === 'scheduled') renderPosts();
  if (pageId === 'calendar')  renderCalendar();
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ===== POSTS =====
function renderPosts(filter = 'upcoming') {
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  const list  = document.getElementById('postsList');
  const empty = document.getElementById('emptyPosts');
  if (!list) return;

  const filtered = filter === 'all' ? posts
    : posts.filter(p => p.status === filter);

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  list.innerHTML = filtered.map(post => `
    <div class="post-item" data-id="${post.id}">
      <div class="post-status post-status--${post.status}">
        ${post.status === 'upcoming' ? '📅 Scheduled' : '✓ Published'}
      </div>
      <div class="post-content">
        <div class="post-theme-badge">${post.themeIcon || '📝'} ${post.theme || 'Post'}</div>
        <p class="post-caption-preview">${escHtml(post.caption || '')}</p>
      </div>
      <div class="post-meta">
        <div class="post-time">${post.scheduledFor || '—'}</div>
        <div class="post-page">${escHtml(post.page || '')}</div>
      </div>
      <div class="post-actions">
        <button class="pa-btn pa-btn--edit" onclick="openEditPost('${post.id}')">✏️ Edit</button>
        <button class="pa-btn pa-btn--del" onclick="deletePost('${post.id}', this)">🗑</button>
      </div>
    </div>
  `).join('');
}

function filterPosts(filter, btn) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderPosts(filter);
}

function deletePost(id, btn) {
  if (!confirm('Remove this scheduled post?')) return;
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  localStorage.setItem('postai_posts', JSON.stringify(posts.filter(p => String(p.id) !== String(id))));
  btn.closest('.post-item').remove();
  renderStatCards();
  const list = document.getElementById('postsList');
  if (!list.querySelector('.post-item')) document.getElementById('emptyPosts').style.display = 'block';
  showToast('Post removed', 'yellow');
}

function openEditPost(id) {
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  const post  = posts.find(p => String(p.id) === String(id));
  if (!post) return;
  document.getElementById('editPostId').value   = id;
  document.getElementById('editCaption').value  = post.caption || '';
  openModal('editPostModal');
}

function saveEditedPost() {
  const id   = document.getElementById('editPostId').value;
  const cap  = document.getElementById('editCaption').value.trim();
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  const idx  = posts.findIndex(p => String(p.id) === String(id));
  if (idx !== -1) { posts[idx].caption = cap; localStorage.setItem('postai_posts', JSON.stringify(posts)); }
  closeModal('editPostModal');
  renderPosts(document.querySelector('.filter-tab.active')?.dataset?.filter || 'upcoming');
  showToast('✓ Post updated', 'green');
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== BRAND KIT =====
function prefillBrandKit() {
  user = JSON.parse(localStorage.getItem('postai_user') || '{}');
  const bizEl = document.getElementById('bk-bizname');
  if (bizEl) bizEl.value = user.bizName || '';

  const tagEl = document.getElementById('bk-tagline');
  if (tagEl) tagEl.value = user.tagline || '';

  if (user.category) {
    const sel = document.getElementById('bk-category');
    if (sel) for (let opt of sel.options) { if (opt.value === user.category) { sel.value = opt.value; break; } }
  }
  if (user.tone) document.querySelectorAll('.bk-tone').forEach(b => b.classList.toggle('active', b.dataset.val === user.tone));
  if (user.language) document.querySelectorAll('.bk-lang').forEach(b => b.classList.toggle('active', b.dataset.val === user.language));
  if (user.logoDataUrl) {
    const prev = document.getElementById('bkLogoPreview');
    if (prev) prev.innerHTML = `<img src="${user.logoDataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" />`;
    const avatar = document.getElementById('bkPreviewAvatar');
    if (avatar) avatar.innerHTML = `<img src="${user.logoDataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
  }
}

function updateBkDescCount(n) {
  const el = document.getElementById('bkDescCount');
  if (el) el.textContent = Math.min(n, 500);
}

function bkSelectTone(btn) {
  document.querySelectorAll('.bk-tone').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  updateBkPreview();
}
function bkSelectLang(btn) {
  document.querySelectorAll('.bk-lang').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  updateBkPreview();
}
function handleBkLogo(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const prev   = document.getElementById('bkLogoPreview');
    const avatar = document.getElementById('bkPreviewAvatar');
    if (prev) prev.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" />`;
    if (avatar) avatar.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
    showToast('Logo updated!', 'green');
  };
  reader.readAsDataURL(file);
}

function updateBkPreview() {
  const name  = document.getElementById('bk-bizname')?.value.trim() || 'Your Business';
  const cat   = document.getElementById('bk-category')?.value || '';
  const emoji = catEmojis[cat] || '🏪';
  const lang  = document.querySelector('.bk-lang.active')?.dataset.val || 'Filipino';

  document.getElementById('bkPreviewName')?.setAttribute && (document.getElementById('bkPreviewName').textContent = name);
  document.getElementById('bkPreviewHeadline') && (document.getElementById('bkPreviewHeadline').textContent = name.toUpperCase().slice(0,18));
  document.getElementById('bkPreviewEmoji') && (document.getElementById('bkPreviewEmoji').textContent = emoji);

  const captions = {
    Filipino: `Masarap at sulit! 😋 Bumisita na sa ${name} ngayon. Handa kaming maglingkod sa inyo!`,
    Taglish:  `Masarap at sulit! 😋 Come visit ${name} today. We're ready to serve you!`,
    English:  `Delicious and affordable! 😋 Come visit ${name} today. We're ready to serve you!`,
  };
  document.getElementById('bkPreviewCaption') && (document.getElementById('bkPreviewCaption').textContent = captions[lang] || captions.Filipino);
}

function saveBrandKit() {
  user = JSON.parse(localStorage.getItem('postai_user') || '{}');
  const updated = {
    ...user,
    bizName:     document.getElementById('bk-bizname')?.value.trim() || user.bizName,
    tagline:     document.getElementById('bk-tagline')?.value.trim(),
    description: (document.getElementById('bk-description')?.value || '').trim().slice(0, 500),
    category:    document.getElementById('bk-category')?.value,
    tone:        document.querySelector('.bk-tone.active')?.dataset.val || 'Friendly',
    language:    document.querySelector('.bk-lang.active')?.dataset.val || 'Filipino',
  };
  localStorage.setItem('postai_user', JSON.stringify(updated));
  user = updated;
  document.getElementById('sbUserBiz').textContent = updated.bizName || 'Your Business';
  showToast('✓ Brand kit saved!', 'green');
}

// ===== DOCUMENT UPLOAD =====
const fileIcons = { pdf:'📄', doc:'📝', docx:'📝', txt:'📋', png:'🖼️', jpg:'🖼️', jpeg:'🖼️' };

function handleBkDocUpload(e) {
  Array.from(e.target.files).forEach(processBkDoc);
  e.target.value = '';
}
function processBkDoc(file) {
  if (file.size > 10 * 1024 * 1024) { showToast(`${file.name} too large (max 10MB)`, 'yellow'); return; }
  const ext = file.name.split('.').pop().toLowerCase();
  const doc = { id: Date.now() + Math.random(), name: file.name, size: file.size, ext };
  const saved = JSON.parse(localStorage.getItem('postai_docs') || '[]');
  saved.push(doc); localStorage.setItem('postai_docs', JSON.stringify(saved));
  renderDocItem(doc);
  showToast(`✓ ${file.name} uploaded`, 'green');
}
function renderDocItem(doc) {
  const list = document.getElementById('bkDocList'); if (!list) return;
  const icon = fileIcons[doc.ext || doc.name?.split('.').pop().toLowerCase()] || '📎';
  const size = doc.size < 1024 * 1024 ? `${(doc.size/1024).toFixed(0)} KB` : `${(doc.size/(1024*1024)).toFixed(1)} MB`;
  const item = document.createElement('div');
  item.className = 'bk-doc-item'; item.dataset.docId = doc.id;
  item.innerHTML = `<div class="bk-doc-icon">${icon}</div><div class="bk-doc-info"><div class="bk-doc-name">${doc.name}</div><div class="bk-doc-size">${size}</div></div><button class="bk-doc-remove" onclick="removeBkDoc('${doc.id}',this)" title="Remove">✕</button>`;
  list.appendChild(item);
}
function removeBkDoc(id, btn) {
  btn.closest('.bk-doc-item').remove();
  const saved = JSON.parse(localStorage.getItem('postai_docs') || '[]');
  localStorage.setItem('postai_docs', JSON.stringify(saved.filter(d => String(d.id) !== String(id))));
  showToast('File removed', 'yellow');
}
function bkDocDragOver(e) { e.preventDefault(); document.getElementById('bkDocDrop')?.classList.add('drag-over'); }
function bkDocDragLeave() { document.getElementById('bkDocDrop')?.classList.remove('drag-over'); }
function bkDocDrop(e) { e.preventDefault(); document.getElementById('bkDocDrop')?.classList.remove('drag-over'); Array.from(e.dataTransfer.files).forEach(processBkDoc); }

// ===== CREDITS =====
let _pendingCredits = 0;
let _pendingPrice = 0;

function buyCredits(amount, price) {
  _pendingCredits = amount;
  _pendingPrice   = price;
  const cur = user.credits ?? 3;
  document.getElementById('creditsModalTitle').textContent = `Buy ${amount} Credits`;
  document.getElementById('creditsModalSub').textContent   = `₱${price} · ₱${(price/amount).toFixed(2)} per post`;
  document.getElementById('cmCredits').textContent = `+${amount}`;
  document.getElementById('cmCurrent').textContent = `${cur}`;
  document.getElementById('cmNew').textContent     = `${cur + amount} credits`;
  document.getElementById('cmPayBtn').textContent  = `Pay ₱${price} →`;
  openModal('creditsModal');
}

function selectPayOpt(el) {
  document.querySelectorAll('.pay-opt').forEach(o => { o.classList.remove('selected'); o.querySelector('.pay-opt-check').textContent = ''; });
  el.classList.add('selected'); el.querySelector('.pay-opt-check').textContent = '✓';
}

function confirmCreditsPurchase() {
  const btn = document.getElementById('cmPayBtn');
  btn.textContent = 'Processing…'; btn.disabled = true;
  setTimeout(() => {
    user = JSON.parse(localStorage.getItem('postai_user') || '{}');
    user.credits = (user.credits ?? 3) + _pendingCredits;
    localStorage.setItem('postai_user', JSON.stringify(user));
    setCreditsDisplay(user.credits);
    closeModal('creditsModal');
    btn.textContent = `Pay ₱${_pendingPrice} →`; btn.disabled = false;
    showToast(`🎉 ${_pendingCredits} credits added! New balance: ${user.credits}`, 'green');
  }, 1500);
}

// ===== REFERRAL =====
function copyRefLink() {
  const link = document.getElementById('refLinkDisplay')?.textContent;
  navigator.clipboard?.writeText(`https://${link}`).catch(() => {});
  showToast('✓ Referral link copied!', 'green');
}

// ===== MODALS =====
function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

// ===== LOGOUT =====
function handleLogout() {
  if (!confirm('Log out of PostAI?')) return;
  localStorage.removeItem('postai_user');
  window.location.href = 'login.html';
}

// ===== TOAST =====
function showToast(msg, type = 'green') {
  const toast = document.getElementById('toast');
  toast.textContent = msg; toast.className = `toast toast--${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ============================================================
// ===== CALENDAR =====
// ============================================================

// --- Philippine Holiday Data ---
const PH_HOLIDAYS = {
  // Fixed annual holidays  { month (1-based), day, name, emoji, type }
  annual: [
    { month:1,  day:1,  name:"New Year's Day",                  emoji:"🎆", type:"regular" },
    { month:2,  day:25, name:"EDSA Revolution Anniversary",      emoji:"✊", type:"special" },
    { month:4,  day:9,  name:"Araw ng Kagitingan (Day of Valor)",emoji:"🏅", type:"regular" },
    { month:5,  day:1,  name:"Labor Day",                        emoji:"👷", type:"regular" },
    { month:6,  day:12, name:"Independence Day",                 emoji:"🇵🇭", type:"regular" },
    { month:8,  day:21, name:"Ninoy Aquino Day",                 emoji:"🕊️", type:"special" },
    { month:11, day:1,  name:"All Saints' Day",                  emoji:"🕯️", type:"special" },
    { month:11, day:2,  name:"All Souls' Day",                   emoji:"🕯️", type:"special" },
    { month:11, day:30, name:"Bonifacio Day",                    emoji:"⚔️", type:"regular" },
    { month:12, day:8,  name:"Feast of the Immaculate Conception",emoji:"🙏", type:"special" },
    { month:12, day:24, name:"Christmas Eve",                    emoji:"🎁", type:"special" },
    { month:12, day:25, name:"Christmas Day",                    emoji:"🎄", type:"regular" },
    { month:12, day:30, name:"Rizal Day",                        emoji:"📖", type:"regular" },
    { month:12, day:31, name:"New Year's Eve",                   emoji:"🎆", type:"special" },
  ],
  // Year-specific (moveable) holidays
  yearly: {
    2025: [
      { month:3,  day:31, name:"Eid al-Fitr",          emoji:"🌙", type:"regular" },
      { month:4,  day:17, name:"Maundy Thursday",       emoji:"✝️", type:"regular" },
      { month:4,  day:18, name:"Good Friday",           emoji:"✝️", type:"regular" },
      { month:4,  day:19, name:"Black Saturday",        emoji:"✝️", type:"special" },
      { month:6,  day:7,  name:"Eid al-Adha",           emoji:"🌙", type:"regular" },
      { month:8,  day:25, name:"National Heroes Day",   emoji:"🏆", type:"regular" },
    ],
    2026: [
      { month:3,  day:20, name:"Eid al-Fitr",           emoji:"🌙", type:"regular" },
      { month:4,  day:2,  name:"Maundy Thursday",        emoji:"✝️", type:"regular" },
      { month:4,  day:3,  name:"Good Friday",            emoji:"✝️", type:"regular" },
      { month:4,  day:4,  name:"Black Saturday",         emoji:"✝️", type:"special" },
      { month:5,  day:27, name:"Eid al-Adha",            emoji:"🌙", type:"regular" },
      { month:8,  day:31, name:"National Heroes Day",    emoji:"🏆", type:"regular" },
    ],
  },
};

// Post-theme suggestions per holiday
const HOLIDAY_POST_THEMES = {
  "New Year's Day":               { hint: "Share a warm New Year's greeting with your customers!" },
  "Christmas Day":                { hint: "Spread Christmas cheer — wish your customers Maligayang Pasko!" },
  "Christmas Eve":                { hint: "Celebrate Noche Buena! Share holiday wishes and your holiday schedule." },
  "New Year's Eve":               { hint: "Countdown to the New Year — post your hours and holiday greetings!" },
  "Valentine's Day":              { hint: "Show some love — promote your Valentine's Day deals!" },
  "Good Friday":                  { hint: "Observe Good Friday — let customers know your Holy Week schedule." },
  "Maundy Thursday":              { hint: "Post your Holy Week schedule and send warm greetings." },
  "Black Saturday":               { hint: "Share a reflective message and your schedule for the holiday." },
  "Easter Sunday":                { hint: "Happy Easter! Share joy and your schedule for today." },
  "Labor Day":                    { hint: "Honor the workers — including your team! Share a Labor Day message." },
  "Independence Day":             { hint: "Happy Philippine Independence Day! Show your Filipino pride 🇵🇭" },
  "All Saints' Day":              { hint: "Greet your customers and share your holiday hours." },
  "All Souls' Day":               { hint: "Offer a thoughtful message and your schedule for the Undas holiday." },
  "Bonifacio Day":                { hint: "Honor Gat Andres Bonifacio — post a patriotic message!" },
  "Rizal Day":                    { hint: "Honor our national hero — share a patriotic post for Rizal Day." },
  "Eid al-Fitr":                  { hint: "Extend warm Eid Mubarak greetings to your Muslim customers!" },
  "Eid al-Adha":                  { hint: "Eid Mubarak! Share greetings and your holiday hours." },
  "National Heroes Day":          { hint: "Salute our heroes — post a tribute and your schedule today." },
  "Araw ng Kagitingan (Day of Valor)": { hint: "Honor the heroes of Bataan and Corregidor with a respectful post." },
  "Ninoy Aquino Day":             { hint: "Remember Ninoy Aquino with a thoughtful message today." },
  "EDSA Revolution Anniversary":  { hint: "Celebrate People Power — honor the spirit of EDSA!" },
};

function getHoliday(year, month, day) {
  // Check year-specific first
  const yearly = PH_HOLIDAYS.yearly[year] || [];
  const yh = yearly.find(h => h.month === month && h.day === day);
  if (yh) return yh;
  // Check annual
  return PH_HOLIDAYS.annual.find(h => h.month === month && h.day === day) || null;
}

// --- Calendar State ---
let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-based
let calSelectedDate = null;

function calNavigate(dir) { calMonth += dir; if (calMonth > 11) { calMonth = 0; calYear++; } if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); }
function calGoToday()     { calYear = new Date().getFullYear(); calMonth = new Date().getMonth(); renderCalendar(); }

function renderCalendar() {
  const today = new Date();
  const posts  = JSON.parse(localStorage.getItem('postai_posts') || '[]');

  // Build a map: "YYYY-M-D" -> [posts]
  const postMap = {};
  posts.forEach(p => {
    const d = new Date(p.createdAt);
    if (!isNaN(d)) {
      const key = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
      (postMap[key] = postMap[key] || []).push(p);
    }
  });

  // Month label
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  document.getElementById('calMonthLabel').textContent = `${monthNames[calMonth]} ${calYear}`;

  // First day of month and total days
  const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(calYear, calMonth, 0).getDate();

  let html = '';
  let totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    let day, month, year, otherMonth = false;
    if (i < firstDay) {
      day = daysInPrevMonth - firstDay + i + 1;
      month = calMonth === 0 ? 12 : calMonth;
      year  = calMonth === 0 ? calYear - 1 : calYear;
      otherMonth = true;
    } else if (i >= firstDay + daysInMonth) {
      day = i - firstDay - daysInMonth + 1;
      month = calMonth === 11 ? 1 : calMonth + 2;
      year  = calMonth === 11 ? calYear + 1 : calYear;
      otherMonth = true;
    } else {
      day   = i - firstDay + 1;
      month = calMonth + 1;
      year  = calYear;
    }

    const isToday   = !otherMonth && day === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear();
    const isWeekend = (i % 7 === 0) || (i % 7 === 6);
    const holiday   = otherMonth ? null : getHoliday(year, month, day);
    const isSelected = calSelectedDate && !otherMonth && calSelectedDate.day === day && calSelectedDate.month === month && calSelectedDate.year === year;
    const postKey   = `${year}-${month}-${day}`;
    const dayPosts  = postMap[postKey] || [];

    let classes = 'cal-cell';
    if (otherMonth)            classes += ' cal-cell--other-month';
    if (isToday)               classes += ' cal-cell--today';
    if (isSelected)            classes += ' cal-cell--selected';
    if (holiday?.type === 'regular')  classes += ' cal-cell--regular-holiday';
    if (holiday?.type === 'special')  classes += ' cal-cell--special-holiday';
    if (isWeekend && !holiday) classes += ' cal-cell--weekend';

    const numEl = `<div class="cal-cell-num">${day}</div>`;
    const holEl = holiday ? `<div class="cal-cell-holiday-name">${holiday.name}</div>` : '';
    const dotEl = dayPosts.length ? `<div class="cal-cell-posts">${dayPosts.map(() => '<span class="cal-post-dot"></span>').join('')}</div>` : '';
    const clickFn = otherMonth ? '' : `onclick="calSelectDay(${day},${month},${year})"`;

    html += `<div class="${classes}" ${clickFn}>${numEl}${holEl}${dotEl}</div>`;
  }
  document.getElementById('calGrid').innerHTML = html;

  renderUpcomingHolidays();
  if (calSelectedDate) calSelectDay(calSelectedDate.day, calSelectedDate.month, calSelectedDate.year);
}

function calSelectDay(day, month, year) {
  calSelectedDate = { day, month, year };

  // Re-render grid to update selected state
  const cells = document.querySelectorAll('.cal-cell:not(.cal-cell--other-month)');
  cells.forEach(c => c.classList.remove('cal-cell--selected'));
  const idx = new Date(year, month - 1, 1).getDay() + day - 1;
  const allCells = document.querySelectorAll('.cal-cell');
  // Simpler: just re-render is fine since renderCalendar calls calSelectDay again after
  // — avoid infinite loop by not calling renderCalendar from here

  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const dayNames   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const dow = new Date(year, month - 1, day).getDay();

  document.getElementById('calDetailEmpty').style.display   = 'none';
  document.getElementById('calDetailContent').style.display = 'block';
  document.getElementById('calDetailDate').textContent      = `${dayNames[dow]}, ${monthNames[month-1]} ${day}, ${year}`;

  // Holiday card
  const holiday   = getHoliday(year, month, day);
  const holCard   = document.getElementById('calHolidayCard');
  if (holiday) {
    holCard.className = `cal-holiday-card ${holiday.type}`;
    holCard.style.display = 'block';
    document.getElementById('calHcEmoji').textContent = holiday.emoji;
    document.getElementById('calHcType').textContent  = holiday.type === 'regular' ? 'Regular Holiday 🇵🇭' : 'Special Non-Working Holiday';
    document.getElementById('calHcName').textContent  = holiday.name;

    const tip = HOLIDAY_POST_THEMES[holiday.name]?.hint || `Create a ${holiday.name} post for your customers!`;
    document.getElementById('calHcTip') && (document.getElementById('calHcTip').textContent = tip);
    document.querySelector('.cal-hc-tip').textContent = tip;

    const link = `generate.html?theme=holiday&holiday=${encodeURIComponent(holiday.name)}&emoji=${encodeURIComponent(holiday.emoji)}`;
    document.getElementById('calHcBtn').href = link;
    document.getElementById('calAddPostBtn').href = link;
  } else {
    holCard.style.display = 'none';
    document.getElementById('calAddPostBtn').href = 'generate.html';
  }

  // Posts for this day
  const posts   = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  const dayPosts = posts.filter(p => {
    const d = new Date(p.createdAt);
    return !isNaN(d) && d.getFullYear() === year && d.getMonth()+1 === month && d.getDate() === day;
  });
  const postsSection = document.getElementById('calDayPostsSection');
  const postsEl      = document.getElementById('calDayPosts');
  if (dayPosts.length) {
    postsSection.style.display = 'block';
    postsEl.innerHTML = dayPosts.map(p => `
      <div class="cal-day-post-item">
        <span class="cal-day-post-theme">${p.themeIcon || '📝'}</span>
        <span class="cal-day-post-caption">${p.caption?.slice(0,60) || ''}…</span>
        <span class="cal-day-post-time">${p.scheduledFor?.split(',')[1]?.trim() || ''}</span>
      </div>`).join('');
  } else {
    postsSection.style.display = 'none';
  }

  // Highlight selected cell in grid
  document.querySelectorAll('.cal-cell').forEach(c => c.classList.remove('cal-cell--selected'));
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  if (month === calMonth + 1 && year === calYear) {
    const cellIdx = firstDay + day - 1;
    const allC = document.querySelectorAll('.cal-cell');
    if (allC[cellIdx]) allC[cellIdx].classList.add('cal-cell--selected');
  }
}

function renderUpcomingHolidays() {
  const today = new Date(); today.setHours(0,0,0,0);
  const upcoming = [];

  // Collect next 8 holidays from today
  [0,1,2].forEach(yearOffset => {
    const y = today.getFullYear() + yearOffset;
    const all = [...PH_HOLIDAYS.annual, ...(PH_HOLIDAYS.yearly[y] || [])];
    all.forEach(h => {
      const d = new Date(y, h.month - 1, h.day);
      if (d >= today) upcoming.push({ ...h, year: y, date: d });
    });
  });
  upcoming.sort((a, b) => a.date - b.date);
  const next8 = upcoming.slice(0, 8);

  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const container  = document.getElementById('calUpcomingList');
  if (!container) return;

  container.innerHTML = next8.map(h => {
    const diff = Math.round((h.date - today) / 86400000);
    const diffLabel = diff === 0 ? 'Today!' : diff === 1 ? 'Tomorrow' : `In ${diff} days`;
    return `
      <div class="cal-upcoming-chip cal-upcoming-chip--${h.type}" onclick="calJumpToHoliday(${h.date.getFullYear()},${h.month-1},${h.day},${h.month})">
        <span class="cal-upcoming-chip-emoji">${h.emoji}</span>
        <div class="cal-upcoming-chip-info">
          <div class="cal-upcoming-chip-name">${h.name}</div>
          <div class="cal-upcoming-chip-date">${monthNames[h.month-1]} ${h.day}, ${h.date.getFullYear()}</div>
          <div class="cal-upcoming-chip-days">${diffLabel}</div>
        </div>
      </div>`;
  }).join('');
}

function calJumpToHoliday(year, month0based, day, month1based) {
  calYear  = year;
  calMonth = month0based;
  renderCalendar();
  setTimeout(() => calSelectDay(day, month1based, year), 50);
}

