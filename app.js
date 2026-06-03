// ===== STATE =====
const state = {
  currentStep: 1,
  bizName: '',
  bizTagline: '',
  category: '',
  tone: 'Friendly',
  colorPrimary: '#2563eb',
  colorSecondary: '#facc15',
  fbConnected: false,
  theme: '',
  themeLabel: '',
  context: '',
  language: 'Filipino',
  regenCount: 0,
  credits: 5,
  scheduleType: 'optimal',
  imageType: 'ai',
  uploadedImageUrl: '',
};

// ===== REFERRAL CONSTANTS =====
const REFERRAL_SIGNUP_BONUS   = 5;   // credits earned when referred user signs up
const REFERRAL_TOPUP_BONUS    = 5;   // credits earned when referred user tops up

// ===== REFERRAL STORAGE HELPERS =====
function getReferralData() {
  return JSON.parse(localStorage.getItem('postai_referrals') || JSON.stringify({
    referrals: [],         // [{ userId, name, signedUpAt, toppedUp: bool, toppedUpAt }]
    creditsEarned: 0,
    history: [],           // [{ event, credits, date, note }]
  }));
}

function saveReferralData(data) {
  localStorage.setItem('postai_referrals', JSON.stringify(data));
}

/**
 * Called when a referred user signs up.
 * Grants REFERRAL_SIGNUP_BONUS credits to the referrer.
 * @param {string} referredName  — name of the new business that signed up
 */
function onReferralSignup(referredName = 'A new business') {
  const bonus = REFERRAL_SIGNUP_BONUS;
  state.credits += bonus;
  syncCreditsToStorage();
  updateCreditUI();

  // Log in referral history
  const data = getReferralData();
  const entry = {
    userId: `ref_${Date.now()}`,
    name: referredName,
    signedUpAt: new Date().toISOString(),
    toppedUp: false,
    toppedUpAt: null,
  };
  data.referrals.push(entry);
  data.creditsEarned += bonus;
  data.history.unshift({
    event: 'signup',
    credits: +bonus,
    date: new Date().toLocaleString('en-PH'),
    note: `${referredName} signed up via your referral link`,
  });
  saveReferralData(data);

  showToast(`🎉 +${bonus} free credits! ${referredName} just signed up via your link.`, 'green');
  refreshReferralDashboard();
}

/**
 * Called when a referred user successfully tops up (buys credits).
 * Grants REFERRAL_TOPUP_BONUS credits to the referrer.
 * @param {string} referredName — name of the business that topped up
 */
function onReferralTopup(referredName = 'Your referral') {
  const bonus = REFERRAL_TOPUP_BONUS;
  state.credits += bonus;
  syncCreditsToStorage();
  updateCreditUI();

  // Mark the referral as topped up
  const data = getReferralData();
  const ref = data.referrals.find(r => r.name === referredName && !r.toppedUp);
  if (ref) {
    ref.toppedUp = true;
    ref.toppedUpAt = new Date().toISOString();
  }
  data.creditsEarned += bonus;
  data.history.unshift({
    event: 'topup',
    credits: +bonus,
    date: new Date().toLocaleString('en-PH'),
    note: `${referredName} topped up — bonus credits earned!`,
  });
  saveReferralData(data);

  showToast(`💳 +${bonus} credits! ${referredName} topped up via your referral.`, 'green');
  refreshReferralDashboard();
}

/** Sync state.credits to localStorage */
function syncCreditsToStorage() {
  const savedUser = JSON.parse(localStorage.getItem('postai_user') || '{}');
  savedUser.credits = state.credits;
  localStorage.setItem('postai_user', JSON.stringify(savedUser));
}

/** Update all credit display elements in the UI */
function updateCreditUI() {
  const countEl = document.getElementById('creditCount');
  if (countEl) countEl.textContent = state.credits;
  const displayEl = document.getElementById('creditDisplay');
  if (displayEl) displayEl.textContent = state.credits;
  const schedEl = document.getElementById('schedCredits');
  if (schedEl) schedEl.textContent = `${state.credits} credit${state.credits !== 1 ? 's' : ''} remaining`;
}

/** Refresh the referral dashboard widgets on Step 5 */
function refreshReferralDashboard() {
  const data = getReferralData();

  // Credits earned counter in dashboard
  const earnedEl = document.getElementById('ref-credits-earned');
  if (earnedEl) earnedEl.textContent = data.creditsEarned;

  // Businesses referred counter
  const countEl = document.getElementById('ref-biz-count');
  if (countEl) countEl.textContent = data.referrals.length;

  // History log
  const logEl = document.getElementById('ref-history-log');
  if (logEl) {
    if (data.history.length === 0) {
      logEl.innerHTML = '<p class="ref-log-empty">No referral activity yet. Share your link to start earning!</p>';
    } else {
      logEl.innerHTML = data.history.slice(0, 5).map(h => `
        <div class="ref-log-item">
          <span class="ref-log-icon">${h.event === 'signup' ? '👤' : '💳'}</span>
          <div class="ref-log-body">
            <div class="ref-log-note">${h.note}</div>
            <div class="ref-log-date">${h.date}</div>
          </div>
          <span class="ref-log-credit">+${h.credits} credits</span>
        </div>
      `).join('');
    }
  }
}

// Post content by language and theme
const postContentByLang = {
  Filipino: {
    promo: [
      { headline: '🎉 Espesyal na Alok Ngayon!', sub: 'Limitadong panahon — huwag palampasin!', caption: 'Huwag palampasin! 🎉 Espesyal na promosyon ngayon — kumita ng malaking tipid sa aming pinakamainam na alok. Mag-mensahe o bumisita para malaman ang detalye. #Promo #Sulit #[BizName]' },
      { headline: 'Malaking Benta Ngayon!', sub: 'Tipirin ang malaki ❤️', caption: 'Benta na benta tayo ngayon! 💥 Huwag palampas ang pagkakataong ito. Pumunta na sa aming tindahan at makatipid ng malaki. Available habang may stock! #BalitangBenta #[BizName]' },
      { headline: '⚡ Flash Promo!', sub: 'Ngayon lang — huwag palampasin', caption: 'Flash promo ngayon lang! ⚡ Tumawag o pumunta na — mabilis itong mauubos. Ibahagi sa mga kaibigan para mas masaya ang deal! #FlashSale #[BizName]' },
    ],
    announcement: [
      { headline: '📣 Malaking Balita!', sub: 'May bago kaming darating para sa inyo', caption: 'May bagong balita kami para sa inyo! 📣 Sobrang excited na kaming ibahagi ito. Abangan ang susunod naming post para sa lahat ng detalye. #Anunsyo #[BizName]' },
      { headline: 'Bagong Oras Simula Ngayon', sub: 'Na-update na ang aming iskedyul 🕐', caption: 'Balita para sa aming mga suki! 🕐 Bago na ang aming iskedyul para mas mapagsilbihan kayo. Bisitahin ang aming pahina para sa kumpletong impormasyon. #BagongOras #[BizName]' },
      { headline: '🌟 Lumalaki Kami!', sub: 'Kapana-panabik na mga pagbabago', caption: 'Malaking bagong pangyayari sa [BizName]! 🌟 Lubos kaming nagpapasalamat sa inyong patuloy na suporta. Dahil sa inyo, lumalaki kami! #Salamat #[BizName]' },
    ],
    holiday: [
      { headline: '🎄 Maligayang Pasko!', sub: 'Mula sa aming pamilya sa inyo', caption: 'Maligayang Pasko at Manigong Bagong Taon mula sa aming pamilya sa [BizName]! 🎄 Salamat sa inyong walang sawang suporta sa buong taon. Nawa ay puno ng pagmamahal at kasiyahan ang inyong kapistahan! #MaligayanPasko #[BizName]' },
      { headline: '🎊 Maligayang Kapistahan!', sub: 'Nawa ay puno kayo ng kagalakan at biyaya', caption: 'Ngayong kapistahan, nais naming pasalamatan ang bawat isa sa aming mga suki! 🎊 Dahil sa inyong tiwala at suporta, nananatili kaming naglilingkod. Maligayang kapistahan sa inyong lahat! #MaligayanKapistahan #[BizName]' },
      { headline: '❤️ Salamat, Suki!', sub: 'Kayo ang nagbibigay halaga sa lahat', caption: 'Sa pagdating ng bagong taon, nais naming ipaalala sa inyo kung gaano kayo kahalaga sa amin. ❤️ Ang inyong suporta ang nagbibigay inspirasyon sa amin araw-araw. Maraming salamat! #Salamat #[BizName]' },
    ],
    tips: [
      { headline: '💡 Payo ng Araw', sub: 'Kapaki-pakinabang na impormasyon mula sa amin', caption: '💡 Payo ng araw: Ang tamang pag-aalaga ay nagsisimula sa tamang kaalaman. Ibahagi namin sa inyo ang aming mga natutunan para matulungan kayong maging mas epektibo. #Payo #[BizName]' },
      { headline: 'Alam Ba Ninyo? 🤔', sub: 'Matuto ng bago ngayon', caption: 'Alam ba ninyo? 🤔 Maraming paraan para mapabuti ang inyong karanasan. Narito kami para gabayan kayo at ibahagi ang aming kaalaman. I-sundan ang aming pahina para sa mga tip araw-araw! #AlamBaNinyo #[BizName]' },
      { headline: '3 Tip na Kailangan Ninyo', sub: 'I-save ang post na ito! 📌', caption: 'I-save ninyo ito! 📌 Tatlong bagay na kailangan ninyong malaman na gagawing mas maganda ang inyong karanasan. Ibahagi rin sa inyong mga kaibigan! #Tip #[BizName]' },
    ],
    general: [
      { headline: 'Magandang Umaga! ☀️', sub: 'Handa kaming maglingkod sa inyo ngayon', caption: 'Magandang umaga sa lahat ng aming mga suki! ☀️ Handa na kaming maglingkod sa inyo ngayon. Bumisita kayo at maranasan ang aming pinakamainam na serbisyo. Kita-kits! #MagandangUmaga #[BizName]' },
      { headline: 'Bukas Na Kami! 🔓', sub: 'Pumunta na at bisitahin kami ngayon', caption: 'Bukas na kami ngayon! 🔓 Handa na ang lahat para sa inyo. Kung may kailangan kayo, nandito kami. Mag-mensahe o bumisita na! #BukasNa #[BizName]' },
      { headline: 'Kita-Kits Mamaya! 👋', sub: 'Lagi kaming narito para sa inyo', caption: 'Kita-kits mamaya! 👋 Tulad ng dati, nandito kami para sa inyo. Salamat sa inyong patuloy na tiwala at pagmamahal sa [BizName]. Lagi kayong maligayang tinatanggap! #[BizName]' },
    ],
    product: [
      { headline: '⭐ Paborito ng Mga Suki!', sub: 'Kailangan ninyong subukan ito', caption: 'Ito ang paborito ng aming mga suki! ⭐ Ang aming pinaka-popular na produkto/serbisyo ay laging available para sa inyo. Subukan ninyo at malaman kung bakit ito ang number one choice ng marami. #Bestseller #[BizName]' },
      { headline: 'Tampok: Ang Aming Pinakamainam! 🌟', sub: 'Mataas na kalidad, abot-kayang presyo', caption: 'Ipinapakilala namin ang aming pinakamainam na alok! 🌟 Kalidad na hindi mahal — iyon ang aming pangako sa bawat customer. Pumunta na at maranasan ninyo mismo. #Tampok #[BizName]' },
      { headline: 'Dapat Subukan Ito! 🔥', sub: 'Limitado ang stock', caption: 'Huwag palampasin ito! 🔥 Isa sa aming pinaka-in-demand na alok ay available pa rin ngayon. Mabilis itong nauubos, kaya pumunta na o mag-order agad. #DapatSubukan #[BizName]' },
    ],
  },
  Taglish: {
    promo: [
      { headline: '🎉 Special Offer Today!', sub: 'Limited time deal — grab it now!', caption: 'Huwag palampasin! 🎉 Special promo ngayon — kumita ng malaking tipid sa aming pinakamainam na deal. Mag-message na o bumisita para malaman ang details. #Promo #Sulit #[BizName]' },
      { headline: 'Big Sale This Week!', sub: 'Savings you\'ll love ❤️', caption: 'Sale na sale tayo ngayon! 💥 Huwag palampas ang opportunity na ito. Punta na kayo sa aming tindahan at makatipid ng malaki. Available habang may stock! #SaleAlert #[BizName]' },
      { headline: '⚡ Flash Promo Alert!', sub: 'Today only — don\'t miss it', caption: 'Flash promo ngayon lang! ⚡ Tumawag o pumunta na — mabilis itong mauubos. I-share sa inyong mga friends para mas masaya ang deal! #FlashSale #[BizName]' },
    ],
    announcement: [
      { headline: '📣 Big News!', sub: 'Something new is coming your way', caption: 'May bagong balita kami para sa inyo! 📣 Sobrang excited na kaming i-share ito. Abangan ang susunod naming post para sa lahat ng details. #Announcement #[BizName]' },
      { headline: 'New Hours Starting Soon', sub: 'Updated schedule for you 🕐', caption: 'Balita para sa aming mga suki! 🕐 Updated na ang aming schedule para mas mapagsilbihan kayo nang mas maayos. Check ang aming page para sa complete na impormasyon. #NewHours #[BizName]' },
      { headline: '🌟 We\'re Growing!', sub: 'Exciting changes ahead', caption: 'Malaking bagong news sa [BizName]! 🌟 Lubos kaming nagpapasalamat sa inyong patuloy na support. Dahil sa inyo, lumalaki kami! #Salamat #GrowingBusiness #[BizName]' },
    ],
    holiday: [
      { headline: '🎄 Happy Holidays!', sub: 'From our family to yours', caption: 'Maligayang Pasko at Happy New Year mula sa aming family sa [BizName]! 🎄 Salamat sa inyong walang sawang support sa buong taon. Nawa ay puno ng love at joy ang inyong celebration! #MaligayanPasko #[BizName]' },
      { headline: '🎊 Season\'s Greetings!', sub: 'Wishing you joy & blessings', caption: 'Ngayong holiday season, nais naming pasalamatan ang bawat isa sa aming mga suki! 🎊 Dahil sa inyong trust at support, nananatili kaming naglilingkod. Happy holidays sa inyong lahat! #HappyHolidays #[BizName]' },
      { headline: '❤️ Thank You, Suki!', sub: 'You make it all worthwhile', caption: 'Sa pagdating ng new year, nais naming ipaalala sa inyo kung gaano kayo kahalaga sa amin. ❤️ Ang inyong support ang nagbibigay inspiration sa amin araw-araw. Maraming salamat! #Salamat #[BizName]' },
    ],
    tips: [
      { headline: '💡 Quick Tip For You', sub: 'Useful advice from us', caption: '💡 Tip ng araw: Ang tamang pag-aalaga ay nagsisimula sa tamang knowledge. I-share namin sa inyo ang aming mga natutunan para matulungan kayong maging mas epektibo. #Tips #[BizName]' },
      { headline: 'Did You Know? 🤔', sub: 'Learn something new today', caption: 'Alam ba ninyo? 🤔 Maraming ways para mapabuti ang inyong experience. Nandito kami para i-guide kayo at i-share ang aming knowledge. I-follow ang aming page para sa mga kapaki-pakinabang na tips araw-araw! #DidYouKnow #[BizName]' },
      { headline: '3 Tips You Need', sub: 'Save this post! 📌', caption: 'I-save ninyo ito! 📌 Tatlong bagay na kailangan ninyong malaman na gagawing mas maganda ang inyong experience. I-share rin sa inyong mga friends! #Tips #[BizName]' },
    ],
    general: [
      { headline: 'Good Morning, Baguio! ☀️', sub: 'Ready to serve you today', caption: 'Magandang umaga sa lahat ng aming mga suki! ☀️ Handa na kaming maglingkod sa inyo ngayon. Bumisita kayo at i-experience ang aming pinakamainam na serbisyo. Kita-kits! #GoodMorning #[BizName]' },
      { headline: 'Open & Ready! 🔓', sub: 'Come visit us today', caption: 'Bukas na kami ngayon! 🔓 Ready na ang lahat para sa inyo. Kung may kailangan kayo, nandito kami. Mag-message o bumisita na! #OpenNow #[BizName]' },
      { headline: 'See You Today! 👋', sub: 'Always here for you', caption: 'Kita-kits mamaya! 👋 Tulad ng dati, nandito kami para sa inyo. Salamat sa inyong patuloy na trust at love sa [BizName]. Lagi kayong welcome! #[BizName] #SeeYouSoon' },
    ],
    product: [
      { headline: '⭐ Bestseller Alert!', sub: 'You have to try this', caption: 'Ito ang paborito ng aming mga suki! ⭐ Ang aming pinaka-popular na product/service ay laging available para sa inyo. Subukan ninyo at malaman kung bakit ito ang number one choice ng marami. #Bestseller #[BizName]' },
      { headline: 'Spotlight: Our Best! 🌟', sub: 'Premium quality, fair price', caption: 'Ipinapakilala namin ang aming pinakamainam na offer! 🌟 Quality na hindi mahal — iyon ang aming promise sa bawat customer. Pumunta na at maranasan ninyo mismo. #ProductSpotlight #[BizName]' },
      { headline: 'Must-Try This! 🔥', sub: 'Limited availability', caption: 'Huwag palampasin ito! 🔥 Isa sa aming pinaka-in-demand na offer ay available pa rin ngayon. Mabilis itong mauubos, kaya pumunta na o mag-order agad. #MustTry #[BizName]' },
    ],
  },
  English: {
    promo: [
      { headline: '🎉 Special Offer Today!', sub: 'Limited time deal — grab it now!', caption: 'Don\'t miss out! 🎉 We have a special promo running today — save big on our best deals. Message us or visit the store to find out more. #Promo #Deals #[BizName]' },
      { headline: 'Big Sale This Week!', sub: 'Savings you\'ll love ❤️', caption: 'Big sale happening now! 💥 Don\'t miss this chance to save big. Come visit us and take advantage while stocks last! #SaleAlert #[BizName]' },
      { headline: '⚡ Flash Sale Alert!', sub: 'Today only — don\'t miss it', caption: 'Flash sale today only! ⚡ Call or come in now — this won\'t last long. Share with friends to spread the savings! #FlashSale #[BizName]' },
    ],
    announcement: [
      { headline: '📣 Big News!', sub: 'Something exciting is coming your way', caption: 'We have exciting news to share with you! 📣 We can\'t wait to tell you all about it. Stay tuned for our next post with all the details. #Announcement #[BizName]' },
      { headline: 'New Hours Starting Soon', sub: 'Updated schedule for you 🕐', caption: 'Heads up, loyal customers! 🕐 We\'ve updated our schedule so we can serve you better. Check our page for the full details. #NewHours #[BizName]' },
      { headline: '🌟 We\'re Growing!', sub: 'Exciting changes ahead', caption: 'Big news at [BizName]! 🌟 We\'re so grateful for your continued support. Because of you, we\'re growing! Thank you from the bottom of our hearts. #ThankYou #GrowingBusiness #[BizName]' },
    ],
    holiday: [
      { headline: '🎄 Happy Holidays!', sub: 'From our family to yours', caption: 'Merry Christmas and Happy New Year from all of us at [BizName]! 🎄 Thank you for your unwavering support throughout the year. Wishing you a season filled with love and joy! #HappyHolidays #[BizName]' },
      { headline: '🎊 Season\'s Greetings!', sub: 'Wishing you joy & blessings', caption: 'This holiday season, we want to thank each and every one of our valued customers! 🎊 Your trust and support keep us going. Happy holidays to you all! #SeasonsGreetings #[BizName]' },
      { headline: '❤️ Thank You!', sub: 'You make it all worthwhile', caption: 'As the new year approaches, we want to remind you how much you mean to us. ❤️ Your support inspires us every single day. Thank you so much! #ThankYou #[BizName]' },
    ],
    tips: [
      { headline: '💡 Quick Tip For You', sub: 'Useful advice from our team', caption: '💡 Tip of the day: Proper care starts with the right knowledge. We\'re sharing what we\'ve learned to help you make the most of every experience. #Tips #[BizName]' },
      { headline: 'Did You Know? 🤔', sub: 'Learn something new today', caption: 'Did you know? 🤔 There are so many ways to improve your experience. We\'re here to guide you and share our expertise. Follow our page for helpful tips every day! #DidYouKnow #[BizName]' },
      { headline: '3 Tips You Need to Know', sub: 'Save this post! 📌', caption: 'Save this! 📌 Three things you need to know that will make your experience even better. Share with friends who might find this useful! #Tips #[BizName]' },
    ],
    general: [
      { headline: 'Good Morning! ☀️', sub: 'Ready to serve you today', caption: 'Good morning to all our valued customers! ☀️ We\'re ready and excited to serve you today. Come visit us and experience our best service. See you soon! #GoodMorning #[BizName]' },
      { headline: 'Open & Ready! 🔓', sub: 'Come visit us today', caption: 'We\'re open today! 🔓 Everything is ready and waiting for you. If you need anything, we\'re here. Message us or drop by anytime! #OpenNow #[BizName]' },
      { headline: 'See You Today! 👋', sub: 'Always here for you', caption: 'Hope to see you today! 👋 As always, we\'re here for you. Thank you for your continued trust and loyalty to [BizName]. You\'re always welcome here! #[BizName] #SeeYouSoon' },
    ],
    product: [
      { headline: '⭐ Customer Favorite!', sub: 'You have to try this', caption: 'This is our customers\' all-time favorite! ⭐ Our most popular product/service is always available for you. Try it and see why it\'s the number one choice for so many. #BestSeller #[BizName]' },
      { headline: 'Spotlight: Our Best! 🌟', sub: 'Premium quality, fair price', caption: 'Introducing our finest offering! 🌟 Premium quality at a fair price — that\'s our promise to every customer. Come by and experience it for yourself. #ProductSpotlight #[BizName]' },
      { headline: 'Must-Try This! 🔥', sub: 'Limited availability', caption: 'Don\'t miss this one! 🔥 One of our most in-demand items is still available today. It sells out fast, so come in or order now before it\'s gone. #MustTry #[BizName]' },
    ],
  },
};

// Legacy alias — uses Taglish by default
const postContent = {
  promo: [
    { headline: '🎉 Special Offer Today!', sub: 'Limited time deal — grab it now!', caption: 'Huwag palampasin! 🎉 Special promo ngayon — kumita ng malaking tipid sa aming pinakamainam na deal. Mag-message na o bumisita para malaman ang detalye. #Promo #Sulit #[BizName]' },
    { headline: 'Big Sale This Week!', sub: 'Savings you\'ll love ❤️', caption: 'Sale na sale tayo ngayon! 💥 Huwag palampas ang pagkakataong ito. Punta na kayo sa aming tindahan at makatipid ng malaki. Available habang may stock! #SaleAlert #[BizName] #Baguio' },
    { headline: '⚡ Flash Promo Alert!', sub: 'Today only — don\'t miss it', caption: 'Flash promo ngayon lang! ⚡ Tumawag o pumunta na — mabilis itong mauubos. Ibahagi sa mga kaibigan para mas masaya ang deal! #FlashSale #[BizName]' },
  ],
  announcement: [
    { headline: '📣 Big News!', sub: 'Something new is coming your way', caption: 'May bagong balita kami para sa inyo! 📣 Sobrang excited na kaming ibahagi ito. Abangan ang susunod naming post para sa lahat ng detalye. #Announcement #[BizName]' },
    { headline: 'New Hours Starting Soon', sub: 'Updated schedule for you 🕐', caption: 'Balita para sa aming mga suki! 🕐 Bago na ang aming schedule para mas mapagsilbihan kayo. Bisitahin ang aming pahina para sa kumpletong impormasyon. #NewHours #[BizName]' },
    { headline: '🌟 We\'re Growing!', sub: 'Exciting changes ahead', caption: 'Malaking bagong pangyayari sa [BizName]! 🌟 Lubos kaming nagpapasalamat sa inyong patuloy na suporta. Dahil sa inyo, lumalaki kami! #Salamat #GrowingBusiness #[BizName]' },
  ],
  holiday: [
    { headline: '🎄 Happy Holidays!', sub: 'From our family to yours', caption: 'Maligayang Pasko at Manigong Bagong Taon mula sa aming pamilya sa [BizName]! 🎄 Salamat sa inyong walang sawang suporta sa buong taon. Nawa ay puno ng pagmamahal at kasiyahan ang inyong kapistahan! #MaligayanPasko #[BizName]' },
    { headline: '🎊 Season\'s Greetings!', sub: 'Wishing you joy & blessings', caption: 'Ngayong kapistahan, nais naming pasalamatan ang bawat isa sa aming mga suki! 🎊 Dahil sa inyong tiwala at suporta, nananatili kaming naglilingkod. Maligayang kapistahan sa inyong lahat! #HappyHolidays #[BizName]' },
    { headline: '❤️ Thank You, Suki!', sub: 'You make it all worthwhile', caption: 'Sa pagdating ng bagong taon, nais naming ipaalala sa inyo kung gaano kayo kahalaga sa amin. ❤️ Ang inyong suporta ang nagbibigay inspirasyon sa amin araw-araw. Maraming salamat! #Salamat #[BizName]' },
  ],
  tips: [
    { headline: '💡 Quick Tip For You', sub: 'Useful advice from us', caption: '💡 Tip ng araw: Ang tamang pag-aalaga ay nagsisimula sa tamang kaalaman. Ibahagi namin sa inyo ang aming mga natutunan para matulungan kayong mas maging epektibo. #Tips #[BizName] #LifeHack' },
    { headline: 'Did You Know? 🤔', sub: 'Learn something new today', caption: 'Alam ba ninyo? 🤔 Maraming paraan para mapabuti ang inyong karanasan. Narito kami para gabayan kayo at ibahagi ang aming kaalaman. I-follow ang aming pahina para sa mga kapaki-pakinabang na tips araw-araw! #DidYouKnow #[BizName]' },
    { headline: '3 Tips You Need', sub: 'Save this post! 📌', caption: 'I-save ninyo ito! 📌 Tatlong bagay na kailangan ninyong malaman na gagawing mas maganda ang inyong karanasan. Ibahagi rin sa inyong mga kaibigan! #Tips #[BizName] #MustKnow' },
  ],
  general: [
    { headline: 'Good Morning, Baguio! ☀️', sub: 'Ready to serve you today', caption: 'Magandang umaga sa lahat ng aming mga suki! ☀️ Handa na kaming maglingkod sa inyo ngayon. Bumisita kayo at maranasan ang aming pinakamainam na serbisyo. Kita-kits! #GoodMorning #[BizName] #Baguio' },
    { headline: 'Open & Ready! 🔓', sub: 'Come visit us today', caption: 'Bukas na kami ngayon! 🔓 Handa na ang lahat para sa inyo. Kung may kailangan kayo, nandito kami. Mag-message o bumisita na! #OpenNow #[BizName]' },
    { headline: 'See You Today! 👋', sub: 'Always here for you', caption: 'Kita-kits mamaya! 👋 Tulad ng dati, nandito kami para sa inyo. Salamat sa inyong patuloy na tiwala at pagmamahal sa [BizName]. Lagi kayong maligayang tinatanggap! #[BizName] #SeeYouSoon' },
  ],
  product: [
    { headline: '⭐ Bestseller Alert!', sub: 'You have to try this', caption: 'Ito ang paborito ng aming mga suki! ⭐ Ang aming pinaka-popular na produkto/serbisyo ay laging available para sa inyo. Subukan ninyo at malaman kung bakit ito ang number one choice ng marami. #Bestseller #[BizName]' },
    { headline: 'Spotlight: Our Best! 🌟', sub: 'Premium quality, fair price', caption: 'Ipinapakilala namin ang aming pinakamainam na alok! 🌟 Quality na hindi mahal — iyon ang aming pangako sa bawat customer. Pumunta na at maranasan ninyo mismo. #ProductSpotlight #[BizName]' },
    { headline: 'Must-Try This! 🔥', sub: 'Limited availability', caption: 'Huwag palampasin ito! 🔥 Isa sa aming pinaka-in-demand na alok ay available pa rin ngayon. Mabilis itong nauubos, kaya pumunta na o mag-order agad. #MustTry #[BizName] #Baguio' },
  ],
};

// ===== NAVIGATION =====
function goTo(step) {
  if (!validateStep(state.currentStep)) return;

  const screens = document.querySelectorAll('.step-screen');
  screens.forEach(s => s.classList.remove('active'));

  const dots = document.querySelectorAll('.step-dot');
  const lines = document.querySelectorAll('.step-line');

  // Mark previous steps done
  dots.forEach((dot, i) => {
    const n = i + 1;
    dot.classList.remove('active', 'done');
    if (n < step) dot.classList.add('done');
    else if (n === step) dot.classList.add('active');
  });

  lines.forEach((line, i) => {
    line.classList.toggle('done', i < step - 1);
  });

  document.getElementById(`step${step}`).classList.add('active');
  state.currentStep = step;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (step === 4) startGeneration();
}

function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('bizName').value.trim();
    if (!name) { showToast('Please enter your business name', 'yellow'); document.getElementById('bizName').focus(); return false; }
    if (!state.category) { showToast('Please select a business category', 'yellow'); return false; }
    state.bizName = name;
    updatePreviewName();
  }
  if (step === 2) {
    if (!state.fbConnected) { showToast('Please connect your Facebook Page first', 'yellow'); return false; }
  }
  if (step === 3) {
    if (!state.theme) { showToast('Please select a content theme', 'yellow'); return false; }
    state.context = document.getElementById('contextInput')?.value?.trim() || '';
  }
  return true;
}

// ===== LIVE PREVIEW UPDATE =====
function updateLivePreview() {
  const name = document.getElementById('bizName')?.value?.trim() || 'Your Business';
  const nameEl = document.getElementById('s1FbName');
  if (nameEl) nameEl.textContent = name || 'Your Business';
  // Update headline in image
  const headline = document.getElementById('s1ImgHeadline');
  if (headline && name) {
    const words = name.toUpperCase().split(' ');
    headline.innerHTML = words.slice(0,2).join(' ') + (words.length > 2 ? ',<br/>' + words.slice(2).join(' ') + '!' : ',<br/>ARAW-ARAW!');
  }
}

// ===== STEP 1 handlers =====
function selectCat(btn) {
  document.querySelectorAll('.s1-cat').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.category = btn.dataset.val;
  // Update food emoji in preview based on category
  const emojis = { 'Food & Carinderia':'🍲', 'Salon & Beauty':'✂️', 'Hardware Store':'🔧', 'Resto-Bar':'🍻', 'Clothing & Fashion':'👗', 'Sari-Sari Store':'🛒', 'Other':'🏪' };
  const foodEl = document.querySelector('.s1-fb-food-emoji');
  if (foodEl) foodEl.textContent = emojis[state.category] || '🍲';
  const avatarEl = document.getElementById('s1Avatar');
  if (avatarEl) avatarEl.textContent = emojis[state.category] || '🍲';
}

function selectTone(btn) {
  document.querySelectorAll('.s1-tone').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.tone = btn.dataset.val;
}

function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = document.getElementById('logoImg');
    const placeholder = document.getElementById('logoPlaceholder');
    const avatarEl = document.getElementById('s1Avatar');
    if (img) { img.src = ev.target.result; img.style.display = 'block'; }
    if (placeholder) placeholder.style.display = 'none';
    if (avatarEl) { avatarEl.style.background = 'var(--gray-100)'; avatarEl.innerHTML = `<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`; }
    showToast('Logo uploaded!', 'green');
  };
  reader.readAsDataURL(file);
}

// ===== PRE-FILL FROM SAVED BRAND KIT =====
function loadSavedBrandKit() {
  const user = JSON.parse(localStorage.getItem('postai_user') || '{}');
  if (!user.bizName) return;

  // Populate state
  state.bizName = user.bizName;
  state.category = user.category || '';
  state.tone = user.tone || 'Friendly';
  state.language = user.language || 'Filipino';

  // Fill form fields
  const bizInput = document.getElementById('bizName');
  if (bizInput) bizInput.value = user.bizName;

  // Select category button
  if (user.category) {
    document.querySelectorAll('.s1-cat').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === user.category);
    });
    const emojis = { 'Food & Carinderia':'🍲','Salon & Beauty':'✂️','Hardware Store':'🔧','Resto-Bar':'🍻','Clothing & Fashion':'👗','Sari-Sari Store':'🛒','Other':'🏪' };
    const foodEl = document.querySelector('.s1-fb-food-emoji');
    if (foodEl) foodEl.textContent = emojis[user.category] || '🍲';
    const avatarEl = document.getElementById('s1Avatar');
    if (avatarEl) avatarEl.textContent = emojis[user.category] || '🍲';
  }

  // Select tone button
  if (user.tone) {
    document.querySelectorAll('.s1-tone').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === user.tone);
    });
  }

  // Set language selector on step 3 to match saved preference
  if (user.language) {
    document.querySelectorAll('.sx-lang').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === user.language);
    });
  }

  // Restore logo if saved
  if (user.logoDataUrl) {
    const img = document.getElementById('logoImg');
    const placeholder = document.getElementById('logoPlaceholder');
    const avatarEl = document.getElementById('s1Avatar');
    if (img) { img.src = user.logoDataUrl; img.style.display = 'block'; }
    if (placeholder) placeholder.style.display = 'none';
    if (avatarEl) {
      avatarEl.style.background = 'var(--gray-100)';
      avatarEl.innerHTML = `<img src="${user.logoDataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
    }
  }

  updateLivePreview();

  // Pre-populate Step 2 Facebook connected state if previously connected
  if (user.fbConnected) {
    state.fbConnected = true;
    const pageName = document.getElementById('pageName');
    if (pageName) pageName.textContent = user.fbPageName || user.bizName || 'Your Business';
    const connectCard = document.getElementById('fbConnectCard');
    const connectedCard = document.getElementById('fbConnected');
    const nextBtn = document.getElementById('step2Next');
    if (connectCard) connectCard.style.display = 'none';
    if (connectedCard) connectedCard.style.display = 'block';
    if (nextBtn) nextBtn.disabled = false;
  }

  // Skip completed steps — jump to the first step that still needs action
  if (user.brandKitComplete) {
    setTimeout(() => {
      if (user.fbConnected) {
        // Both done — land directly on content theme selection
        goTo(3);
        showToast(`✓ Brand kit loaded for ${user.bizName}`, 'green');
      } else {
        // Brand kit done, Facebook not yet connected — skip to Step 2
        goTo(2);
        showToast('Brand kit ready — now connect your Facebook Page', 'blue');
      }
    }, 0);
  }
}

// ===== STEP 1: BRAND KIT =====
document.addEventListener('DOMContentLoaded', () => {
  loadSavedBrandKit();
  applyCalendarUrlParams();
  // Legacy support — old chips
  document.querySelectorAll('.cat-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.category = chip.dataset.val;
    });
  });

  document.querySelectorAll('.tone-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.tone-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.tone = chip.dataset.val;
    });
  });

  // Logo upload (legacy)
  const logoFile = document.getElementById('logoFile');
  const logoDrop = document.getElementById('logoDrop');
  const logoPreview = document.getElementById('logoPreview');

  logoFile?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      logoPreview.innerHTML = `<img src="${ev.target.result}" alt="Logo" />`;
      logoPreview.classList.add('has-image');
      showToast('Logo uploaded!', 'green');
    };
    reader.readAsDataURL(file);
  });

  logoDrop?.addEventListener('dragover', (e) => { e.preventDefault(); logoPreview.style.borderColor = 'var(--blue-500)'; });
  logoDrop?.addEventListener('dragleave', () => { logoPreview.style.borderColor = ''; });
  logoDrop?.addEventListener('drop', (e) => {
    e.preventDefault();
    logoPreview.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      logoPreview.innerHTML = `<img src="${ev.target.result}" alt="Logo" />`;
      logoPreview.classList.add('has-image');
    };
    reader.readAsDataURL(file);
  });

  // Color pickers
  const colorPrimary = document.getElementById('colorPrimary');
  const colorSecondary = document.getElementById('colorSecondary');
  colorPrimary?.addEventListener('input', (e) => {
    state.colorPrimary = e.target.value;
    document.getElementById('hexPrimary').textContent = e.target.value;
    updatePreviewColors();
  });
  colorSecondary?.addEventListener('input', (e) => {
    state.colorSecondary = e.target.value;
    document.getElementById('hexSecondary').textContent = e.target.value;
  });

  // Theme grid
  document.querySelectorAll('.theme-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.theme = card.dataset.theme;
      state.themeLabel = card.dataset.label;
      document.getElementById('step3Next').disabled = false;

      // Show context input
      const ctx = document.getElementById('themeContext');
      const ctxLabel = document.getElementById('contextLabel');
      const tip = document.getElementById('contextTip');
      ctx.style.display = 'block';

      const labels = {
        promo: { label: 'What\'s the promo? (optional)', tip: '💡 e.g. "10% off all items until Sunday" or "Buy 2 get 1 free on all drinks"' },
        announcement: { label: 'What\'s the announcement? (optional)', tip: '💡 e.g. "Now open on Sundays, 8am–4pm"' },
        holiday: { label: 'Any specific message? (optional)', tip: '💡 e.g. "Thanks for your support this year!" — or leave blank for a general greeting' },
        tips: { label: 'What topic? (optional)', tip: '💡 e.g. "Tips for choosing the right hair color" or leave blank' },
        general: { label: 'Anything specific to share? (optional)', tip: '💡 e.g. "Opening at 9am today" or just leave blank' },
        product: { label: 'Which product or service? (optional)', tip: '💡 e.g. "Chicken Adobo meal, ₱85 with rice and drink"' },
      };
      const cfg = labels[state.theme];
      if (ctxLabel) ctxLabel.innerHTML = cfg.label;
      if (tip) tip.textContent = cfg.tip;
    });
  });

  // Caption edit live sync
  document.getElementById('captionEdit')?.addEventListener('input', (e) => {
    document.getElementById('previewCaption').textContent = e.target.value;
  });
  document.getElementById('headlineEdit')?.addEventListener('input', (e) => {
    document.getElementById('previewHeadline').textContent = e.target.value;
  });
  document.getElementById('subEdit')?.addEventListener('input', (e) => {
    document.getElementById('previewSub').textContent = e.target.value;
  });

  // Schedule chips
  document.querySelectorAll('.sched-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.sched-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.scheduleType = chip.dataset.val;
      const custom = document.getElementById('customTime');
      if (custom) custom.style.display = chip.dataset.val === 'custom' ? 'block' : 'none';
    });
  });
});

// ===== NEW STEP HELPERS =====
function selectTheme(btn) {
  document.querySelectorAll('.sx-theme').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.theme = btn.dataset.theme;
  state.themeLabel = btn.dataset.label;
  document.getElementById('step3Next').disabled = false;

  const ctx = document.getElementById('themeContext');
  if (ctx) ctx.style.display = 'block';
  const langField = document.getElementById('langField');
  if (langField) langField.style.display = 'block';
  const tips = { promo:'💡 e.g. "10% off all items until Sunday"', announcement:'💡 e.g. "Now open on Sundays, 8am–4pm"', holiday:'💡 e.g. "Thanks for your support this year!"', tips:'💡 e.g. "Tips for choosing the right hair color"', general:'💡 e.g. "Opening at 9am today"', product:'💡 e.g. "Chicken Adobo meal, ₱85 with rice and drink"' };
  const tipEl = document.getElementById('contextTip');
  if (tipEl) tipEl.textContent = tips[state.theme] || '💡 Leave blank for a general post.';
}

// ===== IMAGE OPTION =====
function selectImgOpt(btn) {
  document.querySelectorAll('.sx-img-opt').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.imageType = btn.dataset.val;
  const uploadArea = document.getElementById('imgUploadArea');
  if (uploadArea) uploadArea.style.display = btn.dataset.val === 'upload' ? 'block' : 'none';

  if (btn.dataset.val === 'ai') {
    // Restore the AI-generated gradient image
    const imgArea = document.getElementById('previewImageInner');
    if (imgArea) {
      imgArea.style.backgroundImage = '';
      imgArea.style.backgroundSize = '';
      imgArea.style.backgroundPosition = '';
      updatePreviewColors();
    }
    const textLayer = document.querySelector('.sx-fpc-img-text');
    if (textLayer) { textLayer.style.display = ''; textLayer.style.textShadow = ''; }
    const emojiEl = document.getElementById('previewLogoEmoji');
    if (emojiEl) emojiEl.style.display = '';
    state.uploadedImageUrl = '';
  }
}

function handlePostImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) { showToast('Image must be under 10MB', 'yellow'); return; }

  const reader = new FileReader();
  reader.onload = (ev) => {
    state.uploadedImageUrl = ev.target.result;

    // Update the FB post preview image area
    const imgArea = document.getElementById('previewImageInner');
    if (imgArea) {
      imgArea.style.background = 'none';
      imgArea.style.backgroundImage = `url(${ev.target.result})`;
      imgArea.style.backgroundSize = 'cover';
      imgArea.style.backgroundPosition = 'center';
    }
    // Hide the text/emoji overlay so the photo shows cleanly
    const textLayer = document.querySelector('.sx-fpc-img-text');
    if (textLayer) textLayer.style.display = 'none';
    const emojiEl = document.getElementById('previewLogoEmoji');
    if (emojiEl) emojiEl.style.display = 'none';

    // Show thumbnail in the drop zone
    const dropZone = document.getElementById('imgDropZone');
    if (dropZone) {
      dropZone.style.background = `url(${ev.target.result}) center/cover no-repeat`;
      dropZone.innerHTML = `<div class="sx-img-uploaded-badge">✓ Photo uploaded</div>
        <button class="sx-img-remove" onclick="event.stopPropagation();removeUploadedImage()">✕ Remove</button>`;
    }
    showToast('✓ Photo uploaded!', 'green');
  };
  reader.readAsDataURL(file);
}

function removeUploadedImage() {
  state.uploadedImageUrl = '';
  // Reset drop zone
  const dropZone = document.getElementById('imgDropZone');
  if (dropZone) {
    dropZone.style.background = '';
    dropZone.innerHTML = `
      <div class="sx-img-drop-icon">📷</div>
      <div class="sx-img-drop-text">Click to upload a photo</div>
      <div class="sx-img-drop-hint">JPG, PNG — max 10MB</div>`;
  }
  // Restore AI image
  const aiBtn = document.querySelector('.sx-img-opt[data-val="ai"]');
  if (aiBtn) selectImgOpt(aiBtn);
}

// ===== CALENDAR HOLIDAY URL PRE-FILL =====
function applyCalendarUrlParams() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('holiday')) return;

  const holidayName = params.get('holiday') || '';
  const holidayEmoji = params.get('emoji') || '🎊';

  // If brand kit is complete, we land on step 3 — select holiday theme + pre-fill context
  // If not, wait until they get to step 3
  function tryApplyHoliday() {
    const holidayBtn = document.querySelector('.sx-theme[data-theme="holiday"]');
    if (!holidayBtn) return;
    holidayBtn.click(); // selects holiday theme
    state.theme = 'holiday';
    state.themeLabel = 'Holiday Greeting';
    document.getElementById('step3Next').disabled = false;

    const langField = document.getElementById('langField');
    if (langField) langField.style.display = 'block';

    const ctxInput = document.getElementById('contextInput');
    if (ctxInput) {
      ctxInput.value = `${holidayEmoji} ${holidayName}`;
      ctxInput.placeholder = `e.g. ${holidayEmoji} ${holidayName} — share your holiday greetings!`;
    }

    // Show a tip banner
    const existing = document.getElementById('holidayUrlBanner');
    if (!existing) {
      const banner = document.createElement('div');
      banner.id = 'holidayUrlBanner';
      banner.style.cssText = 'background:#fef9c3;border:1px solid #fde047;border-radius:10px;padding:10px 14px;font-size:13px;font-weight:600;color:#92400e;display:flex;align-items:center;gap:8px;margin-top:12px;';
      banner.innerHTML = `<span style="font-size:18px">${holidayEmoji}</span> Creating a post for <strong>${holidayName}</strong> — PostAI will write a holiday-themed caption for you!`;
      const themeCtx = document.getElementById('themeContext');
      if (themeCtx) themeCtx.insertAdjacentElement('afterend', banner);
    }
  }

  // Try immediately (user arrived on step 3), retry once if not there yet
  setTimeout(tryApplyHoliday, 100);
}

function selectLang(btn) {
  document.querySelectorAll('.sx-lang').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.language = btn.dataset.val;
}

function selectSched(btn) {
  document.querySelectorAll('.sx-sched').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  state.scheduleType = btn.dataset.val;
  const custom = document.getElementById('customTime');
  if (custom) custom.style.display = btn.dataset.val === 'custom' ? 'block' : 'none';
}

// ===== STEP 2: FACEBOOK CONNECT =====
function simulateFbConnect() {
  const btn = document.getElementById('fbConnectBtn');
  btn.disabled = true;
  btn.innerHTML = '<span style="animation:spin 1s linear infinite;display:inline-block">⟳</span> Connecting…';

  // Simulate OAuth popup delay
  setTimeout(() => {
    const bizName = state.bizName || document.getElementById('bizName')?.value?.trim() || 'Your Business';
    document.getElementById('pageName').textContent = bizName;
    document.getElementById('fbConnectCard').style.display = 'none';
    document.getElementById('fbConnected').style.display = 'block';
    document.getElementById('step2Next').disabled = false;
    state.fbConnected = true;
    // Persist connection so user never needs to re-connect
    const savedUser = JSON.parse(localStorage.getItem('postai_user') || '{}');
    savedUser.fbConnected = true;
    savedUser.fbPageName = bizName;
    localStorage.setItem('postai_user', JSON.stringify(savedUser));
    showToast('✓ Facebook Page connected!', 'green');
  }, 2000);
}

function showPagePicker() {
  showToast('Page picker coming soon — you only have one page connected', 'blue');
}

// ===== STEP 4: AI GENERATION =====
function startGeneration() {
  const genState = document.getElementById('generatingState');
  const prevState = document.getElementById('previewState');
  genState.style.display = 'flex';
  prevState.style.display = 'none';

  const steps = ['gStep1', 'gStep2', 'gStep3', 'gStep4'];
  let i = 0;

  steps.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active', 'done');
  });
  document.getElementById('gStep1')?.classList.add('active');

  const interval = setInterval(() => {
    if (i < steps.length) {
      if (i > 0) {
        document.getElementById(steps[i - 1])?.classList.remove('active');
        document.getElementById(steps[i - 1])?.classList.add('done');
      }
      document.getElementById(steps[i])?.classList.add('active');
      i++;
    } else {
      clearInterval(interval);
      document.getElementById(steps[steps.length - 1])?.classList.remove('active');
      document.getElementById(steps[steps.length - 1])?.classList.add('done');
      setTimeout(() => showPreview(), 400);
    }
  }, 700);
}

function showPreview() {
  state.regenCount = 0;
  state.imageType = 'ai';
  state.uploadedImageUrl = '';
  document.getElementById('regenCount').textContent = '0';
  // Reset image option UI to AI
  document.querySelectorAll('.sx-img-opt').forEach(b => b.classList.remove('active'));
  document.querySelector('.sx-img-opt[data-val="ai"]')?.classList.add('active');
  const uploadArea = document.getElementById('imgUploadArea');
  if (uploadArea) uploadArea.style.display = 'none';
  populatePost(0);
  document.getElementById('generatingState').style.display = 'none';
  document.getElementById('previewState').style.display = 'block';
  updateCreditUI();
  updatePreviewName();
  updatePreviewColors();
}

function populatePost(variantIndex) {
  const theme = state.theme || 'general';
  const lang = state.language || 'Filipino';
  const langContent = postContentByLang[lang] || postContentByLang.Taglish;
  const variants = langContent[theme] || langContent.general;
  const content = variants[variantIndex % variants.length];
  const name = state.bizName || 'Your Business';

  const headline = content.headline;
  const sub = content.sub;
  const caption = content.caption.replace(/\[BizName\]/g, name);

  document.getElementById('previewHeadline').textContent = headline;
  document.getElementById('previewSub').textContent = sub;
  document.getElementById('previewCaption').textContent = caption;
  document.getElementById('headlineEdit').value = headline;
  document.getElementById('subEdit').value = sub;
  document.getElementById('captionEdit').value = caption;
}

function updatePreviewName() {
  const name = state.bizName || document.getElementById('bizName')?.value?.trim() || 'Your Business';
  const el = document.getElementById('previewName');
  if (el) el.textContent = name;
  const schedPage = document.getElementById('schedPage');
  if (schedPage) schedPage.textContent = name;
}

function updatePreviewColors() {
  const inner = document.getElementById('previewImageInner');
  if (inner) {
    inner.style.background = `linear-gradient(135deg, ${state.colorPrimary}, ${shadeColor(state.colorPrimary, 40)})`;
  }
}

function shadeColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00ff) + amount);
  const b = Math.min(255, (num & 0x0000ff) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

// ===== REGENERATE =====
function regeneratePost() {
  const btn = document.getElementById('regenBtn');
  const icon = document.getElementById('regenBtnIcon');
  btn.disabled = true;
  icon.style.animation = 'spin 0.8s linear infinite';

  setTimeout(() => {
    state.regenCount++;
    document.getElementById('regenCount').textContent = state.regenCount;
    populatePost(state.regenCount);
    updatePreviewColors();
    btn.disabled = false;
    icon.style.animation = '';
    showToast('↻ New version generated — free of charge!', 'blue');
  }, 1200);
}

// ===== DOWNLOAD POST =====
function downloadPost() {
  showToast('⬇ Downloading post image…', 'blue');
  setTimeout(() => showToast('✓ Image saved to Downloads', 'green'), 1500);
}

// ===== APPROVE POST =====
function approvePost() {
  // Decrement credits
  state.credits--;
  syncCreditsToStorage();
  updateCreditUI();

  // Build scheduled time
  const now = new Date();
  const schedHour = now.getHours() < 10 ? 10 : now.getHours() < 18 ? 12 : 20;
  const schedDate = new Date(now);
  schedDate.setHours(schedHour, 0, 0);
  const opts = { weekday: 'short', month: 'short', day: 'numeric' };
  const timeStr  = schedDate.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
  const dateStr  = schedDate.toLocaleDateString('en-PH', opts);
  const schedStr = `${dateStr}, ${timeStr} PHT`;

  document.getElementById('schedTime').textContent = schedStr;
  updateCreditUI();

  // Theme icons map
  const themeIcons = { promo:'🎉', announcement:'📣', holiday:'🎊', tips:'💡', general:'📝', product:'⭐' };

  // Save post to localStorage so it appears in the dashboard
  const post = {
    id:           Date.now(),
    theme:        state.themeLabel || state.theme || 'Post',
    themeIcon:    themeIcons[state.theme] || '📝',
    caption:      document.getElementById('captionEdit')?.value || document.getElementById('previewCaption')?.textContent || '',
    headline:     document.getElementById('headlineEdit')?.value || '',
    scheduledFor: schedStr,
    page:         state.bizName || savedUser.bizName || 'Your Page',
    language:     state.language || 'Filipino',
    status:       'upcoming',
    createdAt:    new Date().toISOString(),
  };
  const posts = JSON.parse(localStorage.getItem('postai_posts') || '[]');
  posts.unshift(post);
  localStorage.setItem('postai_posts', JSON.stringify(posts));

  goTo(5);
  showToast('🚀 Post approved and scheduled!', 'green');
  refreshReferralDashboard();
}

// ===== SUCCESS SCREEN =====
function copyReferral() {
  navigator.clipboard?.writeText('https://postai.ph/ref/nanay123').catch(() => {});
  showToast('✓ Referral link copied!', 'green');
}
function shareViaMessenger() { showToast('Opening Facebook Messenger…', 'blue'); }
function shareViaWhatsApp() { showToast('Opening WhatsApp…', 'blue'); }

function makeAnother() {
  state.theme = '';
  state.regenCount = 0;

  document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
  document.getElementById('step3Next').disabled = true;
  const ctx = document.getElementById('themeContext');
  if (ctx) ctx.style.display = 'none';

  goTo(3);
}

// ===== TOAST =====
function showToast(msg, type = 'green') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast toast--${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}
