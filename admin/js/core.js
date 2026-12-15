/* 안중사과나무치과 관리자 — 바탕: 도구 · 권한 · 저장(데모=이 브라우저 / 운영=사이트 운영 서버) · 상담 신청 · 자가진단 기록 · 변경 기록 · 화면 전환
   설정 js/config.js → window.AA_OPS = { url, site, demo }  (빌드가 site.config.json 에서 만든다)
   - url 빈 값 = 데모 모드: '데모로 둘러보기'(비밀번호 없음). 고친 값·시험 신청·통화 기록은 이 브라우저 localStorage 에만.
   - url 있음 = 운영 모드: 공용 사이트 운영 서버 규약
       POST text/plain JSON {a:'login', site, id, pw} → {ok, token, role}(12시간, 이 창에만)
       {a:'admin', site, token, op, …}
         inqList(통화 기록 notes 포함) · inqStatus · inqMemo · inqPhone · inqAudit · inqDelete · inqNote · inqNoteDel
         · cfgGet · cfgSet · cfgRequest · evStats(자가진단 sc 포함) · auditList(변경 기록) · siteInfo(알림 받는 곳, 가려서)
       저장 열쇠(cfgSet key): hours · notice · popup(바로 반영) / doctors · hospital(반영 대기) / checks · promo · notify(관리자끼리)
         pages · aeo 는 이 사이트만 쓰는 열쇠라 서버 목록에 없으면 서버가 'key' 로 거절하고, 화면이 그렇다고 알린다.
       편집자(role 'editor')는 서버도 콘텐츠 초안 저장만 받는다. 서버에 없는 기능은 화면이 '운영 서버에 아직 없음'으로 알린다.
   지금 값의 바탕(홈페이지에 나가 있는 글자)은 js/seed.js(window.AA_SEED — 빌드가 data/*.json·빌드된 쪽에서 뽑음). 예시·가짜 자료는 없다. */
(function () {
  'use strict';
  var w = window, d = document;
  var C = w.AA_OPS || {};
  var AA = w.AA = { views: {}, actions: {}, seed: w.AA_SEED || {}, mode: C.url ? 'ops' : 'demo', site: C.site || 'anjung', demoSite: C.demo !== false };

  AA.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  AA.clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  AA.same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  AA.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  AA.fmt = {
    dt: function (iso) { var t = new Date(iso); if (isNaN(t)) return ''; return t.getFullYear() + '.' + pad(t.getMonth() + 1) + '.' + pad(t.getDate()) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()); },
    date: function (ymd) { var t = new Date(ymd + 'T00:00:00'); if (isNaN(t)) return ymd; return (t.getMonth() + 1) + '월 ' + t.getDate() + '일(' + '일월화수목금토'[t.getDay()] + ')'; },
    ymd: function (ymd) { return String(ymd || '').replace(/-/g, '.'); },
  };
  /** '14:00' → '오후 2시', '09:30' → '오전 9시 30분' */
  AA.korHour = function (s) { var p = String(s || '0:0').split(':'); var h = +p[0], m = +p[1] || 0; return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시' + (m ? ' ' + m + '분' : ''); };
  /** 시간 범위 — 오전·오후가 같으면 뒤쪽은 빼고 쓴다(원본 '오후 2시 ~ 8시' 꼴) */
  AA.korRange = function (o, c) { var a = AA.korHour(o), b = AA.korHour(c); return a.slice(0, 2) === b.slice(0, 2) ? a + ' ~ ' + b.slice(3) : a + ' ~ ' + b; };
  AA.today = function () { var t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); };
  AA.toast = function (msg) { var t = d.getElementById('ad-toast'); t.textContent = msg; t.classList.add('is-on'); clearTimeout(AA.toast.t); AA.toast.t = setTimeout(function () { t.classList.remove('is-on'); }, 2600); };
  /** 낱말 + '으로/로' — 받침이 있으면(ㄹ 받침 빼고) '으로' */
  AA.ro = function (w) { var c = String(w || '').charCodeAt(String(w || '').length - 1) - 0xAC00; var j = c >= 0 && c <= 11171 ? c % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
  /** 전화번호 가리기 010-1234-5678 → 010-****-5678 */
  AA.maskPhone = function (p) { return String(p || '').replace(/^(\d{2,3})-?(\d{3,4})-?(\d{4})$/, '$1-****-$3'); };

  // ── 이 브라우저 저장소(데모 모드의 저장 · 홈페이지 연결 스크립트 assets/js/ops.js 가 같은 키를 읽는다) ─────────
  var P = 'anjung_admin_';
  var LS = AA.ls = {
    get: function (k, def) { try { var v = w.localStorage.getItem(P + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { w.localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { w.localStorage.removeItem(P + k); } catch (e) { /* 무시 */ } },
  };
  var SS = { get: function (k) { try { return w.sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: function (k, v) { try { w.sessionStorage.setItem(k, v); } catch (e) { /* 탭 저장소 없음 */ } }, del: function (k) { try { w.sessionStorage.removeItem(k); } catch (e) { /* 무시 */ } } };

  // ── 권한: 관리자 / 편집자 — 메뉴·화면·단추가 이 표 하나만 본다 ─────────────────────────
  //   편집자 = 콘텐츠 묶음(의료진·진료 쪽 문구·팝업·공지 띠)의 초안까지. 공개 반영(반영 요청·팝업 켜기)·지우기·고객·설정·분석은 못 한다.
  var GRANTS = {
    admin: ['content.edit', 'content.publish', 'content.delete', 'customers', 'settings', 'analytics'],
    editor: ['content.edit'],
  };
  AA.ROLE_NAME = { admin: '관리자', editor: '편집자' };
  AA.role = 'admin';
  AA.can = function (p) { return (GRANTS[AA.role] || []).indexOf(p) > -1; };
  AA.who = function () { return AA.mode === 'demo' ? '데모 ' + AA.ROLE_NAME[AA.role] : (SS.get('anjung_admin_who') || AA.ROLE_NAME[AA.role]); };
  function readRole() { var r = SS.get('anjung_admin_role'); AA.role = r === 'editor' ? 'editor' : 'admin'; }
  AA.setRole = function (r) { SS.set('anjung_admin_role', r === 'editor' ? 'editor' : 'admin'); readRole(); };

  // 메뉴 — [주소, 이름, 필요한 권한, 배지]. 배지: leads = 새 신청 수, pend = 반영 대기
  AA.NAV = [
    { title: null, items: [['dashboard', '대시보드', 'analytics']] },
    { title: '고객', items: [['leads', '상담 신청', 'customers', 'leads'], ['notify', '알림 설정', 'settings']] },
    { title: '콘텐츠', items: [['doctors', '의료진', 'content.edit', 'pend'], ['pages', '진료 쪽 문구', 'content.edit', 'pend'], ['popup', '팝업·공지 띠', 'content.edit']] },
    { title: '분석', items: [['selfcheck', '자가진단 통계', 'analytics'], ['visits', '방문 분석', 'analytics'], ['aeo', '검색·AI 성과', 'analytics'], ['promo', '홍보 링크', 'settings']] },
    { title: '홈페이지 설정', items: [['hours', '진료시간·휴진', 'settings'], ['hospital', '병원 정보', 'settings', 'pend'], ['accounts', '계정·권한', 'settings'], ['log', '변경 기록', 'settings']] },
  ];
  // 메뉴에 없는 화면: [이름, 권한, 메뉴에서 불을 켤 항목]
  var EXTRA = { notice: ['공지 띠', 'content.edit', 'popup'] };
  var ROUTES = {};
  AA.NAV.forEach(function (g) { g.items.forEach(function (it) { ROUTES[it[0]] = [it[1], it[2], it[0]]; }); });
  Object.keys(EXTRA).forEach(function (k) { ROUTES[k] = EXTRA[k]; });
  AA.navFor = function () { return AA.NAV.map(function (g) { return { title: g.title, items: g.items.filter(function (it) { return AA.can(it[2]); }) }; }).filter(function (g) { return g.items.length; }); };
  AA.home = function () { var g = AA.navFor()[0]; return g ? g.items[0][0] : 'dashboard'; };

  // ── 운영 서버 ─────────────────────────────────────────────────────────────────
  var TOK = 'anjung_admin_token';
  function post(body, ms) {
    if (!C.url) return Promise.reject(new Error('no-server'));
    body.site = AA.site;
    var ctl = typeof w.AbortController === 'function' ? new w.AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, ms || 20000) : 0;
    return w.fetch(C.url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r.json(); }, function (e) { clearTimeout(t); throw e; });
  }
  function token() { var v = SS.get(TOK); return Number(v.split('.')[0]) > Date.now() ? v : ''; }
  AA.remote = {
    login: function (id, pw) {
      return post({ a: 'login', id: id, pw: pw }).then(function (r) {
        if (r && r.ok && r.token) { SS.set(TOK, r.token); SS.set('anjung_admin_who', id); AA.setRole(r.role === 'editor' ? 'editor' : 'admin'); }
        return r || { ok: false };
      });
    },
    admin: function (op, x) {
      var t = token(); if (!t) return Promise.reject(new Error('login'));
      return post(Object.assign({ a: 'admin', token: t, op: op }, x || {}), 30000).then(function (r) {
        if (r && r.err === 'login') { AA.session.out(); throw new Error('login'); }
        if (!r || !r.ok) throw new Error((r && r.err) || 'fail');
        return r;
      });
    },
  };
  /** 서버가 모르는 기능(op·저장 칸)이면 true — 화면이 '운영 서버에 아직 없음'으로 알린다 */
  AA.unsupported = function (e) { return !!(e && (e.message === 'unknown' || e.message === 'key')); };

  // ── 들어오기 ──────────────────────────────────────────────────────────────────
  AA.session = {
    on: function () { if (AA.mode === 'demo') return SS.get('anjung_admin_demo') === '1'; return !!token(); },
    demoIn: function () { SS.set('anjung_admin_demo', '1'); },
    out: function () { ['anjung_admin_demo', TOK, 'anjung_admin_role', 'anjung_admin_who'].forEach(SS.del); readRole(); },
  };

  // ── 변경 기록 — 데모: 이 브라우저 / 운영: 서버가 모든 저장을 기록한다(auditList 로 읽음) ───────────────
  AA.log = function (area, what) {
    if (AA.mode !== 'demo') return;
    var list = LS.get('log', []) || [];
    list.push({ at: new Date().toISOString(), by: AA.who(), area: area, what: what });
    LS.set('log', list.slice(-500));
  };
  AA.logs = function () { return (LS.get('log', []) || []).slice().reverse(); };

  // ── 고친 값(메뉴마다 한 묶음) ────────────────────────────────────────────────────────
  //   live  = 저장하면 홈페이지가 바로 읽는다(진료시간·휴진 / 공지 띠 / 팝업)
  //   build = 반영 대기 → 반영 요청 → 운영 담당자가 확인한 뒤 홈페이지를 다시 만든다(의료진 / 진료 쪽 문구 / 병원 정보)
  //   note  = 관리자 화면끼리만(AI 검색 질문 목록 / 글자 맞추기 점검표 / 홍보 링크 / 알림 설정)
  var NAMES = ['hours', 'notice', 'popup', 'doctors', 'pages', 'hospital', 'aeo', 'checks', 'promo', 'notify'];
  var KIND = { hours: 'live', notice: 'live', popup: 'live', doctors: 'build', pages: 'build', hospital: 'build', aeo: 'note', checks: 'note', promo: 'note', notify: 'note' };
  AA.LABEL = { hours: '진료시간·휴진', notice: '공지 띠', popup: '팝업', doctors: '의료진', pages: '진료 쪽 문구', hospital: '병원 정보', aeo: 'AI 검색 노출', checks: '글자 맞추기 점검표', promo: '홍보 링크', notify: '알림 설정' };
  AA.KIND = KIND;
  var S = AA.store = { docs: {}, request: null, loaded: false };
  S.load = function () {
    if (AA.mode === 'demo') {
      NAMES.forEach(function (n) { S.docs[n] = LS.get('doc_' + n, null) || { v: null, rev: '', pub: '' }; });
      S.request = LS.get('request', null);
      S.loaded = true;
      return Promise.resolve();
    }
    return AA.remote.admin('cfgGet').then(function (r) {
      S.docs = {};
      NAMES.forEach(function (n) { var x = (r.docs || {})[n] || {}; S.docs[n] = { v: x.v == null ? null : x.v, rev: x.rev || '', pub: x.pub || '', by: x.by || '' }; });
      S.request = r.request || null;
      S.loaded = true;
    });
  };
  S.get = function (n) { var x = S.docs[n]; return x && x.v != null ? AA.clone(x.v) : null; };
  /** 저장 — 데모: 이 브라우저 / 운영: 서버(알고 있던 판을 함께 보내 다른 창에서 먼저 고쳤으면 거절된다). what = 변경 기록에 남길 말 */
  S.set = function (n, v, what) {
    var x = S.docs[n] || (S.docs[n] = { v: null, rev: '', pub: '' });
    var at = new Date().toISOString();
    if (AA.mode === 'demo') {
      x.v = v == null ? null : AA.clone(v); x.rev = at; x.at = at; x.by = AA.who();
      LS.set('doc_' + n, x);
      if (KIND[n] === 'live') { if (v == null) LS.del(n); else LS.set(n, v); }   // 홈페이지 연결 스크립트가 읽는 값
      AA.log(AA.LABEL[n], what || (v == null ? '처음 값으로 되돌림' : '저장'));
      paintPub();
      return Promise.resolve(true);
    }
    return AA.remote.admin('cfgSet', { key: n, value: v, base: x.rev || '' }).then(function (r) {
      x.v = v == null ? null : AA.clone(v); x.rev = r.rev || at; x.by = AA.who(); paintPub(); return true;
    }, function (e) {
      if (e && e.message === 'conflict') { AA.toast('다른 창에서 먼저 고친 내용이 있어 새로 불러왔습니다'); return S.load().then(function () { AA.render(); return false; }); }
      if (AA.unsupported(e)) { AA.toast('운영 서버에 아직 ‘' + AA.LABEL[n] + '’ 저장 칸이 없습니다. 운영 담당자에게 알려 주세요'); return false; }
      AA.toast('저장하지 못했습니다. 인터넷 연결을 확인해 주세요'); return false;
    });
  };
  /** 반영을 기다리는 메뉴 */
  S.pending = function () { return NAMES.filter(function (n) { var x = S.docs[n]; return KIND[n] === 'build' && x && x.rev && x.rev !== x.pub; }); };
  S.requested = function (n) { var q = S.request, x = S.docs[n]; return !!(q && x && (q.keys || []).indexOf(n) > -1 && String(q.at) >= String(x.rev)); };
  S.sendRequest = function (memo) {
    var keys = S.pending();
    if (!keys.length) return Promise.reject(new Error('none'));
    if (!AA.can('content.publish')) return Promise.reject(new Error('role'));
    if (AA.mode === 'demo') { S.request = { at: new Date().toISOString(), memo: memo, keys: keys, by: AA.who() }; LS.set('request', S.request); AA.log('반영 요청', keys.map(function (k) { return AA.LABEL[k]; }).join(' · ')); paintPub(); return Promise.resolve(S.request); }
    return AA.remote.admin('cfgRequest', { memo: memo }).then(function (r) { S.request = r.request || null; paintPub(); return S.request; });
  };

  // ── 상담 신청 ────────────────────────────────────────────────────────────────
  //   데모: 공개 쪽 연결 스크립트가 이 브라우저에 남긴 시험 신청(anjung_admin_demo_leads) / 운영: 서버 inq*
  var ST = { '신규': '새 신청', '연락함': '연락함', '완료': '완료' };
  AA.ST = ST;
  // 통화 기록 결과(운영 서버 inqNote 의 kind 와 같은 이름) — 고르면 신청 상태를 함께 제안한다(통화함·부재중·다시 연락 → 연락함, 예약 완료 → 완료)
  AA.NOTE_KINDS = [['call', '통화함', '연락함'], ['missed', '부재중', '연락함'], ['recall', '다시 연락', '연락함'], ['booked', '예약 완료', '완료'], ['memo', '메모', '']];
  AA.noteLabel = function (k) { var x = AA.NOTE_KINDS.filter(function (n) { return n[0] === k; })[0]; return x ? x[1] : k; };
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function fmtPhone(v) { v = digits(v); if (v.length === 11) return v.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1-$2-$3'); if (v.length === 10) return v.replace(/^(\d{2,3})(\d{3,4})(\d{4})$/, '$1-$2-$3'); return v; }
  function utmOf(u) {
    if (!u || typeof u !== 'object') return null;
    var g = function (k) { return String(u[k] || u['utm_' + k] || '').slice(0, 80); };
    var o = { source: g('source'), medium: g('medium'), campaign: g('campaign'), content: g('content') };
    return o.source || o.medium || o.campaign ? o : null;
  }
  function normNote(n) { return { id: String(n.id == null ? AA.uid() : n.id), at: n.at || new Date().toISOString(), kind: String(n.kind || 'memo'), text: String(n.text || '').slice(0, 500), next: /^\d{4}-\d{2}-\d{2}$/.test(n.next || '') ? n.next : '', by: String(n.by || '') }; }
  function norm(r) {
    return { id: String(r.id || ''), at: r.at || new Date().toISOString(), name: String(r.name || '(이름 없음)').slice(0, 40), phone: fmtPhone(r.phone || r.tel), time: String(r.time || ''),
      page: String(r.page || ''), form: String(r.form || r.src || ''), status: ST[r.status] ? r.status : '신규', memo: String(r.memo || ''), test: !!r.test,
      utm: utmOf(r.utm), ck: !!(r.ck || r.selfcheck), notes: (Array.isArray(r.notes) ? r.notes : []).map(normNote).sort(function (a, b) { return b.at < a.at ? -1 : 1; }) };
  }
  var L = AA.leads = { cache: [], state: 'idle', notesOk: true };
  L.load = function () {
    if (AA.mode === 'demo') { L.cache = (LS.get('demo_leads', []) || []).map(norm).sort(function (a, b) { return b.at < a.at ? -1 : 1; }); L.state = 'ok'; return Promise.resolve(); }
    L.state = 'loading';
    return AA.remote.admin('inqList').then(function (r) {
      L.cache = (r.inquiries || []).filter(function (x) { return x.status !== '스팸'; }).map(norm).sort(function (a, b) { return b.at < a.at ? -1 : 1; }); L.state = 'ok';
    }, function () { L.state = 'error'; });
  };
  function saveDemo() { LS.set('demo_leads', L.cache.slice().reverse()); }
  L.get = function (id) { return L.cache.filter(function (x) { return x.id === id; })[0]; };
  L.setStatus = function (id, st) {
    var x = L.get(id); if (!x || !ST[st]) return Promise.resolve(false);
    var prev = x.status; x.status = st;
    if (AA.mode === 'demo') { saveDemo(); AA.log('상담 신청', x.name + ' — 상태 ‘' + ST[st] + '’'); return Promise.resolve(true); }
    return AA.remote.admin('inqStatus', { id: id, status: st }).then(function () { return true; }, function () { x.status = prev; AA.toast('서버에 저장하지 못했습니다'); return false; });
  };
  L.setMemo = function (id, memo) {
    var x = L.get(id); if (!x) return Promise.resolve(false);
    if (AA.mode === 'demo') { x.memo = memo; saveDemo(); AA.log('상담 신청', x.name + ' — 메모'); return Promise.resolve(true); }
    return AA.remote.admin('inqMemo', { id: id, memo: memo }).then(function () { x.memo = memo; return true; }, function () { AA.toast('서버에 저장하지 못했습니다'); return false; });
  };
  /** 통화 기록 한 줄 더하기(상태도 바꾸면 st) */
  L.addNote = function (id, note, st) {
    var x = L.get(id); if (!x) return Promise.resolve(false);
    var n = normNote(Object.assign({ by: AA.who() }, note));
    if (AA.mode === 'demo') {
      x.notes.unshift(n); if (st && ST[st]) x.status = st; saveDemo();
      AA.log('상담 신청', x.name + ' — 통화 기록 ‘' + AA.noteLabel(n.kind) + '’' + (st ? ', 상태 ‘' + ST[st] + '’' : ''));
      return Promise.resolve(true);
    }
    return AA.remote.admin('inqNote', { id: id, kind: n.kind, text: n.text, next: n.next }).then(function (r) {
      x.notes.unshift(normNote(r.note || n)); L.notesOk = true;
      if (st && ST[st] && st !== x.status) return L.setStatus(id, st).then(function () { return true; });
      return true;
    }, function (e) {
      if (AA.unsupported(e)) { L.notesOk = false; AA.toast('운영 서버에 통화 기록 칸이 아직 없습니다. 지금은 메모 칸에 적어 주세요'); }
      else AA.toast('서버에 저장하지 못했습니다');
      return false;
    });
  };
  L.delNote = function (id, noteId) {
    var x = L.get(id); if (!x) return Promise.resolve(false);
    if (AA.mode === 'demo') { x.notes = x.notes.filter(function (n) { return n.id !== noteId; }); saveDemo(); AA.log('상담 신청', x.name + ' — 통화 기록 한 줄 지움'); return Promise.resolve(true); }
    return AA.remote.admin('inqNoteDel', { id: id, nid: Number(noteId) }).then(function () { x.notes = x.notes.filter(function (n) { return n.id !== noteId; }); return true; }, function () { AA.toast('지우지 못했습니다'); return false; });
  };
  L.del = function (id) {
    var x = L.get(id);
    if (AA.mode === 'demo') { L.cache = L.cache.filter(function (y) { return y.id !== id; }); saveDemo(); AA.log('상담 신청', (x ? x.name : id) + ' — 지움'); return Promise.resolve(true); }
    return AA.remote.admin('inqDelete', { id: id }).then(function () { L.cache = L.cache.filter(function (y) { return y.id !== id; }); return true; });
  };
  /** 여러 건 지우기 — 하나씩 지우고, 실패하면 거기서 멈춘다. 지운 수를 돌려준다 */
  L.delMany = function (ids) {
    var done = 0;
    return ids.reduce(function (p, id) { return p.then(function (go) { if (!go) return false; return L.del(id).then(function () { done++; return true; }, function () { return false; }); }); }, Promise.resolve(true)).then(function () { return done; });
  };
  /** 연락처 보기 — 운영 모드에서는 서버에 열람 기록이 남는다 */
  L.reveal = function (id) { return AA.mode === 'demo' ? Promise.resolve(true) : AA.remote.admin('inqPhone', { id: id }).then(function () { return true; }); };
  L.csv = function (list) {
    var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var rows = [['받은 때', '이름', '연락처', '연락받기 좋은 시간', '신청한 곳', '상태', '메모', '통화 기록', '들어온 홍보 링크', '자가진단 뒤 신청', '구분']].concat(list.map(function (x) {
      var n = x.notes[0];
      return [AA.fmt.dt(x.at), x.name, x.phone, x.time, x.page, ST[x.status], x.memo, n ? x.notes.length + '건 · 마지막 ' + AA.noteLabel(n.kind) + (n.next ? ' (다시 연락 ' + n.next + ')' : '') : '',
        x.utm ? [x.utm.source, x.utm.medium, x.utm.campaign, x.utm.content].filter(Boolean).join(' / ') : '', x.ck ? '예' : '', x.test ? '시험' : ''];
    }));
    return '﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n');
  };
  /** 연락이 닿았나 / 예약했나 — 통화 기록 또는 상태로 */
  L.reached = function (x) { return x.status !== '신규' || x.notes.some(function (n) { return n.kind === 'call' || n.kind === 'booked'; }); };
  L.booked = function (x) { return x.status === '완료' || x.notes.some(function (n) { return n.kind === 'booked'; }); };
  /** 다시 연락할 날이 된 신청 — 마지막 통화 기록이 '다시 연락'·'부재중'이고 그날이 오늘이거나 지났음 */
  L.due = function () {
    var t = AA.today();
    return L.cache.filter(function (x) { var n = x.notes[0]; return x.status !== '완료' && n && n.next && (n.kind === 'recall' || n.kind === 'missed') && n.next <= t; });
  };

  // ── 자가진단 기록 — 시작·결과를 본 때와 두 표시만(부위·답·나이·증상은 없다)
  //   사이트(assets/js/ops.js)가 결과를 볼 때 붙이는 표시: q = 시작부터 30초 안에 끝남(시험으로 보고 뺌) · rp = 같은 탭이 10분 안에 다시 함(한 사람으로 셈)
  //   데모: 그 사이트가 이 브라우저에 남긴 것(anjung_admin_demo_ck) / 운영: 방문 기록 요약(evStats 의 sc.daily — 날짜별 s 시작·c 완료·q·rp)
  AA.CK_TEST_S = 30; AA.CK_GAP_MIN = 10;
  var CK = AA.ck = { cache: {} };
  var DAYS = { today: 1, yesterday: 2, '7d': 7, '30d': 30, '90d': 90, all: 180 };
  function ckSum(per, rows) {
    var o = { starts: 0, people: 0, tests: 0, repeats: 0 };
    rows.forEach(function (r) { if (!per.has(r.t)) return; o.starts += r.s || 0; o.people += r.c || 0; o.tests += r.q || 0; o.repeats += r.rp || 0; });
    return o;
  }
  /** 기간 숫자 { starts 시작, people 결과까지 본 사람, tests 30초 안에 끝나 뺀 것, repeats 10분 안에 다시 해 한 사람으로 묶은 것 } — 운영 모드에서 아직 안 불렀으면 null */
  CK.stats = function (per) {
    if (AA.mode === 'demo') {
      var rows = (LS.get('demo_ck', []) || []).filter(function (r) { return r && r.t; }).map(function (r) { return r.e === 's' ? { t: r.t, s: 1 } : r.q ? { t: r.t, q: 1 } : r.rp ? { t: r.t, rp: 1 } : { t: r.t, c: 1 }; });
      return ckSum(per, rows);
    }
    return CK.cache[per.key] || null;
  };
  CK.fetch = function (per) {
    if (AA.mode === 'demo' || CK.cache[per.key]) return Promise.resolve(CK.cache[per.key]);
    return AA.remote.admin('evStats', { days: DAYS[per.key] || 7 }).then(function (r) {
      var daily = (r.sc && r.sc.daily) || {};
      var rows = Object.keys(daily).map(function (day) { var x = daily[day]; return { t: new Date(Date.parse(day + 'T12:00:00+09:00')).toISOString(), s: x.s, c: x.c, q: x.q, rp: x.rp }; });
      return (CK.cache[per.key] = ckSum(per, rows));
    }, function () { return (CK.cache[per.key] = { err: true, starts: 0, people: 0, tests: 0, repeats: 0 }); });
  };

  // ── 기간(서울 날짜 기준) — 오늘·어제·7일·30일·90일·전체 ─────────────────────────
  AA.PERIODS = [['today', '오늘'], ['yesterday', '어제'], ['7d', '7일'], ['30d', '30일'], ['90d', '90일'], ['all', '전체']];
  AA.period = function (key) {
    var KST = 9 * 3600e3, DAY = 864e5, k = new Date(Date.now() + KST);
    var t0 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST, t1 = t0 + DAY;
    var R = { today: [t0, t1], yesterday: [t0 - DAY, t0], '7d': [t0 - 6 * DAY, t1], '30d': [t0 - 29 * DAY, t1], '90d': [t0 - 89 * DAY, t1], all: [null, t1] };
    if (!R[key]) key = '7d';
    var from = R[key][0], to = R[key][1];
    return { key: key, label: AA.PERIODS.filter(function (p) { return p[0] === key; })[0][1], from: from, to: to, has: function (iso) { var t = Date.parse(iso); return !isNaN(t) && (from == null || t >= from) && t < to; } };
  };
  AA.periodBar = function (route, key, keep) {
    return '<nav class="ad-period" aria-label="기간">' + AA.PERIODS.map(function (p) { return '<a href="#/' + route + '?p=' + p[0] + (keep || '') + '"' + (p[0] === key ? ' aria-current="true"' : '') + '>' + p[1] + '</a>'; }).join('') + '</nav>';
  };

  // ── 게시판형 부품: 목록 표 → 게시물 보기(항목|값) → 글쓰기 ─────────────────────────────
  AA.pageNo = {};
  AA.pager = function (key, total, per) {
    var pages = Math.max(1, Math.ceil(total / per)), page = Math.min(AA.pageNo[key] || 1, pages);
    AA.pageNo[key] = page;
    var out = { page: page, pages: pages, from: (page - 1) * per, to: Math.min(page * per, total) };
    if (pages < 2) { out.html = ''; return out; }
    var keep = [1, page - 2, page - 1, page, page + 1, page + 2, pages].filter(function (n, i, a) { return n >= 1 && n <= pages && a.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
    var btn = function (n, t) { return '<button type="button" data-act="pg" data-k="' + key + '" data-p="' + n + '">' + t + '</button>'; };
    var html = (page > 1 ? btn(page - 1, '‹ 이전') : '') + keep.map(function (n, i) { return (i && n - keep[i - 1] > 1 ? '<span aria-hidden="true">…</span>' : '') + (n === page ? '<b aria-current="page">' + n + '</b>' : btn(n, n)); }).join('') + (page < pages ? btn(page + 1, '다음 ›') : '');
    out.html = '<nav class="ad-pager" aria-label="쪽 넘김">' + html + '<span class="ad-pager__n">' + (out.from + 1) + '–' + out.to + ' / ' + total + '</span></nav>';
    return out;
  };
  AA.actions.pg = function (el) { AA.pageNo[el.getAttribute('data-k')] = +el.getAttribute('data-p'); AA.render(); main().scrollIntoView({ block: 'start' }); };
  /** 목록 표 — cols: [{label, html(row), title(목록에서 누르는 칸), w}] */
  AA.board = function (o) {
    var rows = o.rows || [], per = o.per || 20;
    var pg = AA.pager(o.key, rows.length, per);
    var head = '<div class="ad-bar"><p class="ad-bar__n">전체 <b>' + rows.length + '</b>' + (o.unit || '건') + '</p><div class="ad-bar__tools">' + (o.tools || '') + '</div></div>';
    if (!rows.length) return head + '<p class="ad-empty">' + (o.empty || '등록된 것이 없습니다.') + '</p>';
    var body = rows.slice(pg.from, pg.to).map(function (r, i) {
      var no = rows.length - (pg.from + i), href = o.href ? o.href(r) : '';
      return '<tr><td class="b-no" data-k="번호">' + no + '</td>' + o.cols.map(function (c) { return c.title && href ? '<th scope="row" class="b-title"><a href="' + href + '">' + c.html(r) + '</a></th>' : '<td data-k="' + AA.esc(c.label) + '">' + c.html(r) + '</td>'; }).join('') +
        (href ? '<td class="b-ops" data-k="관리">' + (o.rowAct ? o.rowAct(r) : '') + '<a class="ad-btn ad-btn--line ad-btn--sm" href="' + href + '">보기</a></td>' : '') + '</tr>';
    }).join('');
    return head + '<div class="ad-table-wrap"><table class="ad-table ad-board' + (o.href ? '' : ' ad-board--plain') + '"><thead><tr><th scope="col" class="b-no">번호</th>' + o.cols.map(function (c) { return '<th scope="col"' + (c.w ? ' style="width:' + c.w + '"' : '') + '>' + AA.esc(c.label) + '</th>'; }).join('') + (o.href ? '<th scope="col" class="b-ops">관리</th>' : '') + '</tr></thead><tbody>' + body + '</tbody></table></div>' + pg.html;
  };
  /** 게시물 보기 — fields: [[항목, 값 HTML]], foot: 아래 단추 HTML */
  AA.postView = function (title, fields, foot, more) {
    return '<article class="ad-post"><h2 class="ad-post__h">' + title + '</h2><table class="ad-post__t"><tbody>' +
      fields.map(function (f) { return '<tr><th scope="row">' + AA.esc(f[0]) + '</th><td>' + (f[1] === '' || f[1] == null ? '<span class="ad-muted">—</span>' : f[1]) + '</td></tr>'; }).join('') +
      '</tbody></table>' + (more || '') + '<div class="ad-post__foot">' + (foot || '') + '</div></article>';
  };
  /** 글쓰기 틀 — 왼쪽 항목·오른쪽 입력. rows: [[항목, 입력 HTML, 도움말]] */
  AA.postForm = function (id, title, rows, foot) {
    return '<form class="ad-post ad-post--form" id="' + id + '" novalidate><h2 class="ad-post__h">' + title + '</h2><div class="ad-post__t ad-frows">' +
      rows.map(function (r) { return '<div class="ad-frow"><div class="ad-frow__k">' + r[0] + '</div><div class="ad-frow__v">' + r[1] + (r[2] ? '<p class="ad-frow__hint">' + r[2] + '</p>' : '') + '</div></div>'; }).join('') +
      '</div><p class="ad-err" role="alert" hidden></p><div class="ad-post__foot">' + foot + '</div></form>';
  };
  /** 화면 안 한 번 더 확인(브라우저 확인창 대신) */
  AA.confirmBar = function (msg, act, attrs, okLabel) {
    return '<div class="ad-confirm" role="alertdialog" aria-label="지우기 확인"><p>' + msg + '</p><div><button class="ad-btn ad-btn--warn ad-btn--sm" type="button" data-act="' + act + '"' + (attrs || '') + '>' + (okLabel || '지우기') + '</button><button class="ad-btn ad-btn--line ad-btn--sm" type="button" data-act="confirm-cancel">취소</button></div></div>';
  };
  AA.confirming = '';
  AA.actions['confirm-cancel'] = function () { AA.confirming = ''; AA.render(); };

  // ── 주소(#/메뉴?열쇠=값) ─────────────────────────────────────────────────────────
  AA.hq = function () { var m = /\?(.*)$/.exec(w.location.hash || ''), o = {}; if (m) m[1].split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); return o; };
  AA.go = function (h) { if (w.location.hash === h) AA.render(); else w.location.hash = h; };

  // ── 화면 ─────────────────────────────────────────────────────────────────────
  var main = function () { return d.getElementById('ad-main'); };
  AA.route = function () { var m = /^#\/([a-z]+)/.exec(w.location.hash || ''); return m && ROUTES[m[1]] ? m[1] : AA.home(); };
  AA.routeName = function (r) { return (ROUTES[r] || ['관리자'])[0]; };
  AA.render = function () {
    var r = AA.route(), meta = ROUTES[r];
    var allowed = AA.can(meta[1]);
    var view = AA.views[r];
    d.getElementById('ad-where').textContent = meta[0];
    main().innerHTML = (AA.role === 'editor' && AA.mode === 'demo' ? '<p class="ad-rolebar"><b>편집자 화면으로 보는 중입니다.</b> 콘텐츠 초안만 고칠 수 있습니다. <button class="ad-linkbtn" type="button" data-act="role-admin">관리자로 돌아가기</button></p>' : '') +
      (!allowed ? '<header class="ad-head"><h1>' + AA.esc(meta[0]) + '</h1></header><p class="ad-empty">이 화면은 관리자만 볼 수 있습니다. <a href="#/' + AA.home() + '">' + AA.esc(AA.ro(AA.routeName(AA.home()))) + ' 가기</a></p>' : (view ? view() : ''));
    d.title = meta[0] + ' | 안중사과나무치과 관리자';
    if (allowed && view && view.after) view.after(main());
    paintNav(); paintPub();
  };
  function badges() {
    var n = L.cache.filter(function (x) { return x.status === '신규'; }).length;
    var p = S.loaded ? S.pending() : [];
    return { leads: AA.can('customers') ? n : 0, pend: p, total: (AA.can('customers') ? n + L.due().length : 0) + (AA.can('content.publish') ? p.length : 0) };
  }
  /** 메뉴 — 역할에 맞는 묶음만, 지금 화면 표시, 처리할 건수 배지. 좁은 화면 '메뉴' 단추에 지금 메뉴 이름·처리할 건수 */
  function paintNav() {
    var nav = d.getElementById('ad-nav'); if (!nav) return;
    var r = AA.route(), on = (ROUTES[r] || [])[2] || r, b = badges();
    nav.innerHTML = AA.navFor().map(function (g) {
      return '<div class="ad-nav__g" role="group" aria-label="' + AA.esc(g.title || '대시보드') + '">' + (g.title ? '<p class="ad-nav__group">' + AA.esc(g.title) + '</p>' : '') + g.items.map(function (it) {
        var badge = it[3] === 'leads' && b.leads ? '<span class="ad-nav__n" title="새 신청">' + b.leads + '</span>' : it[3] === 'pend' && b.pend.indexOf(it[0]) > -1 ? '<span class="ad-nav__w" title="홈페이지 반영 대기">대기</span>' : '';
        return '<a href="#/' + it[0] + '" data-route="' + it[0] + '"' + (it[0] === on ? ' aria-current="page"' : '') + '>' + AA.esc(it[1]) + badge + '</a>';
      }).join('') + '</div>';
    }).join('');
    var cur = d.getElementById('ad-menu-cur'), cnt = d.getElementById('ad-menu-n'), btn = d.querySelector('.ad-top__menu');
    if (cur) cur.textContent = AA.routeName(on === r ? r : on);
    if (cnt) cnt.textContent = b.total ? String(b.total) : '';
    if (btn) btn.setAttribute('aria-label', '메뉴 열기 — 지금 ' + AA.routeName(on) + (b.total ? ', 처리할 일 ' + b.total + '건' : ''));
    var who = d.getElementById('ad-who'); if (who) who.textContent = AA.who();
  }
  AA.badges = paintNav;
  function paintPub() {
    var b = d.getElementById('ad-pub'); if (!b) return;
    var p = S.loaded ? S.pending() : [];
    b.hidden = !p.length || !AA.can('content.publish');
    b.innerHTML = '<span class="ad-pub__k">홈페이지 </span>반영 대기 ' + p.length;   // 좁은 화면은 '반영 대기 N' 만
  }
  AA.paintPub = paintPub;
  /** 화면 위쪽 안내 한 줄 — 이 화면의 저장이 홈페이지에 어떻게 나가는지 */
  AA.pubNote = function (n) {
    var k = KIND[n], txt;
    if (k === 'live') txt = '저장하면 <b>홈페이지에 바로 반영</b>됩니다.' + (AA.mode === 'demo' ? ' 데모 모드에서는 이 브라우저로 여는 데모 홈페이지에만 보입니다.' : ' (길어도 1분)');
    else if (k === 'note') txt = '이 화면의 내용은 관리자 화면끼리만 나눕니다. 홈페이지에는 나가지 않습니다.';
    else if (!AA.can('content.publish')) txt = '저장하면 <b>홈페이지 반영 대기</b>가 됩니다. 반영 요청은 관리자가 보냅니다.';
    else if (S.pending().indexOf(n) > -1) txt = '<b>홈페이지 반영 대기</b> — 저장한 내용은 운영 담당자가 확인한 뒤 홈페이지에 반영합니다. ' + (S.requested(n) ? '반영 요청을 보냈습니다(' + AA.esc(AA.fmt.dt(S.request.at)) + ').' : '<button class="ad-linkbtn" type="button" data-act="pub-open">반영 요청 보내기</button>');
    else txt = '저장하면 <b>홈페이지 반영 대기</b>가 됩니다. 운영 담당자가 확인한 뒤 홈페이지를 다시 만들어 반영합니다.';
    return '<p class="ad-note" data-pub-note="' + n + '">' + txt + '</p>';
  };
  /** 작성 기록 — 그 메뉴를 처음 고친 사람·때, 마지막으로 고친 사람·때, 반영 상태 */
  AA.provenance = function (n) {
    var x = S.docs[n] || {};
    var rows = [];
    if (AA.mode === 'demo') {
      var mine = AA.logs().filter(function (l) { return l.area === AA.LABEL[n]; });
      if (mine.length) { var first = mine[mine.length - 1], last = mine[0]; rows.push(['처음 고친 때', AA.esc(AA.fmt.dt(first.at)) + ' · ' + AA.esc(first.by)]); if (mine.length > 1) rows.push(['마지막으로 고친 때', AA.esc(AA.fmt.dt(last.at)) + ' · ' + AA.esc(last.by) + ' · ' + AA.esc(last.what)]); }
    } else if (x.rev) rows.push(['마지막으로 고친 때', AA.esc(AA.fmt.dt(x.rev)) + (x.by ? ' · ' + AA.esc(x.by) : '')]);
    if (KIND[n] === 'build') rows.push(['반영 상태', x.rev && x.rev !== x.pub ? (S.requested(n) ? '반영 요청함' : '반영 대기') : x.pub ? '홈페이지에 반영됨' : '처음 값 그대로']);
    return '<section class="ad-prov" aria-label="작성 기록"><h2 class="ad-prov__h">작성 기록</h2>' + (rows.length ? '<dl>' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' : '<p>아직 고친 적이 없습니다. 지금 홈페이지에 실린 값입니다.</p>') +
      (AA.can('settings') ? '<p class="ad-prov__more"><a href="#/log">변경 기록 전체 보기</a></p>' : '') + '</section>';
  };

  // 반영 요청 서랍
  AA.layer = function (html) { var l = d.getElementById('ad-layer'); l.innerHTML = html ? '<div class="ad-dim" data-act="layer-close"></div><section class="ad-drawer" role="dialog" aria-modal="true" aria-labelledby="ad-drawer-h">' + html + '</section>' : ''; if (html) { var f = l.querySelector('textarea,button'); if (f) f.focus(); } };
  AA.actions['layer-close'] = function () { AA.layer(''); };
  AA.actions['pub-open'] = function () {
    var p = S.pending();
    AA.layer('<h2 id="ad-drawer-h">홈페이지 반영을 기다리는 변경</h2>' +
      '<p class="ad-note">진료시간·휴진, 공지 띠, 팝업은 저장하면 바로 반영됩니다. 아래 메뉴는 화면 글자와 검색·AI가 읽는 구조화 데이터(JSON-LD)를 함께 바꾸고 의료광고 표현을 확인해야 해서, 운영 담당자가 확인한 뒤 홈페이지를 다시 만들어 반영합니다.</p>' +
      (p.length ? '<ul class="ad-publist">' + p.map(function (n) { var x = S.docs[n]; return '<li><a href="#/' + n + '" data-act="layer-close">' + AA.esc(AA.LABEL[n]) + '</a><span>' + AA.esc(AA.fmt.dt(x.rev)) + (S.requested(n) ? ' · 요청함' : '') + '</span></li>'; }).join('') + '</ul>' +
        '<label class="ad-field"><span class="ad-field__label">운영 담당자에게 남길 말(선택)</span><textarea class="ad-input" id="pub-memo" rows="3" maxlength="500"></textarea></label>' : '<p class="ad-empty">반영을 기다리는 변경이 없습니다.</p>') +
      (AA.mode === 'demo' ? '<p class="ad-hint">데모 모드에서는 요청이 이 브라우저에만 남고 운영 담당자에게 가지 않습니다.</p>' : '') +
      '<div class="ad-drawer__foot"><button class="ad-btn ad-btn--line" type="button" data-act="layer-close">닫기</button>' + (p.length && AA.can('content.publish') ? '<button class="ad-btn ad-btn--ink" type="button" data-act="pub-send">반영 요청 보내기</button>' : '') + '</div>');
  };
  AA.actions['pub-send'] = function () {
    var memo = (d.getElementById('pub-memo') || {}).value || '';
    S.sendRequest(memo).then(function () { AA.layer(''); AA.toast('반영 요청을 보냈습니다'); AA.render(); }, function () { AA.toast('요청을 보내지 못했습니다'); });
  };
  AA.actions['nav-open'] = function () { d.body.classList.add('nav-on'); d.querySelector('.ad-scrim').hidden = false; d.querySelector('.ad-top__menu').setAttribute('aria-expanded', 'true'); };
  AA.actions['nav-close'] = function () { d.body.classList.remove('nav-on'); d.querySelector('.ad-scrim').hidden = true; var b = d.querySelector('.ad-top__menu'); if (b) b.setAttribute('aria-expanded', 'false'); };
  AA.actions.logout = function () { AA.session.out(); w.location.hash = ''; boot(); };
  AA.actions['demo-in'] = function () { AA.session.demoIn(); boot(); };
  AA.actions['role-editor'] = function () { if (AA.mode !== 'demo') return; AA.setRole('editor'); AA.toast('편집자 화면으로 바꿨습니다'); AA.go('#/' + AA.home()); };
  AA.actions['role-admin'] = function () { if (AA.mode !== 'demo') return; AA.setRole('admin'); AA.toast('관리자 화면으로 돌아왔습니다'); AA.go('#/accounts'); };

  d.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var f = AA.actions[el.getAttribute('data-act')]; if (!f) return;
    if (el.tagName === 'A' && el.getAttribute('href') && el.getAttribute('href').charAt(0) !== '#') return;
    if (el.tagName !== 'A') e.preventDefault();
    f(el, e);
  });
  w.addEventListener('hashchange', function () { if (AA.session.on()) { AA.confirming = ''; AA.actions['nav-close'](); AA.render(); main().focus({ preventScroll: true }); w.scrollTo(0, 0); } });
  // 다른 탭(데모 홈페이지)에서 시험 신청·자가진단이 들어오면 새로 그린다
  w.addEventListener('storage', function (e) {
    if (AA.mode !== 'demo' || !AA.session.on()) return;
    if (e.key === P + 'demo_leads') L.load().then(AA.render);
    if (e.key === P + 'demo_ck') AA.render();
  });

  function boot() {
    readRole();
    var on = AA.session.on();
    d.getElementById('ad-login').hidden = on;
    d.getElementById('ad-app').hidden = !on;
    if (!on) {
      d.getElementById('ad-login-demo').hidden = AA.mode !== 'demo';
      d.getElementById('ad-login-form').hidden = AA.mode === 'demo';
      return;
    }
    d.getElementById('ad-mode').innerHTML = AA.mode === 'demo' ? '<b>데모 모드</b> — 고친 내용과 시험 신청은 이 브라우저에만 남습니다.' : '상담 신청과 고친 내용은 사이트 운영 서버에 저장됩니다.';
    main().innerHTML = '<p class="ad-empty">불러오는 중…</p>';
    var jobs = [S.load()];
    if (AA.can('customers')) jobs.push(L.load());
    Promise.all(jobs).then(AA.render, function () { main().innerHTML = '<p class="ad-empty">운영 서버에서 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; });
  }
  var form = d.getElementById('ad-login-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = d.getElementById('ad-login-err'); err.hidden = true;
    AA.remote.login(form.id.value.trim(), form.pw.value).then(function (r) {
      if (r.ok) { form.pw.value = ''; boot(); return; }
      err.textContent = r.err === 'locked' ? '여러 번 틀려 잠시 잠겼습니다. 10분 뒤 다시 해 주세요.' : '아이디나 비밀번호가 맞지 않습니다.'; err.hidden = false;
    }, function () { err.textContent = '운영 서버에 연결하지 못했습니다.'; err.hidden = false; });
  });
  AA.boot = boot;
  d.addEventListener('DOMContentLoaded', boot);
})();
