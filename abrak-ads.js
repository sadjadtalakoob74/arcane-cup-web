/* Abrak Studio house ads for Capacitor and web hosts. */
(function (global) {
  const FORMATS = {
    banner: 'banner',
    large_banner: 'large_banner',
    medium_rectangle: 'medium_rectangle',
    interstitial: 'interstitial',
    rewarded: 'rewarded',
    native: 'native',
    app_open: 'app_open',
    image_banner: 'image_banner',
    image_interstitial: 'image_interstitial',
    video_interstitial: 'video_interstitial',
    rewarded_video: 'rewarded_video',
    native_media: 'native_media',
    grid: 'grid',
    collage: 'collage',
  };

  const FALLBACK = [
    campaign('mytasks', 'MyTasks', 3, 'Plan the day with MyTasks', 'روزت را با مای‌تسکس بچین', 'A friendly task manager with a calm dashboard.', 'یک مدیر کارهای دوستانه با داشبورد آرام.', 'https://abrak-studio.netlify.app/assets/img/apps/mytasks.png', 'https://play.google.com/store/apps/details?id=com.mydaytasks.app', 'https://cafebazaar.ir/app/ir.sadjadtalakoob.my_tasks', '', 'https://abrak-studio.netlify.app/assets/video/mytasks-showreel.mp4'),
    campaign('abrak-studio', 'Abrak Studio', 3, 'Little apps made with care', 'برنامه‌های کوچک ساخته شده با عشق', 'Discover games and calm daily tools from Abrak Studio.', 'بازی‌ها و ابزارهای روزمره آرام از ابرک استودیو را کشف کن.', 'https://abrak-studio.netlify.app/assets/img/abrak-mark.png', '', '', 'https://abrak-studio.netlify.app/', 'https://abrak-studio.netlify.app/assets/video/abrak-studio-promo-reel.mp4'),
    campaign('tiggylucky', 'TiggyLucky', 3, 'Run with TiggyLucky', 'با تیگی‌لاکی بدو', 'Tap to jump, stomp bugs, and chase the live board.', 'ضربه بزن، بپر، حشره‌ها را له کن و جدول زنده را دنبال کن.', 'https://abrak-studio.netlify.app/assets/img/apps/tiggylucky.png', 'https://play.google.com/store/apps/details?id=com.tiggylucky.app', 'https://cafebazaar.ir/app/com.tiggylucky.app', 'https://tiggylucky.netlify.app/play', ''),
    campaign('torch', 'Torch of Knowledge', 2, 'Learn English with Torch', 'با مشعل دانش انگلیسی یاد بگیر', 'Short lessons, quizzes, and a friendly AI chat.', 'درس‌های کوتاه، آزمون و گفتگوی هوش مصنوعی.', 'https://abrak-studio.netlify.app/assets/img/apps/torch.png', 'https://play.google.com/store/apps/details?id=ir.torchofknowledge.app', '', '', ''),
    campaign('riddle-diary', 'Riddle Diary', 2, 'Write in ink. The diary answers.', 'با جوهر بنویس. دفتر جواب می‌دهد.', 'A dark-academia journal that replies in living ink.', 'دفترچه دارک‌آکادمیا که با جوهر زنده پاسخ می‌دهد.', 'https://abrak-studio.netlify.app/assets/img/apps/riddle-diary.png', 'https://play.google.com/store/apps/details?id=com.riddles.diary.riddles_diary', '', '', ''),
    campaign('aura-daily', 'Aura Daily', 2, 'Start the day with Aura Daily', 'روز را با اورا دیلی شروع کن', 'Prayer, quotes, and gentle movement in one calm app.', 'نیایش، نقل‌قول و حرکت آرام در یک برنامه.', 'https://abrak-studio.netlify.app/assets/img/apps/aura-daily.png', 'https://play.google.com/store/apps/details?id=app.aura.daily', '', '', ''),
    campaign('winterhollow', 'Winterhollow', 3, 'Slide through Winterhollow', 'در وینترهالو سر بخور', 'Ice puzzles, careful plans, and a frozen adventure.', 'معماهای یخی، برنامه‌ریزی دقیق و یک ماجراجویی یخ‌زده.', 'https://abrak-studio.netlify.app/assets/img/apps/winterhollow.png', '', 'https://cafebazaar.ir/app/com.winterhollow.game', '', ''),
    campaign('arcane-cup', 'Arcane Cup', 2, 'Fight for the Arcane Cup', 'برای جام آرکین بجنگ', 'Fantasy football and hoops with rival wizard teams.', 'فوتبال و بسکتبال فانتزی با تیم‌های جادوگر رقیب.', 'https://abrak-studio.netlify.app/assets/img/apps/arcane-cup.png', '', '', 'https://abrak-studio.netlify.app/apps/arcane-cup/play/', ''),
  ];

  function campaign(slug, name, weight, headlineEn, headlineFa, bodyEn, bodyFa, icon, play, bazaar, web, video) {
    return {
      slug, name, weight, active: true,
      formats: Object.keys(FORMATS),
      host_allow: [], host_deny: [slug],
      headline_en: headlineEn, headline_fa: headlineFa,
      body_en: bodyEn, body_fa: bodyFa,
      cta_en: slug === 'arcane-cup' ? 'Play' : slug === 'abrak-studio' ? 'Explore' : 'Get',
      cta_fa: slug === 'arcane-cup' ? 'بازی' : slug === 'abrak-studio' ? 'مشاهده' : 'نصب',
      icon_url: icon, image_url: '', video_url: video || '',
      play_url: play, bazaar_url: bazaar, app_store_url: '', web_url: web,
    };
  }

  const state = {
    hostAppId: '',
    locale: 'en',
    bazaar: false,
    supabaseUrl: 'https://gykhszwhtimewlwojgzx.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5a2hzendodGltZXdsd29qZ3p4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2ODkzNzAsImV4cCI6MjExMTI2NTM3MH0.ARE6njcKs28ITHg8DpXhsT6yn9HwrinFOXCRWSG_-cg',
    campaigns: FALLBACK.slice(),
    studioUrl: 'https://abrak-studio.netlify.app/',
    logoUrl: '',
    iconMap: {},
  };

  const NAMES_FA = {
    mytasks: 'مای‌تسکس',
    tiggylucky: 'تیگی‌لاکی',
    torch: 'مشعل دانش',
    'riddle-diary': 'دفترچه معما',
    'aura-daily': 'اورا دیلی',
    winterhollow: 'وینترهالو',
    'arcane-cup': 'جام آرکین',
  };

  function normalizeLocale(value) {
    const lang = String(value || '').trim().toLowerCase().replace(/_/g, '-');
    if (lang === 'fa' || lang.indexOf('fa-') === 0 || lang === 'persian' || lang === 'farsi') return 'fa';
    return 'en';
  }
  function detectLocale(explicit) {
    if (explicit) return normalizeLocale(explicit);
    const list = [];
    if (global.navigator) {
      if (global.navigator.languages && global.navigator.languages.length) {
        for (let i = 0; i < global.navigator.languages.length; i++) list.push(global.navigator.languages[i]);
      }
      if (global.navigator.language) list.push(global.navigator.language);
    }
    if (global.document && document.documentElement && document.documentElement.lang) {
      list.push(document.documentElement.lang);
    }
    for (let i = 0; i < list.length; i++) {
      if (normalizeLocale(list[i]) === 'fa') return 'fa';
    }
    return 'en';
  }
  function fa() { return state.locale === 'fa'; }
  function t(en, faText) { return fa() ? faText : en; }
  function headline(c) { return fa() && c.headline_fa ? c.headline_fa : c.headline_en; }
  function body(c) { return fa() && c.body_fa ? c.body_fa : c.body_en; }
  function cta(c) { return fa() && c.cta_fa ? c.cta_fa : (c.cta_en || 'Get'); }
  function appName(c) {
    if (fa() && (c.name_fa || NAMES_FA[c.slug])) return c.name_fa || NAMES_FA[c.slug];
    return (c && (c.name || c.slug)) || '';
  }
  function setLocale(locale) {
    state.locale = locale ? normalizeLocale(locale) : detectLocale();
    return state.locale;
  }

  function allows(c) {
    if (!c || c.slug === state.hostAppId) return false;
    if ((c.host_deny || []).indexOf(state.hostAppId) !== -1) return false;
    if ((c.host_allow || []).length && c.host_allow.indexOf(state.hostAppId) === -1) return false;
    return true;
  }

  // Image and video formats need a file to show.
  function hasMediaFor(c, format) {
    if (format === 'image_banner' || format === 'image_interstitial') return !!c.image_url;
    if (format === 'video_interstitial' || format === 'rewarded_video') return !!c.video_url;
    if (format === 'native_media') return !!(c.image_url || c.video_url);
    return true;
  }

  function eligible(format) {
    return state.campaigns.filter(function (c) {
      if (!allows(c) || !hasMediaFor(c, format)) return false;
      if (!c.formats || !c.formats.length) return true;
      if (format === 'grid' || format === 'collage') return !!c.icon_url || !!(state.iconMap && state.iconMap[c.slug]);
      return c.formats.indexOf(format) !== -1;
    });
  }

  const lastPicked = {};

  function pick(format) {
    let pool = eligible(format);
    if (!pool.length) return null;
    // Rotate through available creatives instead of repeating the same one back-to-back.
    if (pool.length > 1 && lastPicked[format]) {
      const others = pool.filter(function (c) { return c.slug !== lastPicked[format]; });
      if (others.length) pool = others;
    }
    const total = pool.reduce(function (sum, c) { return sum + (c.weight || 1); }, 0);
    let ticket = Math.floor(Math.random() * total);
    let chosen = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      ticket -= pool[i].weight || 1;
      if (ticket < 0) { chosen = pool[i]; break; }
    }
    lastPicked[format] = chosen.slug;
    return chosen;
  }

  function destination(c) {
    if (state.bazaar && c.bazaar_url) return c.bazaar_url;
    if (c.play_url) return c.play_url;
    if (c.web_url) return c.web_url;
    return c.bazaar_url || c.app_store_url || '';
  }

  function headers() {
    return {
      apikey: state.supabaseAnonKey,
      Authorization: 'Bearer ' + state.supabaseAnonKey,
      'Content-Type': 'application/json',
    };
  }

  function track(event, c, format) {
    try {
      fetch(state.supabaseUrl + '/functions/v1/ad-event', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          event: event,
          host_app: state.hostAppId,
          campaign_slug: c.slug,
          format: format,
          locale: state.locale,
          platform: 'web',
        }),
      }).catch(function () {});
    } catch (_) {}
  }

  function open(c, format) {
    track('click', c, format);
    const url = destination(c);
    if (url) global.open(url, '_blank');
  }

  function ensureCss() {
    if (document.getElementById('abrak-ads-css')) return;
    const link = document.createElement('link');
    link.id = 'abrak-ads-css';
    link.rel = 'stylesheet';
    link.href = state.cssHref || 'abrak-ads.css';
    document.head.appendChild(link);
  }

  async function init(options) {
    options = options || {};
    state.hostAppId = options.hostAppId || '';
    state.locale = detectLocale(options.locale);
    state.bazaar = !!options.bazaar;
    if (options.supabaseUrl) state.supabaseUrl = options.supabaseUrl;
    if (options.supabaseAnonKey) state.supabaseAnonKey = options.supabaseAnonKey;
    if (options.cssHref) state.cssHref = options.cssHref;
    if (options.studioUrl) state.studioUrl = options.studioUrl;
    if (options.logoUrl) state.logoUrl = options.logoUrl;
    if (options.iconMap && typeof options.iconMap === 'object') state.iconMap = options.iconMap;
    ensureCss();
    try {
      const res = await fetch(state.supabaseUrl + '/rest/v1/ad_campaigns?select=*&active=eq.true', { headers: headers() });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length) state.campaigns = rows;
      }
    } catch (_) {}
    return true;
  }

  function iconFor(c) {
    if (c && state.iconMap && state.iconMap[c.slug]) return state.iconMap[c.slug];
    return (c && c.icon_url) || '';
  }

  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function grid(container) {
    const apps = shuffle(eligible('grid'));
    if (!container || !apps.length) return null;
    ensureCss();
    apps.forEach(function (c) { track('impression', c, 'grid'); });
    const el = document.createElement('div');
    el.className = 'abrak-ad abrak-ad-grid';
    el.dir = fa() ? 'rtl' : 'ltr';
    el.innerHTML =
      '<button class="abrak-ad-grid-brand" type="button">' +
        '<img class="abrak-ad-grid-logo" alt="">' +
        '<span class="abrak-ad-grid-studio"></span>' +
      '</button>' +
      '<p class="abrak-ad-grid-tagline"></p>' +
      '<div class="abrak-ad-grid-mosaic"></div>' +
      '<div class="abrak-ad-grid-hint"></div>';
    const logo = el.querySelector('.abrak-ad-grid-logo');
    if (state.logoUrl) logo.src = state.logoUrl;
    else logo.remove();
    el.querySelector('.abrak-ad-grid-studio').textContent = t('Abrak Studio', 'ابرک استودیو');
    el.querySelector('.abrak-ad-grid-tagline').textContent = t('Together we make little apps.', 'با هم برنامه‌های کوچک می‌سازیم.');
    el.querySelector('.abrak-ad-grid-hint').textContent = t('Tap an app to open it', 'برای باز کردن، روی برنامه بزن');
    const mosaic = el.querySelector('.abrak-ad-grid-mosaic');
    apps.forEach(function (c, i) {
      const btn = document.createElement('button');
      btn.className = 'abrak-ad-grid-app' + (i % 2 ? ' stagger' : '');
      btn.type = 'button';
      btn.setAttribute('aria-label', appName(c));
      const img = document.createElement('img');
      img.alt = '';
      img.src = iconFor(c);
      const name = document.createElement('span');
      name.textContent = appName(c);
      btn.appendChild(img);
      btn.appendChild(name);
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        open(c, 'grid');
      });
      mosaic.appendChild(btn);
    });
    el.querySelector('.abrak-ad-grid-brand').addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (state.studioUrl) global.open(state.studioUrl, '_blank');
    });
    container.replaceChildren(el);
    return el;
  }

  function collage(container) {
    const apps = eligible('collage');
    if (!container || !apps.length) return null;
    ensureCss();
    apps.forEach(function (c) { track('impression', c, 'collage'); });
    const tiles = [];
    while (tiles.length < 48) tiles.push.apply(tiles, shuffle(apps));
    tiles.length = 48;
    const el = document.createElement('div');
    el.className = 'abrak-ad abrak-ad-collage';
    el.dir = fa() ? 'rtl' : 'ltr';
    el.innerHTML =
      '<div class="abrak-ad-collage-field"></div>' +
      '<button class="abrak-ad-collage-brand" type="button">' +
        '<img class="abrak-ad-collage-mascot" alt="">' +
        '<span class="abrak-ad-collage-name"></span>' +
      '</button>';
    const field = el.querySelector('.abrak-ad-collage-field');
    const scales = [1, 0.82, 1.12, 0.9, 1.04, 0.76, 0.96];
    tiles.forEach(function (c, i) {
      const btn = document.createElement('button');
      btn.className = 'abrak-ad-collage-app';
      btn.type = 'button';
      btn.setAttribute('aria-label', appName(c));
      btn.dataset.scale = String(scales[i % scales.length]);
      const img = document.createElement('img');
      img.alt = '';
      img.src = iconFor(c);
      btn.appendChild(img);
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        open(c, 'collage');
      });
      field.appendChild(btn);
    });
    function layout() {
      const w = field.clientWidth || 220;
      const h = field.clientHeight || 180;
      const base = Math.max(34, Math.min(46, Math.round(w / 5.1)));
      const buttons = field.querySelectorAll('.abrak-ad-collage-app');
      let i = 0;
      let y = -Math.round(base * 0.28);
      let row = 0;
      while (i < buttons.length && y < h + base * 0.2) {
        let x = row % 2 ? Math.round(base * 0.42) : -Math.round(base * 0.28);
        while (i < buttons.length && x < w + base * 0.2) {
          const btn = buttons[i];
          const scale = Number(btn.dataset.scale || 1);
          const size = Math.max(28, Math.round(base * scale));
          btn.style.display = '';
          btn.style.left = x + 'px';
          btn.style.top = (y + (scale < 0.88 ? 7 : scale > 1.05 ? -3 : 0)) + 'px';
          btn.style.width = size + 'px';
          btn.style.height = size + 'px';
          x += size + 7;
          i += 1;
        }
        y += base + 8;
        row += 1;
      }
      while (i < buttons.length) {
        buttons[i].style.display = 'none';
        i += 1;
      }
    }
    layout();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(layout);
    if (!collage._onResize) {
      collage._onResize = function () {
        document.querySelectorAll('.abrak-ad-collage-field').forEach(function (node) {
          if (typeof node._abrakLayout === 'function') node._abrakLayout();
        });
      };
      global.addEventListener('resize', collage._onResize);
    }
    field._abrakLayout = layout;
    const mascot = el.querySelector('.abrak-ad-collage-mascot');
    if (state.logoUrl) mascot.src = state.logoUrl;
    else mascot.remove();
    el.querySelector('.abrak-ad-collage-name').textContent = t('Abrak Studio', 'ابرک استودیو');
    el.querySelector('.abrak-ad-collage-brand').addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (state.studioUrl) global.open(state.studioUrl, '_blank');
    });
    container.replaceChildren(el);
    return el;
  }

  function banner(container, options) {
    options = options || {};
    const format = options.format || 'banner';
    if (format === 'image_banner' || format === 'native_media') return mediaCard(container, format);
    const c = pick(format);
    if (!container || !c) return null;
    ensureCss();
    track('impression', c, format);
    const el = document.createElement('div');
    el.className = 'abrak-ad abrak-ad-banner' + (format === 'large_banner' ? ' large' : '') + (format === 'medium_rectangle' ? ' rect' : '');
    el.dir = fa() ? 'rtl' : 'ltr';
    el.innerHTML =
      '<img alt="">' +
      '<div class="abrak-ad-copy"><div class="abrak-ad-kicker"></div><div class="abrak-ad-title"></div><div class="abrak-ad-body"></div></div>' +
      '<button class="abrak-ad-cta" type="button"></button>';
    el.querySelector('img').src = c.icon_url;
    el.querySelector('.abrak-ad-kicker').textContent = t('From Abrak Studio', 'از ابرک استودیو');
    el.querySelector('.abrak-ad-title').textContent = headline(c);
    el.querySelector('.abrak-ad-body').textContent = body(c);
    el.querySelector('.abrak-ad-cta').textContent = cta(c);
    el.addEventListener('click', function () { open(c, format); });
    container.replaceChildren(el);
    return el;
  }

  // Image, or a muted looping video with a mute button. Calls onAspect with the
  // file's real width / height so the ad can switch to its portrait layout.
  function media(c, video, onAspect) {
    const box = document.createElement('div');
    box.className = 'abrak-ad-media';
    let videoReady = false;
    function showImage() {
      if (!c.image_url) return;
      const img = document.createElement('img');
      img.alt = '';
      img.addEventListener('load', function () {
        if (!videoReady) onAspect(img.naturalWidth / img.naturalHeight);
      });
      img.addEventListener('error', function () { img.remove(); });
      img.src = c.image_url;
      box.prepend(img);
    }
    showImage(); // the creative, or the poster behind a loading video
    if (!video) return box;
    const vid = document.createElement('video');
    vid.muted = true;
    vid.defaultMuted = true;
    vid.autoplay = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');
    const mute = document.createElement('button');
    mute.type = 'button';
    mute.className = 'abrak-ad-mute';
    mute.hidden = true;
    function paintMute() {
      mute.textContent = vid.muted ? '🔇' : '🔊';
      mute.setAttribute('aria-label', vid.muted ? t('Unmute', 'پخش صدا') : t('Mute', 'قطع صدا'));
    }
    paintMute();
    mute.addEventListener('click', function (ev) {
      ev.stopPropagation();
      vid.muted = !vid.muted;
      paintMute();
    });
    vid.addEventListener('loadedmetadata', function () {
      if (!vid.videoWidth) return;
      videoReady = true;
      mute.hidden = false;
      onAspect(vid.videoWidth / vid.videoHeight);
    });
    vid.addEventListener('loadeddata', function () {
      const poster = box.querySelector('img');
      if (poster) poster.remove();
      // Start here, not at creation: browsers ignore play() until the ad is on the page.
      const playing = vid.play();
      if (playing && playing.catch) playing.catch(function () {});
    });
    vid.addEventListener('error', function () { vid.remove(); mute.remove(); });
    vid.src = c.video_url;
    box.append(vid, mute);
    return box;
  }

  // In-feed card. Very tall files are shown whole inside a 4:5 frame.
  function mediaCard(container, format) {
    format = format || 'native_media';
    const c = pick(format);
    if (!container || !c) return null;
    ensureCss();
    track('impression', c, format);
    const native = format === 'native_media';
    const el = document.createElement('div');
    el.className = 'abrak-ad abrak-ad-card';
    el.dir = fa() ? 'rtl' : 'ltr';
    el.innerHTML =
      '<div class="abrak-ad-card-row"><img class="icon" alt="">' +
      '<div class="abrak-ad-copy"><div class="abrak-ad-kicker"></div><div class="abrak-ad-title"></div><div class="abrak-ad-body"></div></div>' +
      '<button class="abrak-ad-cta" type="button"></button></div>';
    el.querySelector('.icon').src = iconFor(c);
    el.querySelector('.abrak-ad-kicker').textContent = t('From Abrak Studio', 'از ابرک استودیو');
    el.querySelector('.abrak-ad-title').textContent = native ? appName(c) : headline(c);
    el.querySelector('.abrak-ad-body').textContent = native ? body(c) : '';
    el.querySelector('.abrak-ad-cta').textContent = cta(c);
    const box = media(c, native && !!c.video_url, function (aspect) {
      box.style.aspectRatio = String(Math.min(2.4, Math.max(0.8, aspect)));
    });
    el.prepend(box);
    el.addEventListener('click', function () { open(c, format); });
    container.replaceChildren(el);
    return el;
  }

  function showFullscreen(format, rewarded) {
    const c = pick(format);
    if (!c) return Promise.resolve(false);
    ensureCss();
    track('impression', c, format);
    return new Promise(function (resolve) {
      const root = document.createElement('div');
      root.className = 'abrak-ad-full';
      root.dir = fa() ? 'rtl' : 'ltr';
      let left = rewarded ? 5 : 0;
      root.innerHTML =
        '<div class="top"><div class="abrak-ad-kicker"></div><div class="grow"></div><button class="close" type="button">×</button></div>' +
        '<div class="hero"><img class="icon" alt=""><h2></h2><p></p></div>' +
        '<button class="abrak-ad-cta install" type="button"></button>' +
        (rewarded ? '<button class="abrak-ad-cta claim" type="button" style="margin-top:12px;background:#2a2650;color:#f5bd58"></button>' : '');
      root.querySelector('.abrak-ad-kicker').textContent = t('From Abrak Studio', 'از ابرک استودیو');
      root.querySelector('img').src = c.icon_url;
      root.querySelector('h2').textContent = headline(c);
      root.querySelector('p').textContent = body(c);
      root.querySelector('.install').textContent = cta(c);
      const closeBtn = root.querySelector('.close');
      const claimBtn = root.querySelector('.claim');
      function paint() {
        if (!rewarded) return;
        claimBtn.disabled = left > 0;
        claimBtn.textContent = left > 0 ? t('Reward in ' + left + ' s', left + ' ثانیه دیگر') : t('Claim reward', 'دریافت پاداش');
        closeBtn.style.visibility = left > 0 ? 'hidden' : 'visible';
      }
      paint();
      const timer = rewarded ? setInterval(function () {
        left = Math.max(0, left - 1);
        paint();
        if (left === 0) clearInterval(timer);
      }, 1000) : null;
      const isVideo = format === 'video_interstitial' || format === 'rewarded_video';
      let aspect = 0;
      function fit() {
        if (!aspect) return;
        const portrait = aspect < 0.9;
        const screen = global.innerWidth / global.innerHeight;
        root.classList.toggle('portrait', portrait);
        // Fill the screen only when that crops at most a quarter of the file.
        root.classList.toggle('fill', portrait && Math.min(aspect / screen, screen / aspect) >= 0.75);
        root.style.setProperty('--abrak-aspect', String(aspect));
      }
      if (isVideo || format === 'image_interstitial') {
        root.classList.add('has-media');
        root.querySelector('img.icon').replaceWith(media(c, isVideo, function (value) { aspect = value; fit(); }));
        global.addEventListener('resize', fit);
      }
      function finish(earned) {
        if (timer) clearInterval(timer);
        global.removeEventListener('resize', fit);
        root.remove();
        if (rewarded && earned) track('reward', c, format);
        resolve(!!earned);
      }
      closeBtn.addEventListener('click', function () { finish(!rewarded); });
      root.querySelector('.install').addEventListener('click', function () { open(c, format); });
      if (claimBtn) claimBtn.addEventListener('click', function () { if (left === 0) finish(true); });
      document.body.appendChild(root);
    });
  }

  global.AbrakAds = {
    init: init,
    setLocale: setLocale,
    locale: function () { return state.locale; },
    banner: banner,
    grid: grid,
    collage: collage,
    native: function (container) { return banner(container, { format: 'native' }); },
    showInterstitial: function () { return showFullscreen('interstitial', false); },
    showAppOpen: function () { return showFullscreen('app_open', false); },
    showRewarded: function () { return showFullscreen('rewarded', true); },
    mediaCard: mediaCard,
    showImageInterstitial: function () { return showFullscreen('image_interstitial', false); },
    showVideoInterstitial: function () { return showFullscreen('video_interstitial', false); },
    showRewardedVideo: function () { return showFullscreen('rewarded_video', true); },
    hasFill: function () { return !!pick('interstitial'); },
    pick: pick,
  };
})(window);
