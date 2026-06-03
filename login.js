// ===== TAB SWITCHING =====
function switchTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabLogin = document.getElementById('tabLogin');
  const tabSignup = document.getElementById('tabSignup');
  const loginSwitch = document.getElementById('loginSwitch');

  if (tab === 'login') {
    loginForm.style.display = 'block';
    signupForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    signupForm.style.display = 'block';
    tabLogin.classList.remove('active');
    tabSignup.classList.add('active');
  }
}

// Check URL hash on load to open signup tab
window.addEventListener('DOMContentLoaded', () => {
  if (window.location.hash === '#signup') {
    switchTab('signup');
  }
});

// ===== PASSWORD TOGGLE =====
function togglePw(id, btn) {
  const input = document.getElementById(id);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

// ===== SIGNUP STATE =====
const signupData = {
  name: '', email: '', password: '',
  bizName: '', category: '', tagline: '',
  tone: 'Friendly', language: 'Filipino',
};

// ===== SIGNUP MULTI-STEP =====
function signupNext(step) {
  if (step === 1) {
    const name = document.getElementById('su-name').value.trim();
    const email = document.getElementById('su-email').value.trim();
    const pass = document.getElementById('su-pass').value;
    if (!name) { showToast('Please enter your name', 'yellow'); return; }
    if (!email) { showToast('Please enter your email', 'yellow'); return; }
    if (pass.length < 8) { showToast('Password must be at least 8 characters', 'yellow'); return; }
    signupData.name = name;
    signupData.email = email;
    signupData.password = pass;
    showSubStep(2);
  } else if (step === 2) {
    const bizName = document.getElementById('su-bizname').value.trim();
    if (!bizName) { showToast('Please enter your business name', 'yellow'); return; }
    if (!signupData.category) { showToast('Please select a business category', 'yellow'); return; }
    signupData.bizName = bizName;
    signupData.tagline = document.getElementById('su-tagline').value.trim();
    showSubStep(3);
  }
}

function signupBack(step) {
  if (step === 2) showSubStep(1);
  else if (step === 3) showSubStep(2);
}

function showSubStep(step) {
  document.getElementById('signupSub1').style.display = step === 1 ? 'block' : 'none';
  document.getElementById('signupSub2').style.display = step === 2 ? 'block' : 'none';
  document.getElementById('signupSub3').style.display = step === 3 ? 'block' : 'none';
  document.getElementById('loginSwitch').style.display = step === 1 ? 'block' : 'none';

  // Update step indicators
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById(`ssStep${i}`);
    el.classList.remove('active', 'done');
    if (i < step) el.classList.add('done');
    else if (i === step) el.classList.add('active');
  }
}

function suSelectCat(btn) {
  document.querySelectorAll('.su-cat').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  signupData.category = btn.dataset.val;
}

function suSelectTone(btn) {
  document.querySelectorAll('.su-tone').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  signupData.tone = btn.dataset.val;
}

function suSelectLang(btn) {
  document.querySelectorAll('.su-lang').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  signupData.language = btn.dataset.val;
}

// ===== FORM HANDLERS =====
function handleLogin(e) {
  e.preventDefault();
  const btn = e.target.querySelector('.af-submit');
  btn.textContent = 'Logging in…';
  btn.disabled = true;

  setTimeout(() => {
    const existingUser = JSON.parse(localStorage.getItem('postai_user') || '{}');
    const email = e.target.querySelector('[type=email]').value;
    const loginUser = { ...existingUser, email, name: existingUser.name || 'User' };
    localStorage.setItem('postai_user', JSON.stringify(loginUser));
    showToast('✓ Logged in!', 'green');
    // If brand kit not complete, send to onboarding; otherwise dashboard
    const dest = loginUser.brandKitComplete ? 'dashboard.html' : 'onboarding.html';
    setTimeout(() => { window.location.href = dest; }, 800);
  }, 1200);
}

function handleSignup(e) {
  e.preventDefault();
  const btn = e.target.querySelector('[type=submit]');
  btn.textContent = 'Creating account…';
  btn.disabled = true;

  setTimeout(() => {
    const user = {
      name: signupData.name,
      email: signupData.email,
      bizName: signupData.bizName,
      category: signupData.category,
      tagline: signupData.tagline,
      tone: signupData.tone,
      language: signupData.language,
      credits: 3,
      joinDate: new Date().toISOString(),
    };
    localStorage.setItem('postai_user', JSON.stringify(user));
    showToast('🎉 Account created! Welcome to PostAI!', 'green');
    // New users always go to onboarding
    setTimeout(() => { window.location.href = 'onboarding.html'; }, 900);
  }, 1500);
}

// ===== TOAST =====
function showToast(msg, type = 'green') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast toast--${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}
