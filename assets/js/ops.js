window.SITE_OPS = {"url":"","site":"anjung","demo":true};
/* ops.js — 관리자(admin/)와 홈페이지를 잇는 다리. 빌드가 맨 앞에 window.SITE_OPS = { url, site, demo } 를 붙인다(site.config.json).
   1) 바로 반영: 관리자에서 저장한 공지 띠·진료시간·임시 휴진을 홈페이지 화면에 그린다.
        운영 모드(url 있음): GET {url}?a=cfg&site={site} → { ok, notice, hours } — 이 탭에 1분 기억(sessionStorage), 답이 없으면 미리 만든 화면 그대로.
        데모 모드(url 없음): 같은 브라우저의 관리자가 남긴 localStorage(anjung_admin_notice · anjung_admin_hours)를 읽는다.
      본문 문장·구조화 데이터는 바꾸지 않는다(운영 담당자가 다시 만들 때 고친다). 진료시간 표가 기본값과 달라졌으면 표 아래에 한 줄 알린다.
   2) 상담 신청: 데모 모드에서는 화면 안내('데모 화면이라 접수되지 않습니다')는 그대로 두고, 이 브라우저에 시험 신청 사본만 남긴다
      (관리자 상담 목록에 '시험'으로 보인다). 운영 모드에서는 사이트 운영 서버 규약 {a:'inq', site, data:{kind:'consult', …}} 로 보내고,
      서버가 저장했다고 답한 뒤에만 '접수했습니다'라고 쓴다.
   3) 방문 기록(사이트 운영 서버 방문 기록 규약 — '준비됨'): 데모(demo:true → body.is-demo)·이 PC 미리보기·?gm=off·로봇·다른 화면 안에서는 아무것도 보내지 않는다.
   4) 팝업(관리자 '팝업'): 작은 카드 하나 — PC 오른쪽 아래(폭 300px), 휴대폰 화면 아래. 닫기 · 오늘 하루 보지 않기(이 브라우저에 날짜만). 켜진 팝업이 없으면 아무것도 그리지 않는다.
   5) 홍보 링크: 주소에 utm_source·utm_medium·utm_campaign·utm_content 가 있으면 이 탭에 기억했다가(sessionStorage) 같은 탭의 상담 신청에 함께 싣는다.
   6) 자가진단: check.js 가 알리는 '시작'·'결과 봄(걸린 ms)'만 받는다(부위·답 없음). 30초 안에 끝난 것은 시험(q), 같은 탭이 10분 안에 다시 한 것은 다시 함(rp)으로 표시.
      데모: 이 브라우저에 {때, 표시}만 남겨 관리자 '자가진단 통계'가 센다 / 운영: 방문 번호 없이 sc_start·sc_done 으로 따로 보낸다.
      결과를 본 같은 탭에서 상담을 신청하면 신청에 '자가진단 결과를 본 뒤 신청' 표시만 붙인다(답은 붙이지 않는다). */
(function () {
  'use strict';
  var w = window, d = document;
  var OPS = w.SITE_OPS || {};
  if (!d.body) return;
  if (OPS.demo !== false) d.body.classList.add('is-demo');
  var LIVE = !!OPS.url;

  // ── 1) 바로 반영 ──────────────────────────────────────────────────────────────
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var ORDER = [1, 2, 3, 4, 5, 6, 0];
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function korHour(s) { var p = String(s || '0:0').split(':'); var h = +p[0], m = +p[1] || 0; return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시' + (m ? ' ' + m + '분' : ''); }
  function korRange(o, c) { var a = korHour(o), b = korHour(c); return a.slice(0, 2) === b.slice(0, 2) ? a + ' ~ ' + b.slice(3) : a + ' ~ ' + b; }
  function today() { var t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function dateKo(ymd) { var t = new Date(ymd + 'T00:00:00'); return isNaN(t) ? ymd : (t.getMonth() + 1) + '월 ' + t.getDate() + '일(' + DOW[t.getDay()] + ')'; }
  function el(tag, cls, text) { var x = d.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
  function lsGet(k) { try { var v = w.localStorage.getItem('anjung_admin_' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }

  function css() {
    if (d.getElementById('ops-style')) return;
    var s = el('style'); s.id = 'ops-style';
    s.textContent = '.ops-band{background:#0870C0;color:#fff;font-size:15px}.ops-band .wrap{display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap;min-height:44px;padding-top:8px;padding-bottom:8px}' +
      '.ops-band b{font-weight:800}.ops-band span{opacity:.92}.ops-band a{color:#fff;font-weight:700;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:32px}' +
      '.hours .ops-sp dt,.hours .ops-sp dd{color:#0870C0}.ops-hours-note{margin:6px 0 0;font-size:14px;color:#0870C0;font-weight:600}';
    d.head.appendChild(s);
  }
  function drawNotice(n) {
    if (!n || !n.on || !n.text) return;
    var t = today();
    if ((n.start && t < n.start) || (n.end && t > n.end)) return;
    css();
    var band = el('div', 'ops-band'); band.setAttribute('role', 'region'); band.setAttribute('aria-label', '병원 공지');
    var wr = el('div', 'wrap');
    wr.appendChild(el('b', '', n.text));
    if (n.more) wr.appendChild(el('span', '', n.more));
    if (n.link) {
      var a = el('a', '', n.linkText || '자세히');
      var rel = (d.querySelector('link[rel=stylesheet][href*="assets/css/site.css"]') || {}).getAttribute ? d.querySelector('link[rel=stylesheet][href*="assets/css/site.css"]').getAttribute('href').replace('assets/css/site.css', '') : '';
      a.href = /^https?:\/\//.test(n.link) || n.link.charAt(0) === '#' ? n.link : rel + n.link;
      if (/^https?:\/\//.test(n.link)) { a.target = '_blank'; a.rel = 'noopener'; }
      wr.appendChild(a);
    }
    band.appendChild(wr);
    var head = d.querySelector('.site-head');
    if (head) head.parentNode.insertBefore(band, head); else d.body.insertBefore(band, d.body.firstChild);
  }
  function drawHours(h) {
    if (!h || !h.days || h.days.length !== 7) return;
    css();
    var sp = (h.special || []).filter(function (x) { return x && x.date && x.date >= today(); });
    Array.prototype.forEach.call(d.querySelectorAll('dl.hours'), function (dl) {
      var html = '';
      ORDER.forEach(function (n) {
        var x = h.days[n]; if (!x || !x.on) return;
        var notes = [];
        if (x.f2) notes.push('2층 ' + korRange(x.f2.o, x.f2.c));
        if (x.ortho) notes.push('교정과 ' + korRange(x.ortho.o, x.ortho.c));
        if (x.noLunch) notes.push('점심시간 없음');
        var main = korRange(x.o, x.c);
        if (x.c > '18:00') { var cut = main.lastIndexOf(' ~ '); main = main.slice(0, cut + 3) + '<span class="late">' + main.slice(cut + 3) + '</span>'; }
        html += '<div><dt>' + DOW[n] + '</dt><dd class="fl">' + esc(x.floor || '전체') + '</dd><dd>' + main + notes.map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('') + '</dd></div>';
      });
      html += '<div><dt>점심</dt><dd class="fl">평일</dd><dd>' + esc(korRange(h.lunch.o, h.lunch.c)) + '</dd></div>';
      html += '<div class="off"><dt>휴진</dt><dd class="fl"></dd><dd>' + esc(h.closed || '') + '</dd></div>';
      sp.forEach(function (x) { html += '<div class="ops-sp"><dt>임시</dt><dd class="fl"></dd><dd>' + esc(dateKo(x.date)) + ' ' + (x.type === 'closed' ? '휴진' : esc(korRange(x.o, x.c)) + ' 진료') + (x.label ? '<small>' + esc(x.label) + '</small>' : '') + '</dd></div>'; });
      dl.innerHTML = html;
      if (!dl.nextElementSibling || !dl.nextElementSibling.classList.contains('ops-hours-note')) {
        var note = el('p', 'ops-hours-note', '진료시간이 바뀌었습니다. 이 표가 가장 새것입니다.');
        dl.parentNode.insertBefore(note, dl.nextSibling);
      }
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // 팝업 — 작은 카드 하나(여러 개면 카드 안에서 넘김). 첫 화면 본문을 가리는 큰 창은 쓰지 않는다
  var POP_SKIP = 'anjung_pop_skip';
  function relRoot() { var l = d.querySelector('link[rel=stylesheet][href*="assets/css/site.css"]'); return l ? l.getAttribute('href').replace('assets/css/site.css', '') : ''; }
  function drawPopup(p) {
    var items = (p && p.items || []).filter(function (x) {
      var t = today();
      return x && x.on && x.title && !(x.start && t < x.start) && !(x.end && t > x.end) && (x.where === 'all' || relRoot() === '');   // 첫 화면 = 상대 주소 앞붙이가 없는 쪽
    });
    if (!items.length) return;
    try { if (w.localStorage.getItem(POP_SKIP) === today()) return; } catch (e) { /* 기억 못 하면 띄운다 */ }
    var rel = relRoot(), i = 0;
    var st = el('style'); st.textContent =
      '.ops-pop{position:fixed;right:24px;bottom:64px;z-index:34;width:300px;max-width:calc(100% - 24px);background:#fff;border:1px solid #C9CED5;border-radius:3px;color:#111418;font-size:15px;line-height:1.5}' +
      '.ops-pop img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:3px 3px 0 0}' +
      '.ops-pop__b{display:grid;gap:2px;padding:12px 14px}.ops-pop__b b{font-weight:800}.ops-pop__b span{color:#5B6470;font-size:14px}.ops-pop__b a{color:#0870C0;font-weight:700;text-underline-offset:3px;justify-self:start;min-height:32px;display:inline-flex;align-items:center}' +
      '.ops-pop__f{display:flex;border-top:1px solid #E3E6EA}.ops-pop__f button{flex:1;min-height:40px;background:#fff;border:0;font:inherit;font-size:14px;color:#5B6470;cursor:pointer}.ops-pop__f button+button{border-left:1px solid #E3E6EA;color:#111418;font-weight:700}' +
      '.ops-pop__n{display:flex;align-items:center;gap:4px;font-size:13px;color:#5B6470;padding:0 14px 10px}.ops-pop__n button{min-width:32px;min-height:32px;background:#fff;border:1px solid #E3E6EA;border-radius:3px;cursor:pointer}' +
      '@media (max-width:767px){.ops-pop{left:12px;right:12px;width:auto;max-width:none;bottom:calc(74px + env(safe-area-inset-bottom))}.ops-pop__m{display:grid;grid-template-columns:72px 1fr}.ops-pop img{width:72px;height:100%;min-height:72px;aspect-ratio:auto;border-radius:3px 0 0 0}.ops-pop__b{padding:10px 12px}}';
    d.head.appendChild(st);
    var box = el('aside', 'ops-pop'); box.setAttribute('aria-label', '병원 안내');
    function paint() {
      var x = items[i], href = x.link ? (/^https?:\/\//.test(x.link) ? x.link : rel + x.link) : '';
      box.innerHTML = '<div class="ops-pop__m">' + (x.kind === 'image' && x.img ? '<img src="' + esc(/^https:\/\//.test(x.img) ? x.img : rel + x.img) + '" alt="' + esc(x.alt || '') + '" loading="lazy">' : '') +
        '<div class="ops-pop__b"><b>' + esc(x.title) + '</b>' + (x.text ? '<span>' + esc(x.text) + '</span>' : '') + (href ? '<a href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(x.linkText || '자세히 보기') + '</a>' : '') + '</div></div>' +
        (items.length > 1 ? '<div class="ops-pop__n"><button type="button" data-pop="prev" aria-label="앞 안내">‹</button><span>' + (i + 1) + ' / ' + items.length + '</span><button type="button" data-pop="next" aria-label="다음 안내">›</button></div>' : '') +
        '<div class="ops-pop__f"><button type="button" data-pop="today">오늘 하루 보지 않기</button><button type="button" data-pop="close">닫기</button></div>';
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pop]'); if (!b) return;
      var k = b.getAttribute('data-pop');
      if (k === 'prev' || k === 'next') { i = (i + (k === 'next' ? 1 : items.length - 1)) % items.length; paint(); return; }
      if (k === 'today') { try { w.localStorage.setItem(POP_SKIP, today()); } catch (er) { /* 이번만 닫힘 */ } }
      box.remove();
    });
    paint();
    d.body.appendChild(box);
  }
  var drawn = false;
  function draw(cfg) { if (drawn || !cfg) return; drawn = true; drawNotice(cfg.notice); drawHours(cfg.hours); drawPopup(cfg.popup); }
  if (!LIVE) {
    draw({ notice: lsGet('notice'), hours: lsGet('hours'), popup: lsGet('popup') });
  } else if (w.fetch) {
    var CK = 'anjung_live_cfg';
    var c = null; try { c = JSON.parse(w.sessionStorage.getItem(CK) || 'null'); } catch (e) { c = null; }
    if (c && c.cfg) draw(c.cfg);
    if (!c || Date.now() - c.t > 60000) {
      w.fetch(OPS.url + '?a=cfg&site=' + encodeURIComponent(OPS.site), { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) return;
        var cfg = { notice: j.notice || null, hours: j.hours || null, popup: j.popup || null };
        try { w.sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), cfg: cfg })); } catch (e) { /* 기억 못 해도 그린다 */ }
        draw(cfg);
      }).catch(function () { /* 미리 만든 화면 그대로 */ });
    }
  }

  // ── 5) 홍보 링크 꼬리표 — 이 탭에만 기억(같은 탭에서 신청하면 싣는다)
  var UTM_K = 'anjung_ops_utm', CK_K = 'anjung_ops_ck';
  function ssGet(k) { try { return w.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { w.sessionStorage.setItem(k, v); } catch (e) { /* 기억 못 함 */ } }
  (function () {
    var q = {}, any = false;
    ['source', 'medium', 'campaign', 'content'].forEach(function (k) { var m = new RegExp('[?&]utm_' + k + '=([^&#]*)').exec(location.search); if (m) { var v = decodeURIComponent(m[1].replace(/\+/g, ' ')).toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 60); if (v) { q['utm_' + k] = v; any = true; } } });
    if (any) ssSet(UTM_K, JSON.stringify(q));
  })();
  function utmNow() { try { return JSON.parse(ssGet(UTM_K) || 'null'); } catch (e) { return null; } }

  // ── 2) 상담 신청 ─────────────────────────────────────────────────────────────
  function valid(f) { return f.name && f.name.value.trim() && f.tel && /^[0-9-]{9,13}$/.test(f.tel.value.trim()) && f.agree && f.agree.checked; }
  function leadOf(f) {
    return { name: f.name.value.trim().slice(0, 40), phone: f.tel.value.replace(/\D/g, ''), time: f.time ? f.time.value : '', page: location.pathname.replace(/^.*?anjung-appletree-demo/, '').slice(0, 80) || '/', form: f.classList.contains('cform') ? 'consult' : 'cta' };
  }
  d.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !(f.matches('.cta form') || f.matches('form.cform')) || !valid(f)) return;
    var lead = leadOf(f);
    if (!LIVE) {
      // 데모: 화면 안내는 site.js 가 그대로 쓴다. 같은 브라우저의 관리자 데모가 볼 수 있게 사본만 남긴다.
      try {
        var list = JSON.parse(w.localStorage.getItem('anjung_admin_demo_leads') || '[]');
        var rec = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), name: lead.name, phone: lead.phone, time: lead.time, page: lead.page, form: lead.form, status: '신규', memo: '', test: true };
        if (utmNow()) rec.utm = utmNow();
        if (ssGet(CK_K)) rec.ck = true;
        list.push(rec);
        w.localStorage.setItem('anjung_admin_demo_leads', JSON.stringify(list.slice(-200)));
      } catch (err) { /* 저장소를 못 쓰면 사본 없음 */ }
      return;
    }
    // 운영: 서버가 저장했다고 답한 뒤에만 접수 안내(site.js 의 데모 안내보다 먼저 받는다)
    e.preventDefault(); e.stopImmediatePropagation();
    var msg = f.querySelector('.msg'), btn = f.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    w.fetch(OPS.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', body: JSON.stringify({ a: 'inq', site: OPS.site, data: { kind: 'consult', name: lead.name, phone: lead.phone, time: lead.time, page: lead.page, src: lead.form, test: OPS.demo !== false ? 1 : 0, utm: utmNow() || undefined, selfcheck: ssGet(CK_K) ? '결과를 본 뒤 신청' : undefined } }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j || j.ok !== true) throw new Error('fail');
        if (msg) msg.textContent = '상담 신청을 받았습니다. 전화로 연락드리겠습니다.';
        f.reset(); track('form_submit');
      }).catch(function () { if (msg) msg.textContent = '접수하지 못했습니다. 전화 031-683-7575 로 연락해 주세요.'; if (btn) btn.disabled = false; });
  }, true);

  // ── 3) 방문 기록(준비됨) ─────────────────────────────────────────────────────────
  var on = (function () {
    if (!LIVE || d.body.classList.contains('is-demo')) return false;
    try { if (w.top !== w.self) return false; } catch (e) { return false; }
    var l = w.location;
    if ((l.protocol === 'file:' || /^(localhost|127(\.\d+){3}|\[::1\])$/.test(l.hostname)) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(OPS.url)) return false;
    try { if (/[?&]gm=off(&|$)/.test(l.search)) w.localStorage.setItem('anjung_gm_off', '1'); if (/[?&]gm=on(&|$)/.test(l.search)) w.localStorage.removeItem('anjung_gm_off'); if (w.localStorage.getItem('anjung_gm_off') === '1') return false; } catch (e) { /* 기록은 한다 */ }
    return !/bot|crawl|spider|slurp|headless|lighthouse|preview|monitor/i.test(w.navigator.userAgent || '');
  })();
  var sid = '';
  try { sid = w.sessionStorage.getItem('anjung_ops_sid') || ''; if (!sid) { sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); w.sessionStorage.setItem('anjung_ops_sid', sid); } } catch (e) { sid = 'x'; }
  var queue = [], timer = 0;
  function flush(leaving) {
    clearTimeout(timer); timer = 0;
    if (!queue.length) return;
    var body = JSON.stringify({ a: 'ev', site: OPS.site, events: queue }); queue = [];
    try { if (leaving && w.navigator.sendBeacon && w.navigator.sendBeacon(OPS.url, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return; w.fetch(OPS.url, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', keepalive: !!leaving }).catch(function () { /* 통계만 빠짐 */ }); } catch (e) { /* 통계만 빠짐 */ }
  }
  function track(e, x) {
    if (!on) return;
    queue.push({ t: new Date().toISOString(), e: e, s: sid, p: location.pathname.slice(0, 80), x: x || undefined });
    if (!timer) timer = setTimeout(function () { flush(false); }, 4000);
  }
  if (on) {
    var dev = w.matchMedia && w.matchMedia('(max-width: 767px)').matches ? 'm' : 'p';
    try { if (!w.sessionStorage.getItem('anjung_ops_start')) { w.sessionStorage.setItem('anjung_ops_start', '1'); track('start', { d: dev }); } } catch (e) { /* 무시 */ }
    track('pv', { d: dev });
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a, button'); if (!a) return;
      var h = a.getAttribute('href') || '';
      if (/^tel:/.test(h)) track('call');
      else if (/kakao\.com/.test(h)) track('kakao');
      else if (/map\.naver|map\.kakao/.test(h)) track('map');
      else if (a.classList.contains('cta__handle')) track('consult_open');
    });
    d.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('.cta form, form.cform')) { try { if (!w.sessionStorage.getItem('anjung_ops_fs')) { w.sessionStorage.setItem('anjung_ops_fs', '1'); track('form_start'); } } catch (er) { /* 무시 */ } } });
    // 쪽 깊이(10구간 머문 시간·가장 깊이 내려간 곳 %) — 떠날 때 한 건
    var acc = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], maxD = 0, last = Date.now();
    setInterval(function () {
      var now = Date.now(), dt = now - last; last = now;
      if (d.visibilityState === 'hidden' || dt > 5000) return;
      var H = d.documentElement.scrollHeight, top = w.pageYOffset, bot = Math.min(H, top + w.innerHeight);
      maxD = Math.max(maxD, Math.round(bot / H * 100));
      for (var i = 0; i < 10; i++) { var s0 = H * i / 10, s1 = H * (i + 1) / 10; var ov = Math.max(0, Math.min(bot, s1) - Math.max(top, s0)); acc[i] += Math.round(dt * ov / (s1 - s0)); }
    }, 1000);
    var out = function () { if (acc.some(function (v) { return v > 1000; })) { track('depth', { w: acc, m: maxD }); acc = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; } flush(true); };
    w.addEventListener('pagehide', out);
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') out(); });
  }

  // ── 6) 자가진단(부위·답 없이 시작·결과 봄만) ──────────────────────────────────────────
  d.addEventListener('anjung:ck', function (e) {
    var x = e.detail || {}, now = Date.now(), mark = {};
    if (x.step === 'done') {
      var last = Number(ssGet('anjung_ops_ck_t')) || 0;
      if ((Number(x.ms) || 0) < 30000) mark.q = 1;
      else if (last && now - last < 600000) mark.rp = 1;
      if (!mark.q) { ssSet('anjung_ops_ck_t', String(now)); ssSet(CK_K, '1'); }
    } else if (x.step !== 'start') return;
    if (!LIVE) {
      try {
        var list = JSON.parse(w.localStorage.getItem('anjung_admin_demo_ck') || '[]');
        list.push(Object.assign({ t: new Date(now).toISOString(), e: x.step === 'start' ? 's' : 'd' }, mark));
        w.localStorage.setItem('anjung_admin_demo_ck', JSON.stringify(list.slice(-300)));
      } catch (er) { /* 저장소를 못 쓰면 세지 않음 */ }
      return;
    }
    if (!on) return;
    // 방문 번호 없이 따로 보낸다(방문 기록과 잇지 않는다)
    try { w.fetch(OPS.url, { method: 'POST', body: JSON.stringify({ a: 'ev', site: OPS.site, events: [{ t: new Date(now).toISOString(), e: x.step === 'start' ? 'sc_start' : 'sc_done', s: '', p: '/check/', x: x.step === 'done' ? mark : undefined }] }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', keepalive: true }).catch(function () { /* 통계만 빠짐 */ }); } catch (er) { /* 통계만 빠짐 */ }
  });
})();
