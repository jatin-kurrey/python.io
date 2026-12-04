/* ============================================================
   PyHero — Platform Engine
   Theme · Search · Progress · Roadmap · Dashboard · Quiz · Certificate
   ============================================================ */
(function () {
  'use strict';

  /* ---------- tiny helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  function toast(msg, ms) {
    var t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
  }

  /* ---------- theme ---------- */
  function initTheme() {
    var saved = LS.get('pyhero-theme', 'light');
    document.documentElement.setAttribute('data-theme', saved === 'dark' ? 'dark' : 'light');
    var btn = $('#theme-toggle');
    var sync = function () { if (btn) btn.textContent = document.documentElement.getAttribute('data-theme') === 'light' ? '☾' : '☀'; };
    sync();
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', cur);
      LS.set('pyhero-theme', cur);
      sync();
    });
    // lessons pages have no toggle button — inject one
    if (!btn && $('.nav')) {
      btn = document.createElement('button');
      btn.className = 'theme-toggle'; btn.id = 'theme-toggle';
      btn.title = 'Theme badlo'; btn.setAttribute('aria-label', 'Toggle theme');
      $('.nav').appendChild(btn);
      initTheme(); sync();
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', cur);
        LS.set('pyhero-theme', cur);
        btn.textContent = cur === 'light' ? '☾' : '☀';
      });
      btn.textContent = document.documentElement.getAttribute('data-theme') === 'light' ? '☾' : '☀';
    }
  }

  /* ---------- progress store ---------- */
  var PROGRESS_KEY = 'pyhero-progress-v1';
  function loadProgress() {
    try { return JSON.parse(LS.get(PROGRESS_KEY, null)) || { days: {}, checks: {}, quizzes: {}, name: '' }; }
    catch (e) { return { days: {}, checks: {}, quizzes: {}, name: '' }; }
  }
  function saveProgress(p) { LS.set(PROGRESS_KEY, JSON.stringify(p)); }
  function dayComplete(n) { var p = loadProgress(); return !!p.days[n]; }
  function setDayComplete(n, done) {
    var p = loadProgress();
    if (done) p.days[n] = Date.now(); else delete p.days[n];
    saveProgress(p);
  }
  function totalChecksDone() {
    var p = loadProgress(), n = 0, k;
    for (k in p.checks) if (p.checks[k] === 1) n++;
    return n;
  }
  function quizzesPassed() {
    var p = loadProgress(), n = 0, k;
    if (typeof QUIZZES !== 'undefined') {
      QUIZZES.forEach(function (q) { if ((p.quizzes[q.id] || 0) >= Math.ceil(q.questions.length * 0.6)) n++; });
    }
    return n;
  }

  /* ---------- roadmap (index.html) ---------- */
  function renderRoadmap() {
    var grid = $('#roadmap-grid');
    if (!grid || typeof COURSE === 'undefined') return;
    var html = '';
    COURSE.phases.forEach(function (ph) {
      html += '<div class="phase-head">' + esc(ph.name) + ' <span>' + esc(ph.tag) + '</span></div>';
      ph.lessons.forEach(function (l) {
        var done = dayComplete(l.n);
        html += '<a class="day-card' + (done ? ' done' : '') + '" href="lessons/' + l.file + '">' +
          '<div class="num">' + esc(l.num) + '</div>' +
          '<h3>' + esc(l.title) + '</h3>' +
          '<p>' + esc(l.desc) + '</p>' +
          '<span class="status' + (done ? '' : '') + '">' + (done ? 'Completed — revise karo' : 'Start lesson') + '</span>' +
          '</a>';
      });
    });
    grid.innerHTML = html;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- animated counters (index) ---------- */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseInt(el.getAttribute('data-count'), 10), cur = 0;
        var step = Math.max(1, Math.round(target / 40));
        var iv = setInterval(function () {
          cur += step;
          if (cur >= target) { cur = target; clearInterval(iv); }
          el.textContent = cur + (cur >= target && target > 1 ? '+' : '');
        }, 30);
        io.unobserve(el);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- search ---------- */
  var searchIndex = null;
  function initSearch() {
    var overlay = $('#search-overlay');
    if (!overlay) return;
    var input = $('#search-input'), results = $('#search-results');
    var openBtn = $('#search-open');
    var hl = -1, items = [];

    function ensureIndex() {
      if (searchIndex || typeof SEARCH_INDEX === 'undefined') return;
      searchIndex = SEARCH_INDEX;
    }

    function open() {
      overlay.classList.add('open');
      input.value = ''; render('');
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() { overlay.classList.remove('open'); hl = -1; }
    function render(q) {
      ensureIndex();
      q = q.trim().toLowerCase();
      if (!searchIndex) { results.innerHTML = '<div class="search-hint">Index load nahi hua…</div>'; return; }
      var hits;
      if (!q) {
        hits = searchIndex.slice(0, 8);
      } else {
        hits = searchIndex.map(function (d) {
          var t = d.t.toLowerCase(), x = d.x.toLowerCase();
          var score = 0;
          if (t.indexOf(q) !== -1) score += 100;
          var qi = q.split(/\s+/);
          qi.forEach(function (w) {
            if (t.indexOf(w) !== -1) score += 20;
            if (x.indexOf(w) !== -1) score += 4;
          });
          return { d: d, s: score };
        }).filter(function (r) { return r.s > 0; })
          .sort(function (a, b) { return b.s - a.s; })
          .slice(0, 10).map(function (r) { return r.d; });
      }
      items = hits;
      hl = hits.length ? 0 : -1;
      results.innerHTML = hits.length ? hits.map(function (d, i) {
        var snippet = d.x.replace(/\s+/g, ' ').substr(0, 110);
        return '<a class="search-result' + (i === 0 ? ' hl' : '') + '" href="lessons/day' + d.n + '.html" data-i="' + i + '">' +
          '<b>Day ' + d.n + ' — ' + esc(d.t) + '</b><span>' + esc(snippet) + '…</span></a>';
      }).join('') : '<div class="search-hint">Kuch nahi mila — dusre keywords try karo (e.g. "loop", "file", "class")</div>';
    }

    document.addEventListener('keydown', function (e) {
      var inField = /input|textarea/i.test((e.target.tagName || ''));
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !inField && !overlay.classList.contains('open'))) {
        e.preventDefault(); open();
      } else if (e.key === 'Escape') { close(); }
    });
    if (openBtn) openBtn.addEventListener('click', open);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        $$('.search-result', results).forEach(function (el, i) { el.classList.toggle('hl', i === hl); });
        var cur = $$('.search-result', results)[hl];
        if (cur) cur.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && hl >= 0 && items[hl]) {
        window.location.href = 'lessons/day' + items[hl].n + '.html';
      }
    });
    results.addEventListener('click', function () { setTimeout(close, 50); });
  }

  /* ---------- back to top ---------- */
  function initBackTop() {
    var btn = $('#back-top');
    if (!btn) return;
    window.addEventListener('scroll', function () {
      btn.classList.toggle('show', window.scrollY > 600);
    }, { passive: true });
    btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ============================================================
     LESSON PAGE ENHANCEMENTS (lessons/dayN.html)
     ============================================================ */
  function currentDay() {
    var m = location.pathname.match(/day(\d+)\.html/);
    return m ? parseInt(m[1], 10) : null;
  }

  function initLesson() {
    var n = currentDay();
    if (!n) return;

    // copy buttons on code blocks (skip if already added)
    $$('pre.src').forEach(function (pre) {
      if (pre.querySelector('.copy-btn')) return;
      var b = document.createElement('button');
      b.className = 'copy-btn'; b.type = 'button'; b.textContent = '📋 Copy';
      b.addEventListener('click', function () {
        var txt = pre.textContent.replace(/^📋 Copy\s*/m, '');
        var done = function () { b.textContent = '✅ Copied'; toast('Code copy ho gaya.'); setTimeout(function () { b.textContent = '📋 Copy'; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done);
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done(); }
      });
      pre.appendChild(b);
    });

    // "Mark complete" button in hero
    var hero = $('.hero-mini');
    if (hero && !$('#mark-complete')) {
      var wrapBtn = document.createElement('div');
      wrapBtn.style.marginTop = '14px';
      var b = document.createElement('button');
      b.id = 'mark-complete';
      b.className = 'btn btn-sm';
      var paint = function () {
        var done = dayComplete(n);
        b.textContent = done ? 'Completed — click to undo' : 'Mark day as complete';
        b.classList.toggle('btn-ghost', done);
      };
      paint();
      b.addEventListener('click', function () {
        var done = dayComplete(n);
        setDayComplete(n, !done);
        paint();
        if (!done) {
          toast('Day ' + n + ' complete! Agla day kholo.');
          setTimeout(function () { if (n < 45) location.href = 'day' + (n + 1) + '.html'; }, 1400);
        } else toast('Day ' + n + ' incomplete mark ho gaya.');
      });
      wrapBtn.appendChild(b);
      hero.appendChild(wrapBtn);
    }

    // checklist persistence (already inline) + auto-complete day when all ticked
    var boxes = $$('#checklist-items input[type=checkbox]');
    if (boxes.length) {
      var refresh = function () {
        var all = boxes.every(function (cb) { return cb.checked; });
        if (all && !dayComplete(n)) {
          setDayComplete(n, true);
          toast('Saare tasks done — Day ' + n + ' automatically complete!');
        }
      };
      boxes.forEach(function (cb) {
        cb.addEventListener('change', function () {
          var p = loadProgress();
          p.checks['d' + n + '-' + cb.dataset.id] = cb.checked ? 1 : 0;
          saveProgress(p);
          refresh();
        });
      });
      refresh();
    }

    // prev/next pager polish
    $$('.pager a').forEach(function (a) {
      if (/day(\d+)\.html$/.test(a.getAttribute('href') || '')) return;
    });
  }

  /* ============================================================
     DASHBOARD (dashboard.html)
     ============================================================ */
  function initDashboard() {
    var grid = $('#phase-grid');
    if (!grid || typeof COURSE === 'undefined') return;

    var totalDays = 45;
    var doneCount = COURSE.phases.reduce(function (acc, ph) {
      return acc + ph.lessons.filter(function (l) { return dayComplete(l.n); }).length;
    }, 0);
    var pct = Math.round(doneCount / totalDays * 100);

    // ring
    var ring = $('#ring-bar');
    if (ring) {
      var C = 2 * Math.PI * 52;
      ring.setAttribute('stroke-dasharray', C.toFixed(1));
      requestAnimationFrame(function () { ring.setAttribute('stroke-dashoffset', (C * (1 - pct / 100)).toFixed(1)); });
    }
    var label = $('#ring-label'); if (label) label.textContent = pct + '% Complete';
    var sub = $('#ring-sub');
    if (sub) sub.textContent = doneCount + ' / ' + totalDays + ' days complete · ' +
      (pct === 0 ? 'chalo shuru karte hain 🚀' : pct === 100 ? 'sab complete — legend! 🏆' : 'keep going, tum kar loge 💪');
    var bar = $('#overall-bar'); if (bar) bar.style.width = pct + '%';

    // stats
    var checks = 0;
    (function () { var p = loadProgress(), k; for (k in p.checks) if (p.checks[k] === 1) checks++; })();
    $('#stat-days').textContent = doneCount;
    $('#stat-checks').textContent = checks;
    $('#stat-quizzes').textContent = quizzesPassed();
    var phasesDone = COURSE.phases.filter(function (ph) {
      return ph.lessons.every(function (l) { return dayComplete(l.n); });
    }).length;
    $('#stat-phase').textContent = phasesDone + '/8';

    // continue card
    var next = null;
    outer: for (var i = 0; i < COURSE.phases.length; i++) {
      var ls = COURSE.phases[i].lessons;
      for (var j = 0; j < ls.length; j++) if (!dayComplete(ls[j].n)) { next = ls[j]; break outer; }
    }
    if (next) {
      $('#continue-title').textContent = 'Agla Lesson: Day ' + next.n;
      $('#continue-desc').textContent = next.h1 || next.title;
      $('#continue-btn').href = 'lessons/' + next.file;
      $('#continue-btn').textContent = 'Day ' + next.n + ' Kholo →';
    } else {
      $('#continue-title').textContent = 'Sab Complete!';
      $('#continue-desc').textContent = '45/45 days done. Ab certificate banao aur share karo!';
      $('#continue-btn').href = 'certificate.html';
      $('#continue-btn').textContent = 'Certificate Banao';
    }

    // phase cards
    grid.innerHTML = COURSE.phases.map(function (ph, idx) {
      var done = ph.lessons.filter(function (l) { return dayComplete(l.n); }).length;
      var pp = Math.round(done / ph.lessons.length * 100);
      return '<div class="card">' +
        '<div class="flex" style="justify-content:space-between"><h3 class="mt-0 mb-1" style="font-size:14.5px">' + esc(ph.name) + '</h3>' +
        '<span class="badge' + (pp === 100 ? ' green' : '') + '">' + done + '/' + ph.lessons.length + '</span></div>' +
        '<p class="muted small mt-0">' + esc(ph.tag) + '</p>' +
        '<div class="progress-bar"><div style="width:' + pp + '%"></div></div>' +
        '</div>';
    }).join('');

    // all days
    var all = $('#all-days');
    all.innerHTML = COURSE.phases.reduce(function (acc, ph) {
      return acc + ph.lessons.map(function (l) {
        var done = dayComplete(l.n);
        return '<a class="day-card' + (done ? ' done' : '') + '" href="lessons/' + l.file + '">' +
          '<div class="num">' + esc(l.num) + '</div><h3>' + esc(l.title) + '</h3>' +
          '<span class="status">' + (done ? '✅ Complete' : '▶️ Start') + '</span></a>';
      }).join('');
    }, '');

    // backup / import / reset
    $('#export-progress').addEventListener('click', function () {
      var blob = new Blob([LS.get(PROGRESS_KEY, '{}')], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pyhero-progress-backup.json';
      a.click(); URL.revokeObjectURL(a.href);
      toast('Backup download ho gaya.');
    });
    $('#import-progress').addEventListener('click', function () {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try {
            var data = JSON.parse(r.result);
            if (!data || typeof data !== 'object' || !data.days) throw 0;
            saveProgress(data);
            toast('Progress import ho gayi.'); setTimeout(function () { location.reload(); }, 900);
          } catch (e) { toast('Ye valid PyHero backup file nahi hai.'); }
        };
        r.readAsText(f);
      };
      inp.click();
    });
    $('#reset-progress').addEventListener('click', function () {
      if (confirm('Sari progress delete ho jayegi. Pakka?')) {
        LS.del(PROGRESS_KEY);
        // legacy keys bhi clear
        try {
          Object.keys(localStorage).forEach(function (k) { if (/^pycourse-d\d+-/.test(k)) localStorage.removeItem(k); });
        } catch (e) {}
        toast('Progress reset ho gayi.'); setTimeout(function () { location.reload(); }, 700);
      }
    });
  }

  /* ============================================================
     QUIZ ENGINE (quizzes.html) — quizzes.js provides QUIZZES
     ============================================================ */
  function initQuizzes() {
    var list = $('#quiz-list');
    if (!list || typeof QUIZZES === 'undefined') return;

    var p = loadProgress();
    list.innerHTML = QUIZZES.map(function (q, qi) {
      var best = p.quizzes[q.id] || -1;
      return '<div class="quiz-card" data-quiz="' + qi + '">' +
        '<div class="flex" style="justify-content:space-between"><div>' +
        '<span class="badge">' + esc(q.phase) + '</span>' +
        '<h3 class="mt-1 mb-1" style="margin-top:10px">' + esc(q.title) + '</h3>' +
        '<p class="muted small mt-0">' + esc(q.desc) + '</p></div>' +
        (best >= 0 ? '<span class="badge ' + (best / q.questions.length >= 0.6 ? 'green' : 'yellow') + '">Best: ' + best + '/' + q.questions.length + '</span>' : '') +
        '</div>' +
        '<div class="quiz-body"></div>' +
        '<button class="btn btn-sm quiz-start">Quiz Shuru Karo</button>' +
        '</div>';
    }).join('');

    list.addEventListener('click', function (e) {
      var card = e.target.closest('.quiz-card');
      if (!card) return;
      var qi = parseInt(card.getAttribute('data-quiz'), 10);
      var quiz = QUIZZES[qi];
      var body = card.querySelector('.quiz-body');

      if (e.target.classList.contains('quiz-start')) {
        e.target.style.display = 'none';
        startQuiz(quiz, body, card);
      } else if (e.target.classList.contains('quiz-opt')) {
        answerStep(quiz, body, card, e.target);
      } else if (e.target.classList.contains('quiz-next')) {
        nextStep(quiz, body, card);
      }
    });

    function startQuiz(quiz, body, card) {
      body._state = { i: 0, score: 0, answered: false };
      renderQ(quiz, body, 0);
    }
    function renderQ(quiz, body, i) {
      var st = body._state;
      var q = quiz.questions[i];
      st.answered = false;
      body.innerHTML =
        '<p class="muted small mt-2 mb-1">Question ' + (i + 1) + ' / ' + quiz.questions.length + '</p>' +
        '<div class="progress-bar" style="height:6px"><div style="width:' + (i / quiz.questions.length * 100) + '%"></div></div>' +
        '<p class="quiz-q">' + esc(q.q) + '</p>' +
        '<div class="quiz-opts">' + q.options.map(function (o, oi) {
          return '<button class="quiz-opt" data-oi="' + oi + '"><span>' + String.fromCharCode(65 + oi) + '.</span> ' + esc(o) + '</button>';
        }).join('') + '</div>' +
        '<div class="quiz-explain"></div>' +
        '<button class="btn btn-sm quiz-next mt-2" style="display:none">Next →</button>';
    }
    function answerStep(quiz, body, card, optEl) {
      var st = body._state;
      if (st.answered) return;
      st.answered = true;
      var q = quiz.questions[st.i];
      var chosen = parseInt(optEl.getAttribute('data-oi'), 10);
      var correct = chosen === q.a;
      if (correct) st.score++;
      $$('.quiz-opt', body).forEach(function (b) {
        var oi = parseInt(b.getAttribute('data-oi'), 10);
        b.disabled = true;
        if (oi === q.a) b.classList.add('correct');
        else if (oi === chosen) b.classList.add('wrong');
      });
      var ex = body.querySelector('.quiz-explain');
      ex.textContent = (correct ? '✅ Sahi! ' : '❌ Galat — sahi answer: ' + q.options[q.a] + '. ') + (q.explain || '');
      ex.classList.add('show');
      var nextBtn = body.querySelector('.quiz-next');
      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = st.i === quiz.questions.length - 1 ? 'Result Dekho' : 'Next →';
    }
    function nextStep(quiz, body, card) {
      var st = body._state;
      if (st.i < quiz.questions.length - 1) { st.i++; renderQ(quiz, body, st.i); return; }
      // result
      var total = quiz.questions.length;
      var score = st.score;
      var cls = score / total >= 0.8 ? 'good' : score / total >= 0.6 ? 'mid' : 'bad';
      var msg = score / total >= 0.8 ? 'Shandaar!' : score / total >= 0.6 ? 'Theek hai — thoda revise karo' : 'Koi baat nahi — lesson dobara padho';
      var p = loadProgress();
      p.quizzes[quiz.id] = Math.max(p.quizzes[quiz.id] || 0, score);
      saveProgress(p);
      body.innerHTML =
        '<div class="text-center mt-2 mb-2">' +
        '<div class="quiz-score ' + cls + '" style="font-size:34px">' + score + ' / ' + total + '</div>' +
        '<p class="sub">' + msg + '</p>' +
        '<button class="btn btn-sm quiz-start">Dobara Try Karo</button>' +
        '</div>';
      var badge = card.querySelector('.badge:last-of-type') || card.querySelector('.badge');
      if (badge && badge.textContent.indexOf('Best') !== -1) {
        badge.textContent = 'Best: ' + Math.max(score, parseInt((badge.textContent.split('/')[0] || '0').replace(/\D/g, ''))) + '/' + total;
        badge.className = 'badge ' + (score / total >= 0.6 ? 'green' : 'yellow');
      }
      var startBtn = card.querySelector('.quiz-start');
      if (startBtn) startBtn.style.display = 'inline-flex';
    }
  }

  /* ============================================================
     CERTIFICATE (certificate.html)
     ============================================================ */
  function initCertificate() {
    var status = $('#cert-status');
    if (!status) return;
    var REQUIRED = 25;
    var done = totalChecksDone();
    var bar = $('#cert-bar');
    var pct = Math.min(100, Math.round(done / REQUIRED * 100));
    bar.style.width = pct + '%';

    var unlocked = done >= REQUIRED || (function () { var p = loadProgress(); return Object.keys(p.days).length >= 30; })();
    if (unlocked) {
      status.style.borderColor = 'rgba(52,211,153,.5)';
      $('#cert-status-title').textContent = 'Unlocked — ab certificate bana sakte ho';
      $('#cert-status-desc').innerHTML = done + ' tasks complete ho chuke hain. Naam likho aur generate karo 👇';
      $('#cert-area').style.display = 'block';
      var nameInput = $('#cert-name');
      nameInput.value = loadProgress().name || '';
      $('#cert-generate').addEventListener('click', function () {
        var name = nameInput.value.trim();
        if (!name) { toast('Pehle apna naam likho.'); nameInput.focus(); return; }
        var p = loadProgress(); p.name = name; saveProgress(p);
        drawCert(name);
        toast('Certificate ready.');
      });
      $('#cert-download').addEventListener('click', function () {
        var c = $('#cert-canvas');
        var a = document.createElement('a');
        a.href = c.toDataURL('image/png');
        a.download = 'PyHero-Certificate-' + ($('#cert-name').value.trim() || 'student').replace(/\s+/g, '-') + '.png';
        a.click();
        toast('Certificate download ho raha hai…');
      });
      if (loadProgress().name) drawCert(loadProgress().name);
    }

    function drawCert(name) {
      var c = $('#cert-canvas'), x = c.getContext('2d');
      var W = c.width, H = c.height;
      // background — formal ivory
      x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
      // subtle dot grid
      x.fillStyle = 'rgba(16,24,40,0.05)';
      for (var gx = 40; gx < W - 40; gx += 34) {
        for (var gy = 40; gy < H - 40; gy += 34) {
          x.fillRect(gx, gy, 1.6, 1.6);
        }
      }
      // navy header band
      var band = x.createLinearGradient(0, 0, 0, 210);
      band.addColorStop(0, '#0e1a3a'); band.addColorStop(1, '#16264f');
      x.fillStyle = band; x.fillRect(0, 0, W, 200);
      // gold frame
      x.strokeStyle = '#b08d2f'; x.lineWidth = 3;
      x.strokeRect(40, 40, W - 80, H - 80);
      x.strokeStyle = 'rgba(176,141,47,0.35)'; x.lineWidth = 1;
      x.strokeRect(52, 52, W - 104, H - 104);
      // header text
      x.textAlign = 'center';
      x.fillStyle = '#d9b64a';
      x.font = '700 24px Georgia, serif';
      x.fillText('P Y H E R O   A C A D E M Y', W / 2, 105);
      x.fillStyle = 'rgba(255,255,255,0.75)';
      x.font = '600 17px Arial';
      x.fillText('CERTIFICATE OF COMPLETION', W / 2, 150);
      // body
      x.fillStyle = '#0e1a3a';
      x.font = '700 50px Georgia, serif';
      x.fillText('Certificate of Achievement', W / 2, 300);
      x.fillStyle = '#5a6478'; x.font = '400 22px Arial';
      x.fillText('This certificate is proudly presented to', W / 2, 372);
      // name
      x.fillStyle = '#3b5bdb';
      x.font = 'italic 700 62px Georgia, serif';
      x.fillText(name, W / 2, 458);
      x.strokeStyle = 'rgba(59,91,219,0.45)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W / 2 - 300, 484); x.lineTo(W / 2 + 300, 484); x.stroke();
      x.fillStyle = '#5a6478'; x.font = '400 22px Arial';
      x.fillText('for successfully completing the', W / 2, 548);
      x.fillStyle = '#0e1a3a'; x.font = '700 30px Arial';
      x.fillText('Python Programming Course — Zero se Hero (45 Days)', W / 2, 598);
      x.fillStyle = '#5a6478'; x.font = '400 20px Arial';
      x.fillText('8 Phases · OOP · Data Science · Web Development · Final Projects', W / 2, 648);
      // stats
      var p = loadProgress();
      var days = Object.keys(p.days).length;
      x.fillStyle = '#1f9d61'; x.font = '700 23px Arial';
      x.fillText(days + '/45 Days Completed   ·   ' + done + ' Tasks Done   ·   ' + quizzesPassed() + ' Quizzes Passed', W / 2, 735);
      // date + signature
      var d = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      x.fillStyle = '#5a6478'; x.font = '400 18px Arial';
      x.textAlign = 'left';
      x.fillText('Date: ' + d, 90, H - 110);
      x.textAlign = 'right';
      x.fillStyle = '#0e1a3a'; x.font = 'italic 700 26px Georgia, serif';
      x.fillText('PyHero Academy', W - 90, H - 118);
      x.fillStyle = '#98a2b3'; x.font = '400 15px Arial';
      x.fillText('Authorized Signature', W - 90, H - 90);
      x.textAlign = 'center';
    }
  }

  /* ---------- PWA ---------- */
  function initPWA() {
    var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || local)) return;
    var swUrl = location.pathname.indexOf('/lessons/') !== -1 ? '../sw.js' : 'sw.js';
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(swUrl).catch(function () {});
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    initTheme();
    renderRoadmap();
    initCounters();
    initSearch();
    initBackTop();
    initLesson();
    initDashboard();
    initQuizzes();
    initCertificate();
    initPWA();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
