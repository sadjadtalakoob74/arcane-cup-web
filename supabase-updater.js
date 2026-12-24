/* Arcane Cup — Supabase OTA update checker & progress dialog. */
(() => {
  'use strict';

  const WEB_VERSION_KEY = 'arcaneCup.ota.version';

  function parseSemver(v) {
    return String(v || '0.0.0')
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  }

  function isNewer(remote, local) {
    const a = parseSemver(remote);
    const b = parseSemver(local);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const av = a[i] || 0;
      const bv = b[i] || 0;
      if (av > bv) return true;
      if (av < bv) return false;
    }
    return false;
  }

  function getCurrentVersion() {
    let best = (typeof window !== 'undefined' && window.ARCANE_APP_VERSION) || '1.0.0';
    try {
      if (window.AndroidUpdater && typeof window.AndroidUpdater.getCurrentVersion === 'function') {
        const nativeVer = window.AndroidUpdater.getCurrentVersion();
        if (nativeVer && isNewer(nativeVer, best)) best = nativeVer;
      }
    } catch (_) {}
    try {
      const webVer = localStorage.getItem(WEB_VERSION_KEY);
      if (webVer && isNewer(webVer, best)) best = webVer;
    } catch (_) {}
    return best;
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  function track(name, props) {
    try {
      if (window.ArcaneSupabase && typeof window.ArcaneSupabase.track === 'function') {
        window.ArcaneSupabase.track(name, props || {}, 'ota', 'update_dialog');
      }
    } catch (_) {}
  }

  function injectStyles() {
    if (document.getElementById('arcaneOtaStyle')) return;
    const style = document.createElement('style');
    style.id = 'arcaneOtaStyle';
    style.textContent = `
      #arcaneOtaBackdrop {
        position: fixed; inset: 0; z-index: 99999;
        display: flex; align-items: center; justify-content: center;
        background: rgba(8, 6, 16, 0.82); backdrop-filter: blur(6px);
        font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
        padding: 18px;
      }
      #arcaneOtaCard {
        width: min(390px, 94vw);
        background: linear-gradient(165deg, #1f1735 0%, #120d22 100%);
        border: 1.5px solid rgba(255, 214, 102, 0.45);
        border-radius: 18px;
        padding: 20px 20px 18px;
        color: #f6f2ff;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
      }
      #arcaneOtaCard h3 {
        margin: 0 0 6px; font-size: 18px; font-weight: 800;
        color: #ffe28a; letter-spacing: 0.3px;
      }
      #arcaneOtaMeta {
        font-size: 12px; color: #b7a9d9; margin-bottom: 10px;
      }
      #arcaneOtaNotes {
        font-size: 13px; line-height: 1.45; color: #e8e1ff;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px; padding: 10px 12px; margin-bottom: 14px;
        max-height: 110px; overflow-y: auto; white-space: pre-wrap;
      }
      #arcaneOtaProgWrap { display: none; margin-bottom: 14px; }
      #arcaneOtaProgHead {
        display: flex; justify-content: space-between; font-size: 12px;
        color: #d7ccf2; margin-bottom: 6px; font-weight: 600;
      }
      #arcaneOtaProgBar {
        width: 100%; height: 10px; border-radius: 999px;
        background: rgba(255, 255, 255, 0.12); overflow: hidden;
      }
      #arcaneOtaProgFill {
        width: 0%; height: 100%; border-radius: 999px;
        background: linear-gradient(90deg, #ffb703, #ffe066);
        transition: width 120ms linear;
      }
      #arcaneOtaErr {
        display: none; font-size: 12px; color: #ff8fa3;
        margin-bottom: 10px;
      }
      #arcaneOtaBtns { display: flex; gap: 10px; justify-content: flex-end; }
      .arcaneOtaBtn {
        border: 0; border-radius: 10px; padding: 10px 16px;
        font-size: 13px; font-weight: 800; cursor: pointer;
        letter-spacing: 0.3px;
      }
      .arcaneOtaBtn.ghost {
        background: rgba(255, 255, 255, 0.1); color: #ddd3f7;
      }
      .arcaneOtaBtn.primary {
        background: linear-gradient(180deg, #ffd166, #f4a21c);
        color: #1c1205;
      }
      .arcaneOtaBtn:disabled { opacity: 0.55; cursor: default; }
    `;
    document.head.appendChild(style);
  }

  function showUpdateDialog(release, currentVersion) {
    injectStyles();
    const existing = document.getElementById('arcaneOtaBackdrop');
    if (existing) existing.remove();

    const sizeLabel = formatBytes(release.size_bytes);
    const metaParts = [`v${currentVersion} → v${release.version}`];
    if (sizeLabel) metaParts.push(sizeLabel);

    const backdrop = document.createElement('div');
    backdrop.id = 'arcaneOtaBackdrop';
    backdrop.innerHTML = `
      <div id="arcaneOtaCard" role="dialog" aria-modal="true" aria-label="Game update available">
        <h3>Update Available</h3>
        <div id="arcaneOtaMeta">${metaParts.join(' · ')}</div>
        <div id="arcaneOtaNotes"></div>
        <div id="arcaneOtaProgWrap">
          <div id="arcaneOtaProgHead">
            <span id="arcaneOtaStatus">Preparing update...</span>
            <span id="arcaneOtaPct">0%</span>
          </div>
          <div id="arcaneOtaProgBar"><div id="arcaneOtaProgFill"></div></div>
        </div>
        <div id="arcaneOtaErr"></div>
        <div id="arcaneOtaBtns">
          ${release.mandatory ? '' : '<button type="button" id="arcaneOtaLater" class="arcaneOtaBtn ghost">LATER</button>'}
          <button type="button" id="arcaneOtaGo" class="arcaneOtaBtn primary">UPDATE NOW</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const notesEl = document.getElementById('arcaneOtaNotes');
    notesEl.textContent = release.notes || 'Bug fixes and improvements are ready to install.';

    const progWrap = document.getElementById('arcaneOtaProgWrap');
    const statusEl = document.getElementById('arcaneOtaStatus');
    const pctEl = document.getElementById('arcaneOtaPct');
    const fillEl = document.getElementById('arcaneOtaProgFill');
    const errEl = document.getElementById('arcaneOtaErr');
    const btnGo = document.getElementById('arcaneOtaGo');
    const btnLater = document.getElementById('arcaneOtaLater');

    function setProgress(pct, status) {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      progWrap.style.display = 'block';
      fillEl.style.width = `${clamped}%`;
      pctEl.textContent = `${clamped}%`;
      if (status) statusEl.textContent = status;
    }

    function setError(msg) {
      errEl.style.display = 'block';
      errEl.textContent = msg || 'Update failed. Please try again.';
      btnGo.disabled = false;
      btnGo.textContent = 'RETRY';
      if (btnLater) btnLater.disabled = false;
      track('ota_update_error', { version: release.version, message: String(msg || '') });
    }

    if (btnLater) {
      btnLater.addEventListener('click', () => {
        track('ota_update_dismiss', { version: release.version, from: currentVersion });
        backdrop.remove();
      });
    }

    async function runWebDownload() {
      setProgress(5, 'Downloading update...');
      const res = await fetch(release.bundle_url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
      const total = Number(res.headers.get('content-length')) || Number(release.size_bytes) || 0;
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        let loaded = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          loaded += value ? value.byteLength : 0;
          if (total > 0) {
            setProgress(5 + (loaded / total) * 85, 'Downloading update...');
          }
        }
      }
      setProgress(95, 'Applying update...');
      try { localStorage.setItem(WEB_VERSION_KEY, release.version); } catch (_) {}
      track('ota_update_complete', { version: release.version, platform: 'web' });
      if (window.ArcaneSupabase && window.ArcaneSupabase.flush) {
        await window.ArcaneSupabase.flush();
      }
      setProgress(100, 'Reloading game...');
      setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.set('v', release.version);
        window.location.replace(url.toString());
      }, 300);
    }

    btnGo.addEventListener('click', () => {
      errEl.style.display = 'none';
      btnGo.disabled = true;
      if (btnLater) btnLater.disabled = true;
      track('ota_update_start', { version: release.version, from: currentVersion });

      if (window.AndroidUpdater && typeof window.AndroidUpdater.downloadAndApply === 'function') {
        window.__arcaneOtaProgress = (pct, status) => {
          setProgress(pct, status);
          if (pct >= 100) {
            track('ota_update_complete', { version: release.version, platform: 'android' });
          }
        };
        window.__arcaneOtaError = (msg) => setError(msg);
        setProgress(1, 'Starting download...');
        window.AndroidUpdater.downloadAndApply(release.version, release.bundle_url);
      } else {
        runWebDownload().catch((err) => setError(err && err.message));
      }
    });
  }

  async function checkForUpdate() {
    const sb = typeof window !== 'undefined' && window.ArcaneSupabase;
    if (!sb || !sb.enabled || !sb.client) return null;
    try {
      const { data, error } = await sb.client
        .from('app_releases')
        .select('version,bundle_url,size_bytes,notes,mandatory,created_at')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error || !data || !data.version || !data.bundle_url) return null;
      const current = getCurrentVersion();
      if (!isNewer(data.version, current)) return null;
      track('ota_update_available', { version: data.version, from: current, mandatory: !!data.mandatory });
      showUpdateDialog(data, current);
      return data;
    } catch (_) {
      return null;
    }
  }

  if (typeof window !== 'undefined') {
    window.ArcaneUpdater = { checkForUpdate, getCurrentVersion };
    // Run check shortly after boot so it never blocks initial render
    setTimeout(() => { checkForUpdate(); }, 1200);
  }
})();
