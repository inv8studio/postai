// ===== STATE =====
const ob = {
  bizName: '', category: '', logoDataUrl: '',
  tagline: '', description: '', location: '',
  tone: 'Friendly', language: 'Filipino',
};

const catEmojis = {
  'Food & Carinderia':'🍲','Salon & Beauty':'✂️','Hardware Store':'🔧',
  'Resto-Bar':'🍻','Clothing & Fashion':'👗','Sari-Sari Store':'🛒','Other':'🏪'
};

const toneCaptions = {
  Filipino: {
    Friendly:     'Magandang umaga sa lahat ng aming mga suki! ☀️ Handa na kaming maglingkod sa inyo ngayon. Bumisita kayo at maranasan ang aming pinakamainam na serbisyo!',
    Promotional:  'Huwag palampasin! 🎉 Espesyal na alok ngayon — limitado lang ang stock! Punta na at makatipid ng malaki sa aming pinakabagong promo!',
    Professional: 'Ipinagmamalaki naming ipahayag ang aming dedikasyon sa serbisyo. Bisitahin ang aming establisyimento at maranasan ang kalidad na aming inaalok.',
    Formal:       'Ipinapaalam namin sa aming mga kagalang-galang na kliyente na ang aming establisyimento ay bukas at handa na maglingkod sa bawat isa sa inyo.',
  },
  Taglish: {
    Friendly:     'Good morning sa lahat ng aming mga suki! ☀️ Ready na kaming maglingkod sa inyo ngayon. Come visit us and experience our best service!',
    Promotional:  'Huwag palampasin! 🎉 Special offer today — limited stocks only! Come now and save big on our latest promo deal!',
    Professional: 'We are proud to offer our customers the highest standard of service. Visit us and experience the quality we stand for.',
    Formal:       'We would like to inform our valued clients that our establishment is open and ready to serve each one of you today.',
  },
  English: {
    Friendly:     'Good morning to all our valued customers! ☀️ We\'re ready and excited to serve you today. Come visit us and experience our very best!',
    Promotional:  'Don\'t miss out! 🎉 Special offer today — limited stocks only! Come now and take advantage of our amazing deal!',
    Professional: 'We are proud to deliver the highest standard of service to our customers. Visit us today and experience the quality we stand for.',
    Formal:       'We wish to inform our esteemed clients that our establishment is open and fully prepared to serve each of you today.',
  },
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  const user = JSON.parse(localStorage.getItem('postai_user') || '{}');

  // Set welcome name
  const firstName = (user.name || '').split(' ')[0] || 'there';
  document.getElementById('obWelcomeName').textContent = firstName;

  // Pre-fill from existing signup data
  if (user.bizName) {
    document.getElementById('obBizName').value = user.bizName;
    ob.bizName = user.bizName;
  }
  if (user.tagline) document.getElementById('obTagline').value = user.tagline;
  if (user.location) document.getElementById('obLocation').value = user.location;
  if (user.description) {
    document.getElementById('obDescription').value = user.description;
    updateCharCount(user.description.length);
  }
  if (user.category) {
    ob.category = user.category;
    document.querySelectorAll('.ob-cat').forEach(btn => {
      if (btn.dataset.val === user.category) btn.classList.add('active');
    });
  }
  if (user.tone) {
    ob.tone = user.tone;
    document.querySelectorAll('.ob-tone').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === user.tone);
    });
  }
  if (user.language) {
    ob.language = user.language;
    document.querySelectorAll('.ob-lang').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === user.language);
    });
  }

  updateBizPreview();
  updateTonePreview();

  // Description char counter
  const descEl = document.getElementById('obDescription');
  descEl.addEventListener('input', () => updateCharCount(descEl.value.length));
});

function updateCharCount(n) {
  const el = document.getElementById('obDescCount');
  if (el) el.textContent = Math.min(n, 500);
}

// ===== SCREEN NAVIGATION =====
function goToScreen(n) {
  document.querySelectorAll('.ob-screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`obScreen${n}`).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const progressBar = document.getElementById('obProgressBar');
  const skipBtn = document.getElementById('obSkipTop');
  const progressEl = document.getElementById('obProgress');

  if (n === 0) {
    progressEl.style.visibility = 'hidden';
    skipBtn.style.visibility = 'hidden';
  } else if (n === 4) {
    progressBar.style.width = '100%';
    skipBtn.style.visibility = 'hidden';
  } else {
    progressEl.style.visibility = 'visible';
    skipBtn.style.visibility = 'visible';
    progressBar.style.width = `${(n / 3) * 100}%`;
  }
}

// ===== VALIDATION & NEXT =====
function obNext(step) {
  if (step === 1) {
    ob.bizName = document.getElementById('obBizName').value.trim();
    if (!ob.bizName) { showToast('Please enter your business name', 'yellow'); return; }
    if (!ob.category) { showToast('Please select a business category', 'yellow'); return; }
    goToScreen(2);
  } else if (step === 2) {
    ob.tagline = document.getElementById('obTagline').value.trim();
    ob.description = document.getElementById('obDescription').value.trim().slice(0, 500);
    ob.location = document.getElementById('obLocation').value.trim();
    goToScreen(3);
    updateTonePreview();
  }
}

// ===== FIELD SELECTORS =====
function obSelectCat(btn) {
  document.querySelectorAll('.ob-cat').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  ob.category = btn.dataset.val;
  updateBizPreview();
}
function obSelectTone(btn) {
  document.querySelectorAll('.ob-tone').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  ob.tone = btn.dataset.val;
  updateTonePreview();
}
function obSelectLang(btn) {
  document.querySelectorAll('.ob-lang').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  ob.language = btn.dataset.val;
  updateTonePreview();
}

// ===== LOGO UPLOAD =====
function handleObLogo(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    ob.logoDataUrl = ev.target.result;
    const prev = document.getElementById('obLogoPreview');
    prev.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" />`;
    const avatarEl = document.getElementById('obPreviewAvatar');
    if (avatarEl) avatarEl.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
    showToast('Logo uploaded!', 'green');
  };
  reader.readAsDataURL(file);
}

// ===== LIVE PREVIEW UPDATERS =====
function updateBizPreview() {
  const name = document.getElementById('obBizName')?.value.trim() || 'Your Business';
  const emoji = catEmojis[ob.category] || '🏪';

  const nameEl = document.getElementById('obPreviewName');
  const headlineEl = document.getElementById('obPreviewHeadline');
  const emojiEl = document.getElementById('obPreviewEmoji');
  const captionEl = document.getElementById('obFbCaption');
  const avatarEl = document.getElementById('obPreviewAvatar');

  if (nameEl) nameEl.textContent = name;
  if (headlineEl) headlineEl.textContent = name.toUpperCase().slice(0, 20);
  if (emojiEl && !ob.logoDataUrl) emojiEl.textContent = emoji;
  if (avatarEl && !ob.logoDataUrl) avatarEl.textContent = emoji;
  if (captionEl) captionEl.style.display = 'none';

  // Also update tone preview name
  const tpName = document.getElementById('obTpName');
  const tpAvatar = document.getElementById('obTpAvatar');
  if (tpName) tpName.textContent = name;
  if (tpAvatar && !ob.logoDataUrl) tpAvatar.textContent = emoji;
}

function updateTonePreview() {
  const captionEl = document.getElementById('obTpCaption');
  if (!captionEl) return;
  const langMap = toneCaptions[ob.language] || toneCaptions.Filipino;
  captionEl.textContent = langMap[ob.tone] || langMap.Friendly;
}

// ===== FINISH ONBOARDING =====
function finishOnboarding() {
  const btn = document.getElementById('obFinishBtn');
  btn.textContent = 'Saving…';
  btn.disabled = true;

  ob.bizName = document.getElementById('obBizName')?.value.trim() || ob.bizName;
  ob.tagline = document.getElementById('obTagline')?.value.trim() || ob.tagline;
  ob.description = document.getElementById('obDescription')?.value.trim().slice(0, 500) || ob.description;
  ob.location = document.getElementById('obLocation')?.value.trim() || ob.location;
  ob.tone = document.querySelector('.ob-tone.active')?.dataset.val || 'Friendly';
  ob.language = document.querySelector('.ob-lang.active')?.dataset.val || 'Filipino';

  const existingUser = JSON.parse(localStorage.getItem('postai_user') || '{}');
  const updatedUser = {
    ...existingUser,
    bizName: ob.bizName,
    category: ob.category,
    tagline: ob.tagline,
    description: ob.description,
    location: ob.location,
    logoDataUrl: ob.logoDataUrl || existingUser.logoDataUrl || '',
    tone: ob.tone,
    language: ob.language,
    brandKitComplete: true,
  };
  localStorage.setItem('postai_user', JSON.stringify(updatedUser));

  // Build done screen summary
  const summary = document.getElementById('obDoneSummary');
  if (summary) {
    summary.innerHTML = `
      <div class="ob-done-row">
        <div class="ob-done-row-icon">${catEmojis[ob.category] || '🏪'}</div>
        <div><div class="ob-done-row-label">Business</div><div class="ob-done-row-val">${ob.bizName}</div></div>
      </div>
      <div class="ob-done-row">
        <div class="ob-done-row-icon">🏷️</div>
        <div><div class="ob-done-row-label">Category</div><div class="ob-done-row-val">${ob.category || '—'}</div></div>
      </div>
      ${ob.description ? `<div class="ob-done-row">
        <div class="ob-done-row-icon">📝</div>
        <div><div class="ob-done-row-label">Description saved</div><div class="ob-done-row-val">${ob.description.slice(0, 60)}${ob.description.length > 60 ? '…' : ''}</div></div>
      </div>` : ''}
      <div class="ob-done-row">
        <div class="ob-done-row-icon">🎨</div>
        <div><div class="ob-done-row-label">Brand Voice</div><div class="ob-done-row-val">${ob.tone} · ${ob.language}</div></div>
      </div>
    `;
  }

  setTimeout(() => { goToScreen(4); }, 600);
}

// ===== SKIP ONBOARDING =====
function skipOnboarding() {
  // Save partial data that's already been entered
  const existingUser = JSON.parse(localStorage.getItem('postai_user') || '{}');
  const bizName = document.getElementById('obBizName')?.value.trim();
  if (bizName) existingUser.bizName = bizName;
  if (ob.category) existingUser.category = ob.category;
  existingUser.brandKitComplete = false;
  localStorage.setItem('postai_user', JSON.stringify(existingUser));

  window.location.href = 'dashboard.html';
}

// ===== TOAST =====
function showToast(msg, type = 'green') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast toast--${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}
