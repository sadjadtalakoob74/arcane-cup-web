/* Arcane Cup — device-based auto-account, state sync, and analytics event logger. */
(() => {
  'use strict';

  const APP_VERSION = '1.0.0';
  const SYNC_KEY = 'arcaneCup.sync.updatedAt';
  const DEVICE_KEY = 'arcaneCup.deviceId.v1';
  const FRIEND_CODE_KEY = 'arcaneCup.friendCode.v1';
  const FRIEND_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const EVENT_QUEUE_KEY = 'arcaneCup.eventQueue.v1';
  const RANKED_OUTBOX_KEY = 'arcaneCup.rankedOutbox.v1';
  const MAX_QUEUED_EVENTS = 100;
  const FLUSH_BATCH_SIZE = 20;
  const FLUSH_INTERVAL_MS = 3000;
  const CAREER_KEYS = [
    'matches', 'wins', 'goals', 'streak', 'bestStreak', 'cupsWon',
    'hoopsMatches', 'hoopsWins', 'hoopsPoints', 'hoopsThrees', 'hoopsCupsWon', 'dualCupsWon',
  ];

  function makeId(prefix) {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `${prefix}_${crypto.randomUUID()}`;
      }
    } catch (_) {}
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function getOrCreateDeviceId() {
    try {
      const existing = localStorage.getItem(DEVICE_KEY);
      if (existing && existing.length >= 8) return existing;
      const created = makeId('dev');
      localStorage.setItem(DEVICE_KEY, created);
      return created;
    } catch (_) {
      return makeId('dev');
    }
  }

  function normalizeFriendCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function readCachedFriendCode() {
    try {
      const existing = normalizeFriendCode(localStorage.getItem(FRIEND_CODE_KEY));
      return existing.length >= 6 ? existing : '';
    } catch (_) {
      return '';
    }
  }

  function cacheFriendCode(code) {
    const clean = normalizeFriendCode(code);
    if (clean.length < 6) return '';
    friendCode = clean;
    try { localStorage.setItem(FRIEND_CODE_KEY, clean); } catch (_) {}
    return clean;
  }

  function makeFriendCode() {
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += FRIEND_ALPHABET[(Math.random() * FRIEND_ALPHABET.length) | 0];
    }
    return out;
  }

  function collectDeviceInfo() {
    const nav = typeof navigator !== 'undefined' ? navigator : {};
    const scr = typeof screen !== 'undefined' ? screen : {};
    const win = typeof window !== 'undefined' ? window : {};
    const cap = win.Capacitor || null;
    let timezone = '';
    try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) {}
    const vw = win.innerWidth || 0;
    const vh = win.innerHeight || 0;
    return {
      userAgent: (nav.userAgent || '').slice(0, 240),
      platform: nav.platform || '',
      language: nav.language || '',
      timezone,
      screenW: scr.width || 0,
      screenH: scr.height || 0,
      viewportW: vw,
      viewportH: vh,
      dpr: win.devicePixelRatio || 1,
      orientation: vw >= vh ? 'landscape' : 'portrait',
      maxTouchPoints: nav.maxTouchPoints || 0,
      isNative: !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()),
      capacitorPlatform: cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web',
    };
  }

  function install(api) {
    if (typeof window !== 'undefined') window.ArcaneSupabase = api;
  }

  function disabled() {
    install({
      ready: () => Promise.resolve(false),
      enabled: false,
      track: () => {},
      setScreen: () => {},
      flush: () => Promise.resolve(),
      getDeviceId: () => '',
      getUserId: () => null,
      getFriendCode: () => '',
      ensureFriendCode: async () => '',
      fetchLeaderboard: async () => [],
      joinPvpRoom: () => ({ ok: false, reason: 'offline' }),
      sendPvp: () => {},
      leavePvpRoom: () => {},
    });
  }

  const cfg = (typeof window !== 'undefined' && window.ARCANE_SUPABASE) || null;
  const Shared = (typeof window !== 'undefined' && window.ArcaneShared) || null;
  const factory = (typeof window !== 'undefined' && window.supabase && window.supabase.createClient) || null;
  if (!cfg || !cfg.url || !cfg.key || !Shared || !factory || typeof localStorage === 'undefined') {
    disabled();
    return;
  }

  let client;
  try {
    client = factory(cfg.url, cfg.key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  } catch (_) {
    disabled();
    return;
  }

  const deviceId = getOrCreateDeviceId();
  const sessionId = makeId('ses');
  let friendCode = readCachedFriendCode();
  const pageName = (typeof window !== 'undefined' && window.location && window.location.pathname && window.location.pathname.includes('basketball'))
    ? 'basketball'
    : 'football';

  let userId = null;
  let currentScreen = pageName === 'basketball' ? 'basketball_match' : 'splash';
  let allowApply = true;
  let applying = false;
  let pushTimer = null;
  let pushPending = false;
  let nameWriteRequested = false;
  let bootTask = null;
  let flushTimer = null;
  let flushing = false;
  let chain = Promise.resolve();
  let sessionStartMs = Date.now();

  const watchedKeys = new Set([Shared.SETTINGS_KEY, Shared.CAREER_KEY, Shared.CUP_KEY, Shared.META_KEY].filter(Boolean));
  const originalSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function setItemAndSync(key, value) {
    originalSetItem(key, value);
    if (!applying && watchedKeys.has(key)) schedulePush();
  };

  function loadEventQueue() {
    try {
      const raw = JSON.parse(localStorage.getItem(EVENT_QUEUE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function saveEventQueue(q) {
    try {
      originalSetItem(EVENT_QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUED_EVENTS)));
    } catch (_) {}
  }

  let eventQueue = loadEventQueue();

  function track(eventName, properties, category, screenOverride) {
    if (!eventName || typeof eventName !== 'string') return;
    const ev = {
      device_id: deviceId,
      session_id: sessionId,
      event_name: eventName,
      category: category || 'app',
      screen: screenOverride || currentScreen || pageName,
      properties: (properties && typeof properties === 'object') ? properties : {},
      client_ts: new Date().toISOString(),
    };
    eventQueue.push(ev);
    if (eventQueue.length > MAX_QUEUED_EVENTS) {
      eventQueue = eventQueue.slice(-MAX_QUEUED_EVENTS);
    }
    saveEventQueue(eventQueue);
    if (userId) {
      if (eventQueue.length >= 10) flush();
      else scheduleFlush();
    }
  }

  function setScreen(screenName, extraProps) {
    if (!screenName || screenName === currentScreen) return;
    const prev = currentScreen;
    currentScreen = screenName;
    track('screen_view', { from: prev, to: screenName, ...(extraProps || {}) }, 'navigation', screenName);
  }

  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flush();
    }, FLUSH_INTERVAL_MS);
  }

  async function flush() {
    if (flushing || !userId || eventQueue.length === 0) return;
    flushing = true;
    try {
      const batch = eventQueue.slice(0, FLUSH_BATCH_SIZE);
      const rows = batch.map((ev) => ({ ...ev, user_id: userId }));
      const { error } = await client.from('app_events').insert(rows);
      if (!error) {
        eventQueue = eventQueue.slice(batch.length);
        saveEventQueue(eventQueue);
      }
    } catch (_) {
      // Keep queued events for the next retry
    } finally {
      flushing = false;
      if (eventQueue.length > 0 && userId) scheduleFlush();
    }
  }

  function progress(career) {
    if (!career || typeof career !== 'object') return 0;
    let total = 0;
    for (const key of CAREER_KEYS) {
      if (typeof career[key] === 'number' && Number.isFinite(career[key])) total += career[key];
    }
    return total;
  }

  function snapshot() {
    return {
      settings: Shared.loadSettings(),
      career: Shared.loadCareer(),
      cup: Shared.loadCup(),
    };
  }

  function applyRemote(row) {
    if (!allowApply || !row) return;
    applying = true;
    try {
      if (row.settings && typeof row.settings === 'object') {
        originalSetItem(Shared.SETTINGS_KEY, JSON.stringify(row.settings));
      }
      if (row.career && typeof row.career === 'object') {
        originalSetItem(Shared.CAREER_KEY, JSON.stringify(row.career));
      }
      if (row.cup && typeof row.cup === 'object') {
        originalSetItem(Shared.CUP_KEY, JSON.stringify(row.cup));
      }
      if (row.updated_at) originalSetItem(SYNC_KEY, row.updated_at);
    } catch (_) {}
    applying = false;
  }

  function enqueuePush() {
    pushPending = true;
    chain = chain.then(async () => {
      if (!userId) return false;
      pushPending = false;
      const updatedAt = new Date().toISOString();
      const state = snapshot();
      const request = client.from('player_state').upsert({
        user_id: userId,
        settings: state.settings,
        career: state.career,
        cup: state.cup,
        updated_at: updatedAt,
      });
      const deadline = globalThis.AbortSignal?.timeout?.(5000);
      const { error } = await (deadline ? request.abortSignal(deadline) : request);
      if (error) throw error;
      try { originalSetItem(SYNC_KEY, updatedAt); } catch (_) {}
      return true;
    }).catch(() => { pushPending = true; return false; });
    return chain;
  }

  function schedulePush() {
    pushPending = true;
    if (!userId) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(enqueuePush, 350);
  }

  async function flushPlayerState() {
    nameWriteRequested = true;
    pushPending = true;
    await bootTask?.catch(() => {});
    await ensureAuth();
    clearTimeout(pushTimer);
    return enqueuePush();
  }

  function wrap(name) {
    const original = Shared[name];
    if (typeof original !== 'function') return;
    Shared[name] = function wrappedSave() {
      const result = original.apply(this, arguments);
      schedulePush();
      return result;
    };
  }
  wrap('saveSettings');
  wrap('saveCareer');
  wrap('saveCup');
  wrap('saveMeta');

  async function rankedRpc(action, args, signal) {
    await ensureAuth();
    const request = client.rpc(`arcane_ranked_${action}`, args);
    const deadline = signal || globalThis.AbortSignal?.timeout?.(4000);
    const { data, error } = await (deadline ? request.abortSignal(deadline) : request);
    if (error) throw error;
    return data;
  }

  function fetchLeaderboard(metric = 'trophies', scope = 'global') {
    return rankedRpc('leaderboard', { p_metric: metric, p_scope: scope });
  }

  function rankedOutbox() {
    try {
      const entries = JSON.parse(localStorage.getItem(RANKED_OUTBOX_KEY) || '[]');
      return Array.isArray(entries) ? entries.filter((e) => e?.at > Date.now() - 15 * 60 * 1000) : [];
    } catch (_) { return []; }
  }

  function saveRankedOutbox(entries) {
    try { originalSetItem(RANKED_OUTBOX_KEY, JSON.stringify(entries.slice(-10))); } catch (_) {}
  }

  async function deliverRankedResult(entry) {
    const data = await rankedRpc('report', entry.args);
    // Pending already means the report is durable on the server.
    saveRankedOutbox(rankedOutbox().filter((e) => !(e.owner === entry.owner && e.args?.p_match === entry.args.p_match)));
    return data;
  }

  function flushRankedOutbox() {
    for (const entry of rankedOutbox()) {
      if (entry.owner === userId && entry.args?.p_match) deliverRankedResult(entry).catch(() => {});
    }
  }

  async function submitRankedResult(matchId, score, finish) {
    const entry = {
      owner: userId, at: Date.now(),
      args: { p_match: matchId, p_home: score[0], p_away: score[1], p_finish: finish },
    };
    saveRankedOutbox([...rankedOutbox().filter((e) => e.args?.p_match !== matchId), entry]);
    let response;
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        response = await deliverRankedResult(entry);
        if (response?.status !== 'pending') return response;
      } catch (_) {}
      if (attempt < 9) await new Promise((resolve) => setTimeout(resolve, Math.min(3000, 1000 + attempt * 350)));
    }
    return response || { status: 'offline' };
  }

  // Online 1v1 & Friend Room Codes via Supabase Realtime Broadcast
  let pvpChannel = null;
  function leavePvpRoom() {
    if (pvpChannel) {
      try { client.removeChannel(pvpChannel); } catch (_) {}
      pvpChannel = null;
    }
  }
  function joinPvpRoom(code, info, handlers) {
    leavePvpRoom();
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!clean) return { ok: false, reason: 'invalid_code' };
    try {
      const ch = client.channel(`arcane_pvp_${clean}`, { config: { broadcast: { self: false } } });
      ch.on('broadcast', { event: 'pvp' }, ({ payload }) => {
        if (handlers && typeof handlers.onMessage === 'function') handlers.onMessage(payload);
      });
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          ch.send({ type: 'broadcast', event: 'pvp', payload: { type: 'hello', from: deviceId, ...(info || {}) } });
          if (handlers && typeof handlers.onStatus === 'function') handlers.onStatus('connected', clean);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (handlers && typeof handlers.onStatus === 'function') handlers.onStatus('error', clean);
        }
      });
      pvpChannel = ch;
      return { ok: true, code: clean };
    } catch (_) {
      return { ok: false, reason: 'error' };
    }
  }
  function sendPvp(payload) {
    if (!pvpChannel) return;
    try {
      pvpChannel.send({ type: 'broadcast', event: 'pvp', payload: { from: deviceId, ...(payload || {}) } });
    } catch (_) {}
  }

  async function ensureFriendCode() {
    for (let i = 0; i < 24 && !userId; i++) {
      await new Promise((resolve) => setTimeout(resolve, 125));
    }
    if (!userId) return friendCode || '';
    try {
      const { data: existing } = await client
        .from('player_profiles')
        .select('friend_code')
        .eq('user_id', userId)
        .maybeSingle();
      const remote = normalizeFriendCode(existing && existing.friend_code);
      if (remote.length >= 6) return cacheFriendCode(remote);

      if (!existing) {
        await client.from('player_profiles').upsert({
          user_id: userId,
          device_id: deviceId,
          device_info: collectDeviceInfo(),
          app_version: APP_VERSION,
        });
      }

      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = (friendCode && attempt === 0) ? friendCode : makeFriendCode();
        const { error } = await client
          .from('player_profiles')
          .update({ friend_code: candidate })
          .eq('user_id', userId);
        const { data: again } = await client
          .from('player_profiles')
          .select('friend_code')
          .eq('user_id', userId)
          .maybeSingle();
        const saved = normalizeFriendCode(again && again.friend_code);
        if (saved.length >= 6) return cacheFriendCode(saved);
        if (!error && saved.length < 6) continue;
      }
    } catch (_) {}
    if (friendCode) return friendCode;
    return cacheFriendCode(makeFriendCode());
  }

  async function syncProfile(isNewAccount) {
    const info = collectDeviceInfo();
    const now = new Date().toISOString();
    let sessionCount = 1;
    let returning = !isNewAccount;
    try {
      const { data: existing } = await client
        .from('player_profiles')
        .select('session_count,friend_code')
        .eq('user_id', userId)
        .maybeSingle();
      if (existing && typeof existing.session_count === 'number') {
        sessionCount = existing.session_count + 1;
        returning = true;
        await client
          .from('player_profiles')
          .update({
            device_id: deviceId,
            device_info: info,
            app_version: APP_VERSION,
            session_count: sessionCount,
            last_seen_at: now,
          })
          .eq('user_id', userId);
      } else {
        await client.from('player_profiles').upsert({
          user_id: userId,
          device_id: deviceId,
          device_info: info,
          app_version: APP_VERSION,
          session_count: 1,
          first_seen_at: now,
          last_seen_at: now,
        });
      }
      const remote = normalizeFriendCode(existing && existing.friend_code);
      if (remote.length >= 6) cacheFriendCode(remote);
    } catch (_) {}
    await ensureFriendCode();
    track('app_open', {
      page: pageName,
      returning,
      session_count: sessionCount,
      app_version: APP_VERSION,
      orientation: info.orientation,
      viewportW: info.viewportW,
      viewportH: info.viewportH,
      isNative: info.isNative,
      capacitorPlatform: info.capacitorPlatform,
    }, 'lifecycle', currentScreen);
    flush();
  }

  let authPromise;
  function ensureAuth() {
    if (!authPromise) authPromise = (async () => {
      const existing = await client.auth.getSession();
      let session = existing.data?.session;
      let isNewAccount = false;
      if (!session) {
        const signed = await client.auth.signInAnonymously({
          options: { data: { device_id: deviceId, app_version: APP_VERSION } },
        });
        if (signed.error || !signed.data?.session) throw signed.error || new Error('No online session');
        session = signed.data.session;
        isNewAccount = true;
      }
      userId = session.user.id;
      return isNewAccount;
    })().catch((err) => { authPromise = null; throw err; });
    return authPromise;
  }

  async function boot() {
    const isNewAccount = await ensureAuth();
    flushRankedOutbox();
    const { data, error } = await client
      .from('player_state')
      .select('settings,career,cup,updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return false;

    const local = snapshot();
    const localScore = progress(local.career);
    const remoteScore = data ? progress(data.career) : 0;
    const localStamp = localStorage.getItem(SYNC_KEY) || '';
    const remoteStamp = (data && data.updated_at) || '';
    const remoteWins = !!data && (
      remoteScore > localScore
      || (remoteScore === localScore && !!remoteStamp && !!localStamp && remoteStamp > localStamp)
    );
    const readName = (value) => typeof value === 'string' ? value.trim().slice(0, 16) : '';
    const localName = readName(local.settings.displayName);
    const remoteName = readName(data?.settings?.displayName);
    // A name is independent of career progress: an older save may be the only
    // copy that has one. Preserve a new name entered while startup is still syncing.
    const name = remoteWins && !nameWriteRequested ? remoteName || localName : localName || remoteName;
    if (remoteWins && allowApply) {
      applyRemote({ ...data, settings: { ...(data.settings || local.settings), displayName: name } });
      if (name !== remoteName) enqueuePush();
    } else {
      if (name !== localName) originalSetItem(Shared.SETTINGS_KEY, JSON.stringify({ ...local.settings, displayName: name }));
      if (!remoteWins) enqueuePush();
    }

    // Update profile & log app_open in the background so startup stays fast
    syncProfile(isNewAccount);
    return true;
  }

  function ready() {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (!ok) allowApply = false;
        resolve(!!ok);
      };
      const timer = setTimeout(() => {
        allowApply = false;
        finish(false);
      }, 1800);
      (bootTask ||= boot()).then((ok) => {
        clearTimeout(timer);
        finish(!!ok);
      }).catch(() => {
        clearTimeout(timer);
        finish(false);
      });
    });
  }

  // Lifecycle & viewport listeners
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        track('app_background', {
          duration_sec: Math.round((Date.now() - sessionStartMs) / 1000),
        }, 'lifecycle');
        flush();
      } else {
        sessionStartMs = Date.now();
        track('app_resume', {}, 'lifecycle');
      }
    });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    let lastOrient = (window.innerWidth || 0) >= (window.innerHeight || 0) ? 'landscape' : 'portrait';
    window.addEventListener('resize', () => {
      const next = (window.innerWidth || 0) >= (window.innerHeight || 0) ? 'landscape' : 'portrait';
      if (next !== lastOrient) {
        lastOrient = next;
        track('orientation_change', {
          orientation: next,
          viewportW: window.innerWidth || 0,
          viewportH: window.innerHeight || 0,
        }, 'lifecycle');
      }
    }, { passive: true });
    window.addEventListener('online', () => {
      flushRankedOutbox();
      if (pushPending) {
        ensureAuth().then(schedulePush).catch(() => {});
      }
    });
    window.addEventListener('pagehide', () => { flush(); });
  }

  install({
    ready,
    enabled: true,
    client,
    track,
    setScreen,
    flush,
    getDeviceId: () => deviceId,
    getUserId: () => userId,
    getFriendCode: () => friendCode || readCachedFriendCode(),
    ensureFriendCode,
    flushPlayerState,
    fetchLeaderboard,
    fetchRankedProfile: () => rankedRpc('profile', {}),
    rankedRpc,
    submitRankedResult,
    joinPvpRoom,
    sendPvp,
    leavePvpRoom,
  });
})();
