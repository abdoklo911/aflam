/* أفلامنا — التطبيق.
   كل المحتوى بيتقرا من data/films.json، فإضافة فيلم أو مشهد جديد
   مش محتاجة أى تعديل فى الكود. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var nav = document.getElementById('nav');
  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var data = null;

  function toAr(v) {
    return String(v).replace(/\d/g, function (d) { return AR[+d]; });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function filmById(id) {
    var films = (data && data.films) || [];
    for (var i = 0; i < films.length; i++) if (films[i].id === id) return films[i];
    return null;
  }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';

  /* ---------- الصفحة الرئيسية ---------- */
  function renderHome() {
    var films = (data && data.films) || [];
    var first = films[0];
    var html = '';

    if (first) {
      html +=
        '<a class="hero" href="#/film/' + encodeURIComponent(first.id) + '">' +
          '<div class="hero-media">' +
            '<img src="' + esc(first.poster) + '" alt="بوستر فيلم ' + esc(first.title) + '">' +
            '<span class="hero-play">' + ICON_PLAY + '</span>' +
          '</div>' +
          '<div class="hero-body">' +
            '<div class="eyebrow">أحدث فيلم</div>' +
            '<h1>' + esc(first.title) + '</h1>' +
            '<p>' + esc(first.description) + '</p>' +
            '<div class="hero-cta"><span class="btn">' + ICON_PLAY + ' اتفرج</span></div>' +
          '</div>' +
        '</a>';
    }

    /* مساحة إعلان: بانر تحت الهيرو — فاضية، مفيش كود إعلانات */
    html += '<div class="ad-slot ad-banner" data-ad-slot="home-banner" aria-hidden="true"></div>';

    html += '<h2 class="section-title">الأفلام <span class="count">' +
      toAr(films.length) + ' فيلم</span></h2>';

    if (!films.length) {
      html += '<p class="empty">لسه مفيش أفلام مضافة.</p>';
    } else {
      html += films.map(function (f) {
        var n = (f.scenes || []).length;
        return '<a class="film-card" href="#/film/' + encodeURIComponent(f.id) + '">' +
          '<img src="' + esc(f.poster) + '" alt="بوستر ' + esc(f.title) + '" loading="lazy">' +
          '<div class="fc-body">' +
            '<h3>' + esc(f.title) + '</h3>' +
            '<div class="fc-meta">' + esc(f.genre || '') +
              (f.year ? ' · ' + toAr(f.year) : '') + ' · ' + toAr(n) + ' مشاهد</div>' +
            '<div class="fc-desc">' + esc(f.description || '') + '</div>' +
          '</div>' +
        '</a>';
      }).join('');
    }

    /* مساحة إعلان: إن-أرتيكل فى الرئيسية — فاضية */
    html += '<div class="ad-slot ad-in-article" data-ad-slot="home-in-article" aria-hidden="true"></div>';
    return html;
  }

  /* ---------- صفحة الفيلم ---------- */
  function renderFilm(film) {
    var scenes = film.scenes || [];
    var html =
      '<a class="back" href="#/">' + ICON_BACK + ' كل الأفلام</a>' +
      '<div class="film-head">' +
        '<h1>' + esc(film.title) + '</h1>' +
        '<div class="meta">' + esc(film.genre || '') +
          (film.year ? ' · ' + toAr(film.year) : '') + ' · ' + toAr(scenes.length) + ' مشاهد</div>' +
        '<p class="desc">' + esc(film.description) + '</p>' +
      '</div>' +
      /* مساحة إعلان: بانر أعلى صفحة الفيلم — فاضية */
      '<div class="ad-slot ad-banner" data-ad-slot="film-banner" aria-hidden="true"></div>' +
      '<h2 class="section-title">المشاهد <span class="count">' + toAr(scenes.length) + '</span></h2>';

    html += scenes.map(function (s, i) {
      var block =
        '<article class="scene">' +
          '<video controls playsinline preload="none" poster="' + esc(s.poster) + '" ' +
            'src="' + esc(s.src) + '" title="' + esc(s.title) + '"></video>' +
          '<div class="scene-body">' +
            '<div class="scene-num">المشهد ' + toAr(i + 1) +
              (s.duration ? ' · ' + esc(s.duration) : '') + '</div>' +
            '<h3>' + esc(s.title) + '</h3>' +
            '<p class="note">' + esc(s.note || '') + '</p>' +
            (s.dialogue ? '<div class="dialogue">' + esc(s.dialogue).replace(/\n/g, '<br>') + '</div>' : '') +
          '</div>' +
        '</article>';
      /* مساحة إعلان: إن-أرتيكل بعد المشهد التانى — فاضية */
      if (i === 1) {
        block += '<div class="ad-slot ad-in-article" data-ad-slot="film-in-article" aria-hidden="true"></div>';
      }
      return block;
    }).join('');

    return html;
  }

  /* ---------- عن الموقع ---------- */
  function renderAbout() {
    var about = (data && data.site && data.site.about) || '';
    return '<div class="film-head" style="margin-top:18px">' +
        '<h1>عن الموقع</h1>' +
        '<p class="desc" style="margin-top:10px">' + esc(about) + '</p>' +
      '</div>' +
      '<div class="ad-slot ad-in-article" data-ad-slot="about-in-article" aria-hidden="true"></div>';
  }

  /* ---------- الراوتر ---------- */
  function setNav(path) {
    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      var r = links[i].getAttribute('data-route');
      if (r === path) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
  }

  function route() {
    if (!data) return;
    var hash = location.hash.replace(/^#/, '') || '/';
    var path = hash.split('?')[0];
    var title = data.site && data.site.name ? data.site.name : 'أفلامنا';
    var html;

    if (path.indexOf('/film/') === 0) {
      var film = filmById(decodeURIComponent(path.slice(6)));
      if (film) {
        html = renderFilm(film);
        document.title = film.title + ' — ' + title;
        setNav('/');
      } else {
        html = '<p class="empty">الفيلم ده مش موجود. <a href="#/" style="color:var(--accent)">ارجع لكل الأفلام</a></p>';
        document.title = title;
        setNav('/');
      }
    } else if (path === '/about') {
      html = renderAbout();
      document.title = 'عن الموقع — ' + title;
      setNav('/about');
    } else {
      html = renderHome();
      document.title = title + ' — ' + (data.site.tagline || '');
      setNav('/');
    }

    app.innerHTML = html;
    window.scrollTo(0, 0);
    bindVideos();
  }

  /* فيديو واحد بس بيشتغل فى نفس الوقت */
  function bindVideos() {
    var vids = app.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) {
      vids[i].addEventListener('play', function () {
        for (var j = 0; j < vids.length; j++) {
          if (vids[j] !== this && !vids[j].paused) vids[j].pause();
        }
      });
    }
  }

  /* ---------- التشغيل ---------- */
  fetch('data/films.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (json) {
      data = json;
      route();
      window.addEventListener('hashchange', route);
    })
    .catch(function (err) {
      app.innerHTML = '<p class="empty">مش قادرين نحمّل الأفلام دلوقتى (' +
        esc(err.message) + '). جرّب تحديث الصفحة.</p>';
    });
})();
