/* أفلامنا — منطق التطبيق */

(function () {
  'use strict';

  var DATA_URL = 'films.json';
  var GATE_SECONDS = 5;

  var state = {
    data: null,
    items: [],
    category: null,
    query: ''
  };

  var el = {};
  var current = null;      // العنصر المفتوح حالياً
  var gateTimer = null;
  var gateAdLoaded = false;
  var lastFocus = null;

  /* ---------- أيقونات التصنيفات ---------- */

  var CAT_ICONS = {
    drama: '<path d="M4 5h16v14H4z"/><path d="M4 9h16"/><path d="M8 5v4M16 5v4"/><path d="M9.5 13.5c.6-.9 1.5-1.4 2.5-1.4s1.9.5 2.5 1.4"/>',
    cartoon: '<circle cx="12" cy="12" r="8"/><path d="M9 10h.01M15 10h.01"/><path d="M8.5 14.5c.9 1.1 2.1 1.7 3.5 1.7s2.6-.6 3.5-1.7"/>',
    doc: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 6v12M17 6v12"/><path d="M3 10h4M17 10h4M3 14h4M17 14h4"/>',
    short: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M3 7l2.5-3h13L21 7"/><path d="M9.5 11.5l4 2.5-4 2.5z"/>',
    star: '<path d="M12 4.5l2.3 4.7 5.2.7-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1L4.5 9.9l5.2-.7z"/>'
  };

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function toAr(value) {
    return String(value).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }

  function svgIcon(name) {
    var body = CAT_ICONS[name] || CAT_ICONS.star;
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  }

  /* ---------- تحميل البيانات ---------- */

  function boot() {
    el.grid = document.getElementById('grid');
    el.stateMsg = document.getElementById('stateMsg');
    el.sectionTitle = document.getElementById('sectionTitle');
    el.sectionCount = document.getElementById('sectionCount');
    el.sceneStrip = document.getElementById('sceneStrip');
    el.pageTitle = document.getElementById('pageTitle');
    el.searchBtn = document.getElementById('searchBtn');
    el.searchBar = document.getElementById('searchBar');
    el.searchInput = document.getElementById('searchInput');
    el.menuBtn = document.getElementById('menuBtn');
    el.scrim = document.getElementById('scrim');
    el.drawer = document.getElementById('drawer');
    el.drawerClose = document.getElementById('drawerClose');
    el.catList = document.getElementById('catList');
    el.modalWrap = document.getElementById('modalWrap');
    el.modal = el.modalWrap.querySelector('.modal');
    el.modalClose = document.getElementById('modalClose');
    el.modalTitle = document.getElementById('modalTitle');
    el.watchBtn = document.getElementById('watchBtn');
    el.downloadBtn = document.getElementById('downloadBtn');
    el.gate = document.getElementById('gate');
    el.gateHint = document.getElementById('gateHint');
    el.skipBtn = document.getElementById('skipBtn');
    el.player = document.getElementById('player');
    el.playerClose = document.getElementById('playerClose');
    el.playerFilm = document.getElementById('playerFilm');
    el.playerMeta = document.getElementById('playerMeta');
    el.video = document.getElementById('video');
    el.sceneTitle = document.getElementById('sceneTitle');
    el.sceneNote = document.getElementById('sceneNote');
    el.sceneDialogue = document.getElementById('sceneDialogue');
    el.prevBtn = document.getElementById('prevBtn');
    el.nextBtn = document.getElementById('nextBtn');

    if (!document.getElementById('adSlot').children.length) {
      document.getElementById('adSlot').classList.add('is-empty');
    }

    bindUI();

    fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        state.data = data;
        state.items = flatten(data);
        document.title = (data.site && data.site.name ? data.site.name : 'أفلامنا') + ' — الرئيسية';
        renderCategories();
        renderGrid();
      })
      .catch(function () {
        el.stateMsg.hidden = false;
        el.stateMsg.textContent = 'مش قادرين نجيب الأفلام دلوقتى. جرّب تحدّث الصفحة.';
      });
  }

  /* ---------- تجهيز العناصر ---------- */

  function flatten(data) {
    var items = [];
    (data.films || []).forEach(function (film, fi) {
      var scenes = film.scenes && film.scenes.length ? film.scenes : [{
        id: 'main',
        title: film.title,
        note: film.description || '',
        src: film.src || '',
        poster: film.poster || '',
        duration: film.duration || '',
        dialogue: null
      }];
      scenes.forEach(function (scene, si) {
        items.push({
          film: film,
          filmIndex: fi,
          scene: scene,
          sceneIndex: si,
          sceneCount: scenes.length
        });
      });
    });
    return items;
  }

  function matches(item) {
    if (state.category) {
      var cat = state.category;
      var genre = (item.film.genre || '').trim();
      if (genre !== cat.name && genre !== cat.id) return false;
    }
    if (state.query) {
      var q = state.query.trim().toLowerCase();
      if (!q) return true;
      var hay = (item.scene.title + ' ' + item.film.title + ' ' + (item.scene.note || '')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function renderGrid() {
    var list = state.items.filter(matches);
    el.grid.innerHTML = '';

    el.sectionTitle.textContent = state.query ? 'نتايج البحث' : (state.category ? state.category.name : 'أحدث المشاهد');
    el.sectionCount.textContent = list.length ? toAr(list.length) + ' مشهد' : '';

    if (!list.length) {
      el.stateMsg.hidden = false;
      el.stateMsg.textContent = state.query
        ? 'مفيش نتايج للبحث ده.'
        : 'مفيش حاجة فى التصنيف ده لسه.';
      return;
    }
    el.stateMsg.hidden = true;

    var frag = document.createDocumentFragment();
    list.forEach(function (item, i) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('aria-label', 'افتح ' + item.scene.title);
      card.innerHTML =
        '<span class="card-poster">' +
          '<img src="' + (item.scene.poster || item.film.poster || '') + '" alt="" loading="' + (i < 6 ? 'eager' : 'lazy') + '" decoding="async">' +
        '</span>' +
        '<span class="card-title">' + escapeHtml(item.scene.title) + '</span>' +
        '<span class="card-sub">' + escapeHtml(item.film.title) + '</span>';
      card.addEventListener('click', function () { openModal(item); });
      frag.appendChild(card);
    });
    el.grid.appendChild(frag);
  }

  function renderCategories() {
    var cats = (state.data && state.data.categories) || [];
    el.catList.innerHTML = '';

    var all = document.createElement('li');
    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'cat-row';
    allBtn.innerHTML = '<span>كل الأفلام</span><span class="cat-dot">' + svgIcon('star') + '</span>';
    allBtn.addEventListener('click', function () { selectCategory(null); });
    all.appendChild(allBtn);
    el.catList.appendChild(all);

    cats.forEach(function (cat) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-row';
      btn.dataset.cat = cat.id;
      btn.innerHTML = '<span>' + escapeHtml(cat.name) + '</span><span class="cat-dot">' + svgIcon(cat.icon) + '</span>';
      btn.addEventListener('click', function () { selectCategory(cat); });
      li.appendChild(btn);
      el.catList.appendChild(li);
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- التصنيفات ---------- */

  function selectCategory(cat) {
    state.category = cat;
    state.query = '';
    el.searchInput.value = '';
    el.pageTitle.textContent = cat ? cat.name : 'الرئيسية';
    document.title = (state.data.site.name || 'أفلامنا') + ' — ' + (cat ? cat.name : 'الرئيسية');
    Array.prototype.forEach.call(el.catList.querySelectorAll('.cat-row'), function (row) {
      var id = row.dataset.cat || '';
      row.classList.toggle('active', cat ? id === cat.id : id === '');
    });
    renderGrid();
    closeDrawer();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------- الدرج ---------- */

  function openDrawer() {
    el.scrim.hidden = false;
    requestAnimationFrame(function () { el.scrim.classList.add('show'); });
    el.drawer.classList.add('open');
    el.drawer.setAttribute('aria-hidden', 'false');
    el.menuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    el.drawer.classList.remove('open');
    el.drawer.setAttribute('aria-hidden', 'true');
    el.menuBtn.setAttribute('aria-expanded', 'false');
    el.scrim.classList.remove('show');
    setTimeout(function () {
      if (!el.drawer.classList.contains('open')) el.scrim.hidden = true;
    }, 240);
  }

  /* ---------- البوب أب ---------- */

  function openModal(item) {
    current = item;
    lastFocus = document.activeElement;
    el.modalTitle.textContent = item.scene.title;
    el.downloadBtn.href = item.scene.src;
    el.downloadBtn.setAttribute('download', downloadName(item));
    el.modalWrap.hidden = false;
    el.modalWrap.classList.remove('closing');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { el.watchBtn.focus({ preventScroll: true }); }, 30);
  }

  function closeModal() {
    if (el.modalWrap.hidden) return;
    el.modalWrap.classList.add('closing');
    setTimeout(function () {
      el.modalWrap.hidden = true;
      el.modalWrap.classList.remove('closing');
      if (!el.gate.hidden || !el.player.hidden) return;
      document.body.style.overflow = '';
    }, 150);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function downloadName(item) {
    var clean = function (s) {
      return String(s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-');
    };
    return clean(item.film.title) + '-' + clean(item.scene.title) + '.mp4';
  }

  /* ---------- بوابة الإعلان ---------- */

  function loadGateAd() {
    if (gateAdLoaded) return;
    gateAdLoaded = true;
    try {
      if (sessionStorage.getItem('aflam-vignette-session') === 'shown') return;
      sessionStorage.setItem('aflam-vignette-session', 'shown');
    } catch (e) {
      // Keep the in-memory guard if session storage is unavailable.
    }
    var holder = document.getElementById('gateAdCode');
    if (!holder) return;
    var s = document.createElement('script');
    s.textContent = holder.textContent;
    document.body.appendChild(s);
  }

  function loadOnclickAd() {
    if (window.aflamOnclickAdLoaded) return;
    window.aflamOnclickAdLoaded = true;
    var s = document.createElement('script');
    s.dataset.zone = '12472536';
    s.src = 'https://al5sm.com/tag.min.js';
    document.body.appendChild(s);
  }

  function openGate(item) {
    loadGateAd();
    current = item;
    el.gate.hidden = false;
    el.gate.classList.remove('closing');
    el.skipBtn.hidden = true;
    el.gateHint.hidden = false;
    var left = GATE_SECONDS;
    el.gateHint.textContent = 'الإعلان هيتخطى بعد ' + toAr(left) + ' ثوانى…';

    clearInterval(gateTimer);
    gateTimer = setInterval(function () {
      left -= 1;
      if (left > 0) {
        el.gateHint.textContent = 'الإعلان هيتخطى بعد ' + toAr(left) + ' ثوانى…';
      } else {
        clearInterval(gateTimer);
        el.gateHint.hidden = true;
        el.skipBtn.hidden = false;
      }
    }, 1000);
  }

  function closeGate(thenPlay) {
    clearInterval(gateTimer);
    el.gate.classList.add('closing');
    setTimeout(function () {
      el.gate.hidden = true;
      el.gate.classList.remove('closing');
      if (thenPlay) openPlayer(current);
      else document.body.style.overflow = '';
    }, 180);
  }

  /* ---------- المشغل ---------- */

  function openPlayer(item) {
    if (!item) return;
    el.player.hidden = false;
    el.player.classList.remove('closing');
    document.body.style.overflow = 'hidden';
    playScene(item);
  }

  function playScene(item) {
    current = item;
    var scene = item.scene;
    var film = item.film;

    el.playerFilm.textContent = film.title;
    el.playerMeta.textContent = 'المشهد ' + toAr(item.sceneIndex + 1) + ' من ' + toAr(item.sceneCount);

    el.video.poster = scene.poster || film.poster || '';
    el.video.src = scene.src;
    el.video.load();

    var p = el.video.play();
    if (p && p.catch) p.catch(function () { /* المتصفح ممكن يرفض التشغيل التلقائى */ });

    el.sceneTitle.textContent = scene.title;
    el.sceneNote.textContent = scene.note || '';
    if (scene.dialogue) {
      el.sceneDialogue.hidden = false;
      el.sceneDialogue.textContent = scene.dialogue;
    } else {
      el.sceneDialogue.hidden = true;
      el.sceneDialogue.textContent = '';
    }

    el.prevBtn.disabled = item.sceneIndex === 0;
    el.nextBtn.disabled = item.sceneIndex >= item.sceneCount - 1;

    renderStrip(item);
    el.player.scrollTop = 0;
  }

  function renderStrip(item) {
    var filmItems = state.items.filter(function (it) { return it.filmIndex === item.filmIndex; });
    el.sceneStrip.innerHTML = '';
    filmItems.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'strip-item' + (it === item ? ' active' : '');
      b.innerHTML = '<img src="' + (it.scene.poster || it.film.poster || '') + '" alt="" loading="lazy" decoding="async">' +
        '<span>' + escapeHtml(it.scene.title) + '</span>';
      b.addEventListener('click', function () {
        if (it === current) return;
        playScene(it);
      });
      el.sceneStrip.appendChild(b);
    });
  }

  function closePlayer() {
    el.video.pause();
    el.player.classList.add('closing');
    setTimeout(function () {
      el.player.hidden = true;
      el.player.classList.remove('closing');
      el.video.removeAttribute('src');
      el.video.load();
      document.body.style.overflow = '';
    }, 210);
  }

  function sibling(step) {
    if (!current) return null;
    var filmItems = state.items.filter(function (it) { return it.filmIndex === current.filmIndex; });
    var idx = filmItems.indexOf(current);
    return filmItems[idx + step] || null;
  }

  /* ---------- ربط الأحداث ---------- */

  function bindUI() {
    el.searchBtn.addEventListener('click', function () {
      var open = el.searchBar.classList.toggle('open');
      el.searchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { el.searchInput.focus(); }, 180);
      else {
        el.searchInput.value = '';
        state.query = '';
        renderGrid();
      }
    });

    el.searchInput.addEventListener('input', function () {
      state.query = el.searchInput.value;
      renderGrid();
    });

    el.menuBtn.addEventListener('click', openDrawer);
    el.drawerClose.addEventListener('click', closeDrawer);
    el.scrim.addEventListener('click', closeDrawer);

    el.modalClose.addEventListener('click', closeModal);
    el.modalWrap.addEventListener('click', function (e) {
      if (e.target === el.modalWrap) closeModal();
    });

    el.watchBtn.addEventListener('click', function () {
      var item = current;
      loadOnclickAd();
      closeModal();
      setTimeout(function () { openGate(item); }, 120);
    });

    el.skipBtn.addEventListener('click', function () { closeGate(true); });

    el.playerClose.addEventListener('click', closePlayer);
    el.prevBtn.addEventListener('click', function () {
      var prev = sibling(-1);
      if (prev) playScene(prev);
    });
    el.nextBtn.addEventListener('click', function () {
      var next = sibling(1);
      if (next) playScene(next);
    });
    el.video.addEventListener('ended', function () {
      var next = sibling(1);
      if (next) playScene(next);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!el.player.hidden) closePlayer();
      else if (!el.gate.hidden) return;
      else if (!el.modalWrap.hidden) closeModal();
      else if (el.drawer.classList.contains('open')) closeDrawer();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
