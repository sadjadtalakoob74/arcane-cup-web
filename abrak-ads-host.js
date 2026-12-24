/* Arcane Cup placements for Abrak house ads. */
(function () {
  var lastInterstitial = 0;
  var ready = false;
  var lastScreen = 'menu';
  var pendingScreen = '';
  var GEM_REWARD_KEY = 'arcaneCup.abrakGemReward.v1';
  var GEM_REWARD_LIMIT = 3;
  var GEM_REWARD_LOCK_MS = 86400000;

  function bazaar() {
    try {
      return !!(window.AndroidBilling && !AndroidBilling.isAvailable());
    } catch (_) {
      return false;
    }
  }

  function currentLanguage() {
    try {
      if (typeof settings !== 'undefined' && settings && (settings.language === 'fa' || settings.language === 'en')) {
        return settings.language;
      }
    } catch (_) {}
    try {
      var saved = JSON.parse(localStorage.getItem('arcaneCup.settings.v2') || 'null');
      if (saved && (saved.language === 'fa' || saved.language === 'en')) {
        if (saved.language === 'fa' && saved.languageChosen !== true && primaryLanguage() === 'en') return 'en';
        return saved.language;
      }
    } catch (_) {}
    return primaryLanguage();
  }

  function primaryLanguage() {
    var primary = 'en';
    try {
      primary = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    } catch (_) {}
    var lang = String(primary || '').toLowerCase().replace(/_/g, '-');
    return (lang === 'fa' || lang.indexOf('fa-') === 0) ? 'fa' : 'en';
  }

  function fa() {
    return String(currentLanguage()).toLowerCase().indexOf('fa') === 0;
  }

  function cssHref() {
    return 'abrak-ads.css?v=16';
  }

  function readGemReward() {
    try {
      var saved = JSON.parse(localStorage.getItem(GEM_REWARD_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return {
          claims: Math.max(0, Number(saved.claims) || 0),
          windowStart: Math.max(0, Number(saved.windowStart) || 0),
          lockUntil: Math.max(0, Number(saved.lockUntil) || 0),
        };
      }
    } catch (_) {}
    return { claims: 0, windowStart: 0, lockUntil: 0 };
  }

  function writeGemReward(state) {
    try { localStorage.setItem(GEM_REWARD_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function refreshGemReward(now) {
    now = now || Date.now();
    var state = readGemReward();
    var expiredLock = state.lockUntil && now >= state.lockUntil;
    var expiredWindow = !state.lockUntil && state.windowStart && now - state.windowStart >= GEM_REWARD_LOCK_MS;
    if (expiredLock || expiredWindow) {
      state = { claims: 0, windowStart: 0, lockUntil: 0 };
      writeGemReward(state);
    }
    return state;
  }

  function gemRewardLocked(now) {
    var state = refreshGemReward(now);
    return !!(state.lockUntil && (now || Date.now()) < state.lockUntil);
  }

  function recordGemReward() {
    var now = Date.now();
    var state = refreshGemReward(now);
    if (state.lockUntil && now < state.lockUntil) return state;
    if (!state.windowStart) state.windowStart = now;
    state.claims += 1;
    if (state.claims >= GEM_REWARD_LIMIT) state.lockUntil = now + GEM_REWARD_LOCK_MS;
    writeGemReward(state);
    return state;
  }

  function syncShopAbrakBoard() {
    var board = document.querySelector('.shopAbrakBoard');
    if (!board) return;
    var locked = gemRewardLocked();
    board.classList.toggle('hidden', locked);
    var shopBtn = document.getElementById('btnShopAbrakReward');
    if (shopBtn) shopBtn.disabled = locked;
  }

  async function start() {
    if (!window.AbrakAds) return;
    await AbrakAds.init({
      hostAppId: 'arcane-cup',
      locale: currentLanguage(),
      bazaar: bazaar(),
      cssHref: cssHref(),
      logoUrl: 'icons/abrak-studio.png',
      iconMap: {
        mytasks: 'portfolio/mytasks.png',
        tiggylucky: 'portfolio/tiggylucky.png',
        winterhollow: 'portfolio/winterhollow.png',
        torch: 'portfolio/torch.png',
        'riddle-diary': 'portfolio/riddle-diary.png',
        'aura-daily': 'portfolio/aura-daily.png',
        'arcane-cup': 'icon.png',
      },
    });
    ready = true;
    paint(pendingScreen || lastScreen || 'menu');
    pendingScreen = '';
    var energyBtn = document.getElementById('btnEnergyAd');
    if (energyBtn) {
      energyBtn.disabled = false;
      energyBtn.textContent = fa() ? 'دیدن برنامه ابرک · انرژی' : 'SEE ABRAK APP · ENERGY';
    }
    var shopBtn = document.getElementById('btnShopAbrakReward');
    if (shopBtn) {
      shopBtn.textContent = fa() ? 'دیدن برنامه ابرک · ۸۰ الماس' : 'SEE ABRAK APP · 80 GEMS';
    }
    syncShopAbrakBoard();
  }

  function paint(name) {
    if (name) lastScreen = name;
    if (!ready || !window.AbrakAds) {
      pendingScreen = name || pendingScreen;
      return;
    }
    var slotId = name === 'menu' ? 'abrakAdMenu' : name === 'pause' ? 'abrakAdPause' : name === 'end' ? 'abrakAdEnd' : name === 'shop' ? 'abrakAdShop' : '';
    if (!slotId) return;
    var slot = document.getElementById(slotId);
    if (!slot) return;
    if (name === 'shop') syncShopAbrakBoard();
    if (typeof AbrakAds.setLocale === 'function') AbrakAds.setLocale(currentLanguage());
    if (name === 'shop') {
      var painted = null;
      if (typeof AbrakAds.collage === 'function') painted = AbrakAds.collage(slot);
      if (!painted && typeof AbrakAds.grid === 'function') painted = AbrakAds.grid(slot);
      if (!painted) AbrakAds.banner(slot, { format: 'banner' });
    } else AbrakAds.banner(slot, { format: 'banner' });
  }

  function setLanguage(lang) {
    var next = lang === 'fa' ? 'fa' : 'en';
    if (window.AbrakAds && typeof AbrakAds.setLocale === 'function') AbrakAds.setLocale(next);
    var isFa = next === 'fa';
    var energyBtn = document.getElementById('btnEnergyAd');
    if (energyBtn) energyBtn.textContent = isFa ? 'دیدن برنامه ابرک · انرژی' : 'SEE ABRAK APP · ENERGY';
    var shopBtn = document.getElementById('btnShopAbrakReward');
    if (shopBtn) shopBtn.textContent = isFa ? 'دیدن برنامه ابرک · ۸۰ الماس' : 'SEE ABRAK APP · 80 GEMS';
    if (!ready) return;
    paint('menu');
    paint('pause');
    paint('end');
    paint('shop');
    paint(lastScreen);
  }

  async function onScreen(name) {
    paint(name);
    if (name !== 'end' || !ready || !window.AbrakAds) return;
    lastInterstitial = Date.now();
    try {
      var shown = typeof AbrakAds.showVideoInterstitial === 'function'
        ? await AbrakAds.showVideoInterstitial()
        : false;
      if (!shown) await AbrakAds.showInterstitial();
    } catch (_) {}
  }

  async function rewarded(kind) {
    if (!ready || !window.AbrakAds) return false;
    if (kind === 'gems' && gemRewardLocked()) {
      syncShopAbrakBoard();
      return false;
    }
    var earned = false;
    try { earned = await AbrakAds.showRewarded(); } catch (_) { earned = false; }
    if (!earned) return false;
    if (kind === 'gems' && gemRewardLocked()) {
      syncShopAbrakBoard();
      return false;
    }
    var SharedApi = window.ArcaneShared || window.Shared;
    if (kind === 'energy' && typeof meta !== 'undefined' && meta && SharedApi && typeof SharedApi.addEnergy === 'function') {
      SharedApi.addEnergy(meta, 1);
      if (typeof updateHubMetaUI === 'function') updateHubMetaUI();
      if (typeof updateEnergyOverlay === 'function') updateEnergyOverlay();
    }
    if (kind === 'gems') {
      settings.gems = Number(settings.gems || 0) + 80;
      recordGemReward();
      saveSettings();
      if (typeof applySettings === 'function') applySettings();
      if (typeof renderShopUI === 'function') renderShopUI();
      syncShopAbrakBoard();
      if (typeof showShopToast === 'function') {
        showShopToast(fa() ? '💎 ۸۰ الماس اضافه شد' : '💎 +80 Gems Added!');
      }
    }
    return true;
  }

  window.AbrakAdsHost = { start: start, onScreen: onScreen, rewarded: rewarded, setLanguage: setLanguage };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
