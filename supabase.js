// =============================================
//  PostAI — Supabase Client
//  Uses anon key (safe for client-side)
// =============================================

const SUPABASE_URL  = 'https://pdptoqbzkphqplrulboe.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBkcHRvcWJ6a3BocXBscnVsYm9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0NjIzMTgsImV4cCI6MjA5NjAzODMxOH0.52DIx15ecrqq5ZIrzgFiJ5A6aF2gPEKBVrgmD5GHz8E';

// ── Init client (loaded via CDN in HTML) ──
let sb;
try {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
} catch(e) {
  console.warn('[PostAI] Supabase client init failed — using localStorage fallback', e);
}

// ── Helper: safe request wrapper ──────────
async function sbReq(fn) {
  if (!sb) return { data: null, error: new Error('Supabase unavailable') };
  try {
    return await fn(sb);
  } catch (e) {
    console.error('[Supabase]', e);
    return { data: null, error: e };
  }
}

// =============================================
//  USERS
// =============================================

/**
 * Get a user row by email.
 */
async function dbGetUser(email) {
  const { data, error } = await sbReq(s =>
    s.from('users').select('*').eq('email', email).maybeSingle()
  );
  return { data, error };
}

/**
 * Create a new user row.
 */
async function dbCreateUser(userData) {
  const { data, error } = await sbReq(s =>
    s.from('users').insert([userData]).select().single()
  );
  return { data, error };
}

/**
 * Update a user row by id.
 */
async function dbUpdateUser(id, updates) {
  const { data, error } = await sbReq(s =>
    s.from('users').update(updates).eq('id', id).select().single()
  );
  return { data, error };
}

/**
 * Upsert user by email (create if not exists, update if exists).
 */
async function dbUpsertUser(userData) {
  const { data, error } = await sbReq(s =>
    s.from('users')
     .upsert(userData, { onConflict: 'email' })
     .select()
     .single()
  );
  return { data, error };
}

/**
 * Adjust user credits by delta (positive or negative).
 * Fetches current value, applies delta, writes back.
 */
async function dbAdjustCredits(id, delta) {
  const { data: user, error: fetchErr } = await sbReq(s =>
    s.from('users').select('credits').eq('id', id).single()
  );
  if (fetchErr) return { data: null, error: fetchErr };
  const newCredits = Math.max(0, (user.credits || 0) + delta);
  return dbUpdateUser(id, { credits: newCredits });
}

/**
 * Find user by referral_code.
 */
async function dbGetUserByReferralCode(code) {
  const { data, error } = await sbReq(s =>
    s.from('users').select('*').eq('referral_code', code).maybeSingle()
  );
  return { data, error };
}

// =============================================
//  POSTS
// =============================================

/**
 * Insert a new approved post.
 */
async function dbCreatePost(postData) {
  const { data, error } = await sbReq(s =>
    s.from('posts').insert([postData]).select().single()
  );
  return { data, error };
}

/**
 * Get all posts for a user, newest first.
 */
async function dbGetPosts(userId) {
  const { data, error } = await sbReq(s =>
    s.from('posts').select('*').eq('user_id', userId).order('created_at', { ascending: false })
  );
  return { data: data || [], error };
}

/**
 * Delete a post by id.
 */
async function dbDeletePost(postId) {
  const { data, error } = await sbReq(s =>
    s.from('posts').delete().eq('id', postId)
  );
  return { data, error };
}

/**
 * Update a post's caption.
 */
async function dbUpdatePostCaption(postId, caption) {
  const { data, error } = await sbReq(s =>
    s.from('posts').update({ caption }).eq('id', postId).select().single()
  );
  return { data, error };
}

/**
 * Update a post's status.
 */
async function dbUpdatePostStatus(postId, status) {
  const { data, error } = await sbReq(s =>
    s.from('posts').update({ status }).eq('id', postId).select().single()
  );
  return { data, error };
}

// =============================================
//  REFERRALS
// =============================================

const REFERRAL_SIGNUP_BONUS = 5;
const REFERRAL_TOPUP_BONUS  = 5;

/**
 * Record a referral signup event.
 * - Inserts a referrals row
 * - Adds REFERRAL_SIGNUP_BONUS credits to referrer
 * - Logs a referral_event
 */
async function dbReferralSignup({ referrerId, referredId, referredName }) {
  // 1. Insert referral row
  const { data: ref, error: refErr } = await sbReq(s =>
    s.from('referrals').insert([{
      referrer_id:   referrerId,
      referred_id:   referredId || null,
      referred_name: referredName,
    }]).select().single()
  );
  if (refErr) return { data: null, error: refErr };

  // 2. Award credits to referrer
  await dbAdjustCredits(referrerId, REFERRAL_SIGNUP_BONUS);

  // 3. Log the event
  await dbLogReferralEvent({
    userId:       referrerId,
    eventType:    'signup',
    credits:      REFERRAL_SIGNUP_BONUS,
    referredName,
    note:         `${referredName} signed up via your referral link`,
  });

  return { data: ref, error: null };
}

/**
 * Record a referral top-up event.
 * - Marks referral row as topped_up
 * - Adds REFERRAL_TOPUP_BONUS credits to referrer
 * - Logs a referral_event
 */
async function dbReferralTopup({ referrerId, referredName }) {
  // 1. Mark topped_up on the existing referral row
  await sbReq(s =>
    s.from('referrals')
     .update({ topped_up: true, topped_up_at: new Date().toISOString() })
     .eq('referrer_id', referrerId)
     .eq('referred_name', referredName)
     .eq('topped_up', false)
  );

  // 2. Award credits
  await dbAdjustCredits(referrerId, REFERRAL_TOPUP_BONUS);

  // 3. Log the event
  await dbLogReferralEvent({
    userId:       referrerId,
    eventType:    'topup',
    credits:      REFERRAL_TOPUP_BONUS,
    referredName,
    note:         `${referredName} topped up — bonus credits earned!`,
  });

  return { error: null };
}

/**
 * Get referral stats for a user.
 */
async function dbGetReferralStats(userId) {
  const { data: referrals } = await sbReq(s =>
    s.from('referrals').select('*').eq('referrer_id', userId)
  );
  const { data: events } = await sbReq(s =>
    s.from('referral_events').select('*')
     .eq('user_id', userId)
     .order('created_at', { ascending: false })
  );

  const creditsEarned = (events || []).reduce((sum, e) => sum + (e.credits_earned || 0), 0);
  return {
    referrals:     referrals || [],
    events:        events || [],
    creditsEarned,
    bizCount:      (referrals || []).length,
  };
}

/**
 * Log a referral event row.
 */
async function dbLogReferralEvent({ userId, eventType, credits, referredName, note }) {
  return sbReq(s =>
    s.from('referral_events').insert([{
      user_id:        userId,
      event_type:     eventType,
      credits_earned: credits,
      referred_name:  referredName,
      note,
    }])
  );
}

// =============================================
//  SESSION HELPERS (localStorage bridge)
// =============================================

function getLocalUser() {
  return JSON.parse(localStorage.getItem('postai_user') || '{}');
}

function setLocalUser(user) {
  localStorage.setItem('postai_user', JSON.stringify(user));
}

function clearLocalUser() {
  localStorage.removeItem('postai_user');
  localStorage.removeItem('postai_posts');
  localStorage.removeItem('postai_referrals');
}

/**
 * Load user from Supabase by email and cache in localStorage.
 * Falls back to localStorage if Supabase is unavailable.
 */
async function loadUserSession(email) {
  if (!email) return getLocalUser();
  const { data, error } = await dbGetUser(email);
  if (!error && data) {
    setLocalUser(data);
    return data;
  }
  return getLocalUser();
}

/**
 * Get current user — from localStorage cache.
 * Call loadUserSession(email) to refresh from DB.
 */
function getCurrentUser() {
  return getLocalUser();
}
