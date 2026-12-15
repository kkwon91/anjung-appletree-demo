/* 안중사과나무치과 관리자 — 메뉴 화면 2(팝업 · 홍보 링크 · 알림 설정 · 자가진단 통계 · 계정·권한 · 변경 기록)
   새 화면은 게시판 순서: 목록 표 → 게시물 보기(항목|값) → [수정] 글쓰기. 지우기는 화면 안에서 한 번 더 확인한다.
   예시 숫자·예시 글은 넣지 않는다 — 없으면 '아직 없습니다'. */
(function () {
  'use strict';
  var w = window, d = document;
  var AA = w.AA, esc = AA.esc, S = AA.store, L = AA.leads, SEED = AA.seed;
  var V = AA.views, A = AA.actions;
  var head = function (title, lead, n) { return '<header class="ad-head"><h1>' + esc(title) + '</h1>' + (lead ? '<p>' + lead + '</p>' : '') + '</header>' + (n ? AA.pubNote(n) : ''); };
  var empty = function (t) { return '<p class="ad-empty">' + t + '</p>'; };
  var muted = function (t) { return '<span class="ad-muted">' + t + '</span>'; };
  var pageName = function (p) { var x = (SEED.sitePages || []).filter(function (s) { return s.path === p; })[0]; return x ? (x.h1 || '/' + p) : (p ? '/' + p : '첫 화면'); };
  var siteHref = function (p) { return /^https?:\/\//.test(p) ? p : '../' + p; };
  var stamp = function (o) { return { at: new Date().toISOString(), by: AA.who() }; };
  var go = function (h) { AA.confirming = ''; AA.go(h); };

  // ───────────────────────────── 팝업(바로 반영) — 사진 배너 최대 3장 + 한 줄 안내
  //   홈페이지(assets/js/ops.js)는 PC 화면 오른쪽 아래·휴대폰 화면 아래에 작은 카드로 띄운다. 첫 화면 본문을 가리는 큰 창은 쓰지 않는다.
  var POP_KIND = { image: '사진 배너', line: '한 줄 안내' };
  var POP_WHERE = { home: '첫 화면만', all: '모든 쪽' };
  var IMG_MAX = 3;
  AA.popupState = function (x) {
    var t = AA.today();
    if (!x || !x.on) return { key: 'off', label: '꺼짐' };
    if (x.end && x.end < t) return { key: 'ended', label: '기간이 끝나 안 보이는 중' };
    if (x.start && x.start > t) return { key: 'before', label: AA.fmt.date(x.start) + '부터 보임(시작 전)' };
    return { key: 'live', label: '보이는 중' };
  };
  function pops() { return ((S.get('popup') || {}).items || []).slice(); }
  function popById(id) { return pops().filter(function (x) { return x.id === id; })[0]; }
  function savePops(items, what) { return S.set('popup', items.length ? { items: items } : null, what); }
  function period(x) { return x.start || x.end ? (x.start ? AA.fmt.ymd(x.start) : '지금부터') + ' ~ ' + (x.end ? AA.fmt.ymd(x.end) : '끄기 전까지') : '기간 없음(끄기 전까지)'; }
  function stTag(x) { var s = AA.popupState(x); return '<span class="ad-st is-' + s.key + '">' + esc(s.label) + '</span>'; }
  /** 홈페이지에 뜰 모양 미리 보기(ops.js 의 카드와 같은 구성) */
  function popPreview(x) {
    return '<div class="ad-popv" aria-label="미리 보기"><div class="ad-popv__card">' +
      (x.kind === 'image' && x.img ? '<img src="' + esc(siteHref(x.img)) + '" alt="' + esc(x.alt || '') + '">' : '') +
      '<div class="ad-popv__body"><b>' + esc(x.title || '제목') + '</b>' + (x.text ? '<span>' + esc(x.text) + '</span>' : '') + (x.link ? '<u>' + esc(x.linkText || '자세히 보기') + '</u>' : '') + '</div>' +
      '<div class="ad-popv__foot"><span>오늘 하루 보지 않기</span><span>닫기</span></div></div>' +
      '<p class="ad-hint">PC는 화면 오른쪽 아래(폭 300px), 휴대폰은 화면 아래 작은 카드로 뜹니다.</p></div>';
  }
  V.popup = function () {
    var q = AA.hq();
    if (q.edit) return popForm(q.edit);
    if (q.id) return popView(q.id);
    var items = pops().sort(function (a, b) { return (b.created || '') < (a.created || '') ? -1 : 1; });
    var nt = S.get('notice'), noticeOn = nt && nt.on && nt.text && (!nt.end || nt.end >= AA.today());
    var pub = AA.can('content.publish');
    var live = items.filter(function (x) { return AA.popupState(x).key === 'live'; }).length;
    return head('팝업·공지 띠', '방문자에게 알릴 것을 작은 카드(팝업)나 맨 위 한 줄(공지 띠)로 띄웁니다. 휴진·진료시간 변경처럼 꼭 알릴 것만 짧게 씁니다.', 'popup') +
      (pub ? '' : '<p class="ad-warn">팝업과 공지 띠는 저장하면 홈페이지에 바로 나가므로 관리자만 고칠 수 있습니다. 목록과 내용은 볼 수 있습니다.</p>') +
      '<table class="ad-table ad-table--state"><tbody><tr><th scope="row">공지 띠</th><td>' + (noticeOn ? '켜짐 — ' + esc(nt.text) : '꺼짐') + '<small>모든 쪽 맨 위 한 줄</small></td><td><a href="#/notice">' + (pub ? '고치기' : '보기') + '</a></td></tr></tbody></table>' +
      '<h2 class="ad-h2">팝업 <span class="ad-muted">보이는 중 ' + live + '개</span></h2>' +
      AA.board({
        key: 'popup', rows: items, unit: '개',
        empty: '등록한 팝업이 없습니다. 지금 홈페이지에는 팝업이 뜨지 않습니다.',
        tools: pub ? '<a class="ad-btn ad-btn--ink ad-btn--sm" href="#/popup?edit=new">새 팝업 쓰기</a>' : '',
        href: function (x) { return '#/popup?id=' + encodeURIComponent(x.id); },
        cols: [
          { label: '종류', w: '96px', html: function (x) { return esc(POP_KIND[x.kind] || ''); } },
          { label: '제목', title: true, html: function (x) { return esc(x.title); } },
          { label: '보일 곳', w: '96px', html: function (x) { return esc(POP_WHERE[x.where] || POP_WHERE.home); } },
          { label: '노출 기간', w: '200px', html: function (x) { return esc(period(x)); } },
          { label: '상태', w: '170px', html: stTag },
        ],
      }) +
      '<p class="ad-hint">방문자는 카드의 ‘닫기’나 ‘오늘 하루 보지 않기’를 누를 수 있습니다. 사진 배너는 한 번에 ' + IMG_MAX + '장까지 켤 수 있고, 여러 개가 켜져 있으면 한 카드 안에서 넘겨 봅니다.</p>';
  };
  function popView(id) {
    var x = popById(id);
    if (!x) return head('팝업') + empty('이 팝업을 찾을 수 없습니다. 지워졌을 수 있습니다. <a href="#/popup">목록으로</a>');
    var pub = AA.can('content.publish');
    var fields = [
      ['종류', esc(POP_KIND[x.kind])],
      ['제목', esc(x.title)],
      ['문구', esc(x.text || '')],
      x.kind === 'image' ? ['사진', x.img ? '<img class="ad-thumb" src="' + esc(siteHref(x.img)) + '" alt="">' + '<small>' + esc(x.alt || '') + '</small>' : ''] : null,
      ['누르면 갈 곳', x.link ? '<a href="' + esc(siteHref(x.link)) + '" target="_blank" rel="noopener">' + esc(/^https?:/.test(x.link) ? x.link : pageName(x.link)) + '</a> · 글자 ‘' + esc(x.linkText || '자세히 보기') + '’' : ''],
      ['보일 곳', esc(POP_WHERE[x.where] || POP_WHERE.home)],
      ['노출 기간', esc(period(x))],
      ['상태', stTag(x)],
      ['방문자가 누를 수 있는 것', '닫기 · 오늘 하루 보지 않기'],
      ['작성 기록', '처음 씀 ' + esc(AA.fmt.dt(x.created)) + ' · ' + esc(x.createdBy || '') + (x.at && x.at !== x.created ? '<br>고침 ' + esc(AA.fmt.dt(x.at)) + ' · ' + esc(x.by || '') : '')],
    ].filter(Boolean);
    var on = x.on;
    var foot = '<a class="ad-btn ad-btn--line" href="#/popup">목록</a>' + (pub ? '<button class="ad-btn ad-btn--line ad-btn--warn-line" type="button" data-act="pop-del-ask">삭제</button><button class="ad-btn ad-btn--line" type="button" data-act="pop-toggle">' + (on ? '끄기' : '켜기') + '</button><a class="ad-btn ad-btn--ink" href="#/popup?edit=' + encodeURIComponent(x.id) + '">수정</a>' : '');
    return head('팝업') + '<div class="ad-pop" data-id="' + esc(x.id) + '">' +
      AA.postView(esc(x.title), fields, foot, AA.confirming === 'pop:' + x.id ? AA.confirmBar('‘' + esc(x.title) + '’ 팝업을 삭제합니다. 삭제하면 되돌릴 수 없습니다.', 'pop-del-go', '', '삭제') : '') +
      '<h2 class="ad-h2">홈페이지에 뜰 모양</h2>' + popPreview(x) + '</div>';
  }
  function popForm(id) {
    if (!AA.can('content.publish')) return head('팝업') + empty('팝업은 관리자만 쓰고 고칠 수 있습니다. <a href="#/popup">목록으로</a>');
    var x = id === 'new' ? { kind: 'image', title: '', text: '', img: '', alt: '', link: '', linkText: '', where: 'home', start: AA.today(), end: '', on: true } : popById(id);
    if (!x) return head('팝업') + empty('이 팝업을 찾을 수 없습니다. <a href="#/popup">목록으로</a>');
    var photos = SEED.photos || [], known = photos.some(function (p) { return p.file === x.img; });
    var pageOpts = '<option value="">없음</option>' + (SEED.sitePages || []).map(function (p) { return '<option value="' + esc(p.path) + '"' + (x.link === p.path ? ' selected' : '') + '>' + esc(p.h1 || '/' + p.path) + ' (/' + esc(p.path) + ')</option>'; }).join('') + '<option value="__url"' + (/^https?:/.test(x.link) ? ' selected' : '') + '>다른 주소 직접 넣기</option>';
    var rows = [
      ['종류', '<div class="ad-radios">' + Object.keys(POP_KIND).map(function (k) { return '<label class="ad-check"><input type="radio" name="kind" value="' + k + '"' + (x.kind === k ? ' checked' : '') + '> ' + POP_KIND[k] + '</label>'; }).join('') + '</div>', '사진 배너는 사진·제목·한 줄, 한 줄 안내는 글자만 보입니다.'],
      ['제목 <small data-cnt="title">' + (x.title || '').length + '/30</small>', '<input class="ad-input" name="title" maxlength="30" value="' + esc(x.title) + '" required>', ''],
      ['문구(선택) <small data-cnt="text">' + (x.text || '').length + '/60</small>', '<input class="ad-input" name="text" maxlength="60" value="' + esc(x.text) + '">', '치료 결과를 약속하는 말이나 진료비를 낮춰 알리는 말은 의료광고 금지 표현이라 쓰지 않습니다.'],
      ['사진', '<div class="ad-imgpick" data-for="image"><select class="ad-input" name="imgPick" aria-label="병원 사진 고르기"><option value="">병원 사진 고르기</option>' + photos.map(function (p) { return '<option value="' + esc(p.file) + '"' + (x.img === p.file ? ' selected' : '') + '>' + esc(p.alt.slice(0, 36)) + '</option>'; }).join('') + '<option value="__url"' + (x.img && !known ? ' selected' : '') + '>사진 주소 직접 넣기</option></select>' +
        '<input class="ad-input" name="imgUrl" placeholder="https://… (가로 사진)" value="' + esc(known ? '' : x.img) + '"' + (x.img && !known ? '' : ' hidden') + ' aria-label="사진 주소"></div>', '가로가 긴 사진이 잘 맞습니다. 전후 사진·치료 결과 사진은 쓰지 않습니다.'],
      ['사진 설명', '<input class="ad-input" name="alt" maxlength="60" value="' + esc(x.alt) + '" placeholder="예: 2층 진료실">', '화면 읽기 프로그램이 읽는 글입니다.'],
      ['누르면 갈 곳(선택)', '<select class="ad-input" name="linkPick" aria-label="누르면 갈 곳">' + pageOpts + '</select><input class="ad-input" name="linkUrl" placeholder="https://…" value="' + esc(/^https?:/.test(x.link) ? x.link : '') + '"' + (/^https?:/.test(x.link) ? '' : ' hidden') + ' aria-label="다른 주소">', ''],
      ['링크 글자', '<input class="ad-input" name="linkText" maxlength="12" value="' + esc(x.linkText) + '" placeholder="자세히 보기">', ''],
      ['보일 곳', '<div class="ad-radios">' + Object.keys(POP_WHERE).map(function (k) { return '<label class="ad-check"><input type="radio" name="where" value="' + k + '"' + ((x.where || 'home') === k ? ' checked' : '') + '> ' + POP_WHERE[k] + '</label>'; }).join('') + '</div>', ''],
      ['노출 기간', '<span class="ad-range"><input class="ad-input ad-input--auto" type="date" name="start" value="' + esc(x.start) + '" aria-label="시작하는 날"><span>~</span><input class="ad-input ad-input--auto" type="date" name="end" value="' + esc(x.end) + '" aria-label="마지막 날"></span>', '마지막 날을 비우면 끌 때까지 보입니다.'],
      ['켜기', '<label class="ad-check"><input type="checkbox" name="on"' + (x.on ? ' checked' : '') + '> 저장하면 기간 안에 홈페이지에 띄우기</label>', ''],
    ];
    var foot = '<a class="ad-btn ad-btn--line" href="' + (id === 'new' ? '#/popup' : '#/popup?id=' + encodeURIComponent(id)) + '">취소</a><button class="ad-btn ad-btn--ink" type="submit">저장</button>';
    return head(id === 'new' ? '새 팝업' : '팝업 수정', '', 'popup') + '<div class="ad-split">' + AA.postForm('pop-form', id === 'new' ? '새 팝업 쓰기' : '팝업 고치기', rows, foot) + '<div class="ad-split__side"><h2 class="ad-h2">미리 보기</h2><div id="pop-pv"></div></div></div>';
  }
  function readPop(f) {
    var kind = (f.querySelector('[name=kind]:checked') || {}).value || 'image';
    var img = f.imgPick.value === '__url' ? f.imgUrl.value.trim() : f.imgPick.value;
    var link = f.linkPick.value === '__url' ? f.linkUrl.value.trim() : f.linkPick.value;
    return { kind: kind, title: f.title.value.trim(), text: f.text.value.trim(), img: kind === 'image' ? img : '', alt: kind === 'image' ? f.alt.value.trim() : '', link: link, linkText: link ? f.linkText.value.trim() : '', where: (f.querySelector('[name=where]:checked') || {}).value || 'home', start: f.start.value, end: f.end.value, on: f.on.checked };
  }
  V.popup.after = function (root) {
    var f = root.querySelector('#pop-form'); if (!f) return;
    var id = AA.hq().edit, pv = root.querySelector('#pop-pv');
    var paint = function () {
      var x = readPop(f);
      Array.prototype.forEach.call(f.querySelectorAll('.ad-frow'), function (row) { var img = row.querySelector('[data-for=image], [name=alt]'); if (img) row.hidden = x.kind !== 'image'; });
      f.imgUrl.hidden = f.imgPick.value !== '__url';
      f.linkUrl.hidden = f.linkPick.value !== '__url';
      f.linkText.closest('.ad-frow').hidden = !x.link;
      Array.prototype.forEach.call(f.querySelectorAll('[data-cnt]'), function (c) { var k = c.getAttribute('data-cnt'); c.textContent = f[k].value.length + '/' + f[k].maxLength; });
      pv.innerHTML = popPreview(x);
    };
    f.addEventListener('input', paint); f.addEventListener('change', paint); paint();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var x = readPop(f), err = [], items = pops();
      if (!x.title) err.push('제목을 넣어 주세요');
      if (x.kind === 'image' && !x.img) err.push('사진을 골라 주세요');
      if (x.kind === 'image' && x.img && !/^(assets\/img\/[\w.-]+|https:\/\/\S+)$/.test(x.img)) err.push('사진 주소는 https:// 로 시작해야 합니다');
      if (x.kind === 'image' && !x.alt) err.push('사진 설명을 넣어 주세요');
      if (x.link && !/^(https?:\/\/\S+|[a-z0-9-]+\/([a-z0-9-]+\/)*|)$/i.test(x.link)) err.push('누르면 갈 곳은 https:// 로 시작하는 주소로 넣어 주세요');
      if (x.start && x.end && x.end < x.start) err.push('마지막 날이 시작하는 날보다 앞입니다');
      if (x.on && x.kind === 'image' && items.filter(function (y) { return y.id !== id && y.kind === 'image' && y.on && AA.popupState(y).key !== 'ended'; }).length >= IMG_MAX) err.push('사진 배너는 한 번에 ' + IMG_MAX + '장까지 켤 수 있습니다. 다른 배너를 끈 뒤 켜 주세요');
      var box = f.querySelector('.ad-err');
      if (err.length) { box.textContent = err.join(' · '); box.hidden = false; return; }
      var t = stamp();
      if (id === 'new') { x.id = 'p' + AA.uid(); x.created = t.at; x.createdBy = t.by; x.at = t.at; x.by = t.by; items.push(x); }
      else { var old = popById(id); if (!old) return; Object.assign(old, x, { at: t.at, by: t.by }); items = items.map(function (y) { return y.id === id ? old : y; }); x = old; }
      savePops(items, (id === 'new' ? '새 팝업 ‘' : '팝업 고침 ‘') + x.title + '’' + (x.on ? '' : ' (꺼 둠)')).then(function (ok) { if (ok) { AA.toast(x.on ? '저장했습니다. 기간 안이면 홈페이지에 바로 뜹니다' : '저장했습니다. 꺼 둔 상태입니다'); go('#/popup?id=' + encodeURIComponent(x.id)); } });
    });
  };
  A['pop-toggle'] = function () {
    var id = d.querySelector('.ad-pop').getAttribute('data-id'), items = pops(), x = items.filter(function (y) { return y.id === id; })[0]; if (!x) return;
    if (!x.on && x.kind === 'image' && items.filter(function (y) { return y.id !== id && y.kind === 'image' && y.on && AA.popupState(y).key !== 'ended'; }).length >= IMG_MAX) { AA.toast('사진 배너는 한 번에 ' + IMG_MAX + '장까지 켤 수 있습니다'); return; }
    x.on = !x.on; var t = stamp(); x.at = t.at; x.by = t.by;
    savePops(items, '팝업 ' + (x.on ? '켬' : '끔') + ' ‘' + x.title + '’').then(function (ok) { if (ok) { AA.toast(x.on ? '켰습니다' : '껐습니다'); AA.render(); } });
  };
  A['pop-del-ask'] = function () { AA.confirming = 'pop:' + d.querySelector('.ad-pop').getAttribute('data-id'); AA.render(); var b = d.querySelector('.ad-confirm button'); if (b) b.focus(); };
  A['pop-del-go'] = function () {
    var id = d.querySelector('.ad-pop').getAttribute('data-id'), x = popById(id);
    savePops(pops().filter(function (y) { return y.id !== id; }), '팝업 삭제 ‘' + (x ? x.title : id) + '’').then(function (ok) { if (ok) { AA.toast('삭제했습니다'); go('#/popup'); } });
  };

  // ───────────────────────────── 홍보 링크(utm) — 채널을 고르고 캠페인·소재를 적어 링크를 만든다. 링크별 상담 신청 수는 신청에 남은 utm 이 같은 것만 센다
  var SOURCES = [['naver_blog', '네이버 블로그'], ['naver_cafe', '네이버 카페'], ['naver_place', '네이버 플레이스'], ['instagram', '인스타그램'], ['youtube', '유튜브'], ['kakao', '카카오톡 채널'], ['facebook', '페이스북'], ['threads', '스레드'], ['daangn', '당근'], ['google', '구글'], ['sms', '문자'], ['offline', '현수막·전단 QR']];
  var MEDIUMS = [['post', '글'], ['profile', '프로필 링크'], ['story', '스토리'], ['video', '영상'], ['live', '라이브'], ['message', '메시지'], ['partner', '제휴'], ['qr', 'QR 코드'], ['cpc', '검색 광고'], ['display', '배너 광고']];
  var CODE = /^[a-z0-9][a-z0-9_.-]*$/;
  var nameOf = function (list, code) { var x = list.filter(function (s) { return s[0] === code; })[0]; return x ? x[1] : code; };
  function links() { return ((S.get('promo') || {}).links || []).slice(); }
  function linkById(id) { return links().filter(function (x) { return x.id === id; })[0]; }
  function promoUrl(x) {
    var u = (SEED.origin || '').replace(/\/?$/, '/') + (x.page || '');
    var q = [['utm_source', x.source], ['utm_medium', x.medium], ['utm_campaign', x.campaign], ['utm_content', x.content]].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + '=' + encodeURIComponent(p[1]); });
    return u + (q.length ? '?' + q.join('&') : '');
  }
  function leadsOf(x) { return L.cache.filter(function (l) { var u = l.utm; return u && u.source === x.source && u.medium === x.medium && u.campaign === x.campaign && (!x.content || u.content === x.content); }); }
  function defName() { var t = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return '홍보링크_' + String(t.getFullYear()).slice(2) + p(t.getMonth() + 1) + p(t.getDate()) + '_' + p(t.getHours()) + ':' + p(t.getMinutes()); }
  function bump(s) { s = String(s || ''); var m = /(\d+)(\D*)$/.exec(s); return m ? s.slice(0, m.index) + (Number(m[1]) + 1) + m[2] : (s ? s + '-2' : ''); }
  var COUNT_NOTE = '상담 신청 수는 홍보 링크로 들어온 사람이 <b>같은 창(탭)에서</b> 신청했을 때, 신청에 남은 채널·매체·캠페인·소재가 이 링크와 같은 것만 셉니다. 링크를 누른 횟수는 세지 않습니다(방문 기록에 주소 뒤 ? 부분을 보내지 않습니다).';
  V.promo = function () {
    var q = AA.hq();
    if (q.edit) return promoForm(q.edit, q.from);
    if (q.id) return promoView(q.id);
    var rows = links().sort(function (a, b) { return (b.at || '') < (a.at || '') ? -1 : 1; });
    return head('홍보 링크', '블로그·인스타그램·문자·현수막 QR 같은 곳에 걸 홈페이지 주소를 만듭니다. 링크마다 꼬리표(utm)가 붙어, 그 링크로 들어와 상담을 신청했는지 셀 수 있습니다.') +
      AA.board({
        key: 'promo', rows: rows, unit: '개',
        empty: '만든 홍보 링크가 없습니다.',
        tools: '<a class="ad-btn ad-btn--ink ad-btn--sm" href="#/promo?edit=new">새 홍보 링크</a>',
        href: function (x) { return '#/promo?id=' + encodeURIComponent(x.id); },
        cols: [
          { label: '이름', title: true, html: function (x) { return esc(x.name); } },
          { label: '채널', w: '140px', html: function (x) { return esc(nameOf(SOURCES, x.source)) + '<small>' + esc(nameOf(MEDIUMS, x.medium)) + '</small>'; } },
          { label: '들어갈 쪽', w: '170px', html: function (x) { return esc(pageName(x.page)); } },
          { label: '캠페인·소재', w: '170px', html: function (x) { return esc(x.campaign) + (x.content ? '<small>' + esc(x.content) + '</small>' : ''); } },
          { label: '상담 신청', w: '90px', html: function (x) { return '<b>' + leadsOf(x).length + '</b>건'; } },
        ],
      }) + '<p class="ad-hint">' + COUNT_NOTE + '</p>';
  };
  function promoView(id) {
    var x = linkById(id);
    if (!x) return head('홍보 링크') + empty('이 링크를 찾을 수 없습니다. <a href="#/promo">목록으로</a>');
    var url = promoUrl(x), got = leadsOf(x);
    var fields = [
      ['링크', '<div class="ad-copy"><input class="ad-input ad-input--sm" id="promo-url" readonly value="' + esc(url) + '" aria-label="홍보 링크 주소"><button class="ad-btn ad-btn--ink ad-btn--sm" type="button" data-act="promo-copy">복사</button></div>'],
      ['채널', esc(nameOf(SOURCES, x.source)) + muted(' utm_source=' + esc(x.source))],
      ['매체 종류', esc(nameOf(MEDIUMS, x.medium)) + muted(' utm_medium=' + esc(x.medium))],
      ['들어갈 쪽', '<a href="' + esc(siteHref(x.page)) + '" target="_blank" rel="noopener">' + esc(pageName(x.page)) + '</a>'],
      ['캠페인', esc(x.campaign) + muted(' utm_campaign')],
      ['소재', x.content ? esc(x.content) + muted(' utm_content') : muted('없음')],
      ['상담 신청', '<b>' + got.length + '</b>건' + (got.length ? ' — ' + got.slice(0, 5).map(function (l) { return '<a href="#/leads?id=' + encodeURIComponent(l.id) + '">' + esc(l.name) + '</a>'; }).join(', ') + (got.length > 5 ? ' 외' : '') : '')],
      ['만든 때', esc(AA.fmt.dt(x.created || x.at)) + ' · ' + esc(x.createdBy || x.by || '') + (x.at && x.created && x.at !== x.created ? '<br>고침 ' + esc(AA.fmt.dt(x.at)) + ' · ' + esc(x.by || '') : '')],
    ];
    var foot = '<a class="ad-btn ad-btn--line" href="#/promo">목록</a><button class="ad-btn ad-btn--line ad-btn--warn-line" type="button" data-act="promo-del-ask">목록에서 빼기</button><a class="ad-btn ad-btn--line" href="#/promo?edit=new&from=' + encodeURIComponent(x.id) + '">같은 설정으로 새 링크</a><a class="ad-btn ad-btn--ink" href="#/promo?edit=' + encodeURIComponent(x.id) + '">수정</a>';
    return head('홍보 링크') + '<div class="ad-promo" data-id="' + esc(x.id) + '">' +
      AA.postView(esc(x.name), fields, foot, AA.confirming === 'promo:' + x.id ? AA.confirmBar('‘' + esc(x.name) + '’ 링크를 목록에서 뺍니다. 이미 걸어 둔 링크는 그대로 열리고, 그 링크로 들어온 신청 기록도 남습니다.', 'promo-del-go', '', '빼기') : '') +
      '<p class="ad-hint">' + COUNT_NOTE + '</p></div>';
  }
  function promoForm(id, from) {
    var base = from ? linkById(from) : null;
    var x = id === 'new' ? (base ? { name: bump(base.name), source: base.source, medium: base.medium, page: base.page, campaign: base.campaign, content: bump(base.content) } : { name: '', source: 'naver_blog', medium: 'post', page: '', campaign: '', content: '' }) : linkById(id);
    if (!x) return head('홍보 링크') + empty('이 링크를 찾을 수 없습니다. <a href="#/promo">목록으로</a>');
    var srcKnown = SOURCES.some(function (s) { return s[0] === x.source; }), medKnown = MEDIUMS.some(function (s) { return s[0] === x.medium; });
    var camps = links().map(function (l) { return l.campaign; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    var sel = function (name, list, v, known) { return '<select class="ad-input" name="' + name + '">' + list.map(function (s) { return '<option value="' + s[0] + '"' + (v === s[0] ? ' selected' : '') + '>' + esc(s[1]) + ' (' + s[0] + ')</option>'; }).join('') + '<option value="__own"' + (known ? '' : ' selected') + '>그 밖(직접 적기)</option></select><input class="ad-input" name="' + name + 'Own" value="' + esc(known ? '' : v) + '" placeholder="영문 소문자·숫자·_ . -"' + (known ? ' hidden' : '') + ' aria-label="직접 적기">'; };
    var rows = [
      ['가지고 있는 링크(선택)', '<div class="ad-copy"><input class="ad-input" name="paste" placeholder="utm이 붙은 주소를 붙여 넣으면 아래 칸을 채웁니다" aria-label="가지고 있는 링크"><button class="ad-btn ad-btn--line ad-btn--sm" type="button" data-act="promo-paste">불러오기</button></div>', ''],
      ['이름', '<input class="ad-input" name="name" maxlength="20" value="' + esc(x.name) + '" placeholder="' + esc(defName()) + '">', '관리자 화면에서만 보입니다. 비우면 만든 때로 이름을 붙입니다.'],
      ['채널', sel('source', SOURCES, x.source, srcKnown), ''],
      ['매체 종류', sel('medium', MEDIUMS, x.medium, medKnown), ''],
      ['들어갈 쪽', '<select class="ad-input" name="page">' + (SEED.sitePages || []).map(function (p) { return '<option value="' + esc(p.path) + '"' + (x.page === p.path ? ' selected' : '') + '>' + esc(p.h1 || '첫 화면') + ' (/' + esc(p.path) + ')</option>'; }).join('') + '</select>', ''],
      ['캠페인', '<input class="ad-input" name="campaign" maxlength="60" value="' + esc(x.campaign) + '" list="camp-list" placeholder="예: implant_2026_12" required><datalist id="camp-list">' + camps.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>', '같은 홍보를 여러 곳에 걸면 캠페인을 같게 둡니다. 영문 소문자·숫자·_ . - 만 씁니다.'],
      ['소재(선택)', '<input class="ad-input" name="content" maxlength="60" value="' + esc(x.content) + '" placeholder="예: ep1">', '같은 캠페인 안에서 글·영상을 나눌 때(1화·2화) 씁니다.'],
      ['만들어질 링크', '<div class="ad-copy"><input class="ad-input ad-input--sm" id="promo-pv" readonly aria-label="만들어질 링크"></div>', ''],
    ];
    var foot = '<a class="ad-btn ad-btn--line" href="' + (id === 'new' ? (from ? '#/promo?id=' + encodeURIComponent(from) : '#/promo') : '#/promo?id=' + encodeURIComponent(id)) + '">취소</a><button class="ad-btn ad-btn--ink" type="submit">저장</button>';
    return head(id === 'new' ? '새 홍보 링크' : '홍보 링크 수정') + AA.postForm('promo-form', id === 'new' ? (from ? '같은 설정으로 새 링크' : '새 홍보 링크 만들기') : '홍보 링크 고치기', rows, foot);
  }
  function readPromo(f) {
    var pick = function (n) { return f[n].value === '__own' ? f[n + 'Own'].value.trim().toLowerCase() : f[n].value; };
    return { name: f.name.value.trim() || defName(), source: pick('source'), medium: pick('medium'), page: f.page.value, campaign: f.campaign.value.trim().toLowerCase(), content: f.content.value.trim().toLowerCase() };
  }
  V.promo.after = function (root) {
    var f = root.querySelector('#promo-form'); if (!f) return;
    var id = AA.hq().edit;
    var paint = function () { f.sourceOwn.hidden = f.source.value !== '__own'; f.mediumOwn.hidden = f.medium.value !== '__own'; root.querySelector('#promo-pv').value = promoUrl(readPromo(f)); };
    f.addEventListener('input', paint); f.addEventListener('change', paint); paint();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var x = readPromo(f), err = [], box = f.querySelector('.ad-err');
      if (!CODE.test(x.source)) err.push('채널 코드를 영문 소문자·숫자로 적어 주세요');
      if (!CODE.test(x.medium)) err.push('매체 종류 코드를 영문 소문자·숫자로 적어 주세요');
      if (!x.campaign || !CODE.test(x.campaign)) err.push('캠페인을 영문 소문자·숫자·_ . - 로 적어 주세요');
      if (x.content && !CODE.test(x.content)) err.push('소재는 영문 소문자·숫자·_ . - 만 씁니다');
      var dup = links().filter(function (l) { return l.id !== id && promoUrl(l) === promoUrl(x); })[0];
      if (dup) err.push('같은 링크가 이미 있습니다(‘' + dup.name + '’)');
      if (err.length) { box.textContent = err.join(' · '); box.hidden = false; return; }
      var list = links(), t = stamp();
      if (id === 'new') { x.id = 'u' + AA.uid(); x.created = t.at; x.createdBy = t.by; x.at = t.at; x.by = t.by; list.push(x); }
      else { list = list.map(function (l) { return l.id === id ? Object.assign(l, x, { at: t.at, by: t.by }) : l; }); x.id = id; }
      S.set('promo', { links: list }, (id === 'new' ? '새 링크 ‘' : '링크 고침 ‘') + x.name + '’').then(function (ok) { if (ok) { AA.toast('저장했습니다'); go('#/promo?id=' + encodeURIComponent(x.id)); } });
    });
  };
  A['promo-paste'] = function () {
    var f = d.getElementById('promo-form'), raw = f.paste.value.trim(), u;
    try { u = new URL(raw); } catch (e) { AA.toast('주소를 읽지 못했습니다. https:// 로 시작하는 주소를 붙여 넣어 주세요'); return; }
    var g = function (k) { return (u.searchParams.get('utm_' + k) || '').toLowerCase(); };
    var setPick = function (n, v, list) { if (!v) return; if (list.some(function (s) { return s[0] === v; })) { f[n].value = v; f[n + 'Own'].value = ''; } else { f[n].value = '__own'; f[n + 'Own'].value = v; } };
    setPick('source', g('source'), SOURCES); setPick('medium', g('medium'), MEDIUMS);
    if (g('campaign')) f.campaign.value = g('campaign');
    f.content.value = g('content');
    var origin = (SEED.origin || '').replace(/\/?$/, '/'), path = (u.origin + u.pathname).indexOf(origin) === 0 ? (u.origin + u.pathname).slice(origin.length) : '';
    if ((SEED.sitePages || []).some(function (p) { return p.path === path; })) f.page.value = path;
    f.dispatchEvent(new Event('change')); AA.toast('붙여 넣은 링크로 칸을 채웠습니다');
  };
  A['promo-copy'] = function () {
    var i = d.getElementById('promo-url'); if (!i) return;
    var done = function () { AA.toast('링크를 복사했습니다'); };
    if (w.navigator.clipboard && w.isSecureContext) w.navigator.clipboard.writeText(i.value).then(done, function () { i.select(); d.execCommand('copy'); done(); });
    else { i.select(); d.execCommand('copy'); done(); }
  };
  A['promo-del-ask'] = function () { AA.confirming = 'promo:' + d.querySelector('.ad-promo').getAttribute('data-id'); AA.render(); var b = d.querySelector('.ad-confirm button'); if (b) b.focus(); };
  A['promo-del-go'] = function () {
    var id = d.querySelector('.ad-promo').getAttribute('data-id'), x = linkById(id), list = links().filter(function (l) { return l.id !== id; });
    S.set('promo', list.length ? { links: list } : null, '링크 뺌 ‘' + (x ? x.name : id) + '’').then(function (ok) { if (ok) { AA.toast('목록에서 뺐습니다'); go('#/promo'); } });
  };

  // ───────────────────────────── 알림 설정 — 접수 알림 받는 곳(가려서) · 신청자 접수 확인 문구(90바이트 넘으면 장문)
  var DEF_MSG = '[안중사과나무치과] 상담 신청을 받았습니다. 진료 시간에 전화드리겠습니다. 문의 ' + ((SEED.hospital || {}).tel || '');   // 90바이트 — 단문(90바이트까지) 안
  AA.bytes = function (s) { var n = 0; String(s || '').split('').forEach(function (c) { n += c.charCodeAt(0) > 127 ? 2 : 1; }); return n; };
  var SMS_MAX = 90, LMS_MAX = 2000;
  var info = null;   // 운영 서버 siteInfo
  function notifyNow() { var v = S.get('notify') || {}; return { on: !!v.on, text: v.text == null ? DEF_MSG : String(v.text) }; }
  function byteLine(t) { var b = AA.bytes(t); return b + ' / ' + SMS_MAX + '바이트 · ' + (b > SMS_MAX ? '<b class="ad-warn-t">장문(LMS) 요금</b>' : '단문(SMS) 요금'); }
  V.notify = function () {
    var q = AA.hq(), n = notifyNow(), demo = AA.mode === 'demo';
    if (q.edit) {
      var rows = [
        ['신청자에게 보내기', '<label class="ad-check"><input type="checkbox" name="on"' + (n.on ? ' checked' : '') + '> 문자 발송이 연결되면 이 문구로 보내기</label>', '지금은 문자 발송이 연결되지 않아 켜 두어도 보내지 않습니다.'],
        ['접수 확인 문구 <small id="nt-bytes">' + byteLine(n.text) + '</small>', '<textarea class="ad-input" name="text" rows="4">' + esc(n.text) + '</textarea>', '이름·증상·진료 내용은 넣지 않습니다. 한글은 한 글자 2바이트로 셉니다. 90바이트를 넘으면 장문 요금이 붙습니다.'],
      ];
      return head('알림 설정 수정', '', 'notify') + AA.postForm('notify-form', '신청자 접수 확인 문구 고치기', rows, '<a class="ad-btn ad-btn--line" href="#/notify">취소</a><button class="ad-btn ad-btn--line" type="button" data-act="notify-default">기본 문구로</button><button class="ad-btn ad-btn--ink" type="submit">저장</button>');
    }
    var slack = info && info.alert && info.alert.slack;
    var fields = [
      ['접수 알림', demo ? '보내지 않음 ' + muted('— 데모 모드에서는 신청이 이 브라우저에만 남고 알림이 가지 않습니다') : info === null ? muted('불러오는 중…') : info.err ? muted('운영 서버가 아직 알려 주지 않습니다') : slack ? '새 신청이 들어오면 담당자 메신저(슬랙)로 알림' : '받는 곳이 정해지지 않음'],
      ['받는 곳', demo ? muted('없음') : slack ? '<span class="ad-mono">' + esc(slack) + '</span> ' + muted('(끝 네 자리만 보입니다)') : muted('—')],
      ['알림에 실리는 것', '새 신청이 왔다는 것 · 희망 연락 시간 · 시험 신청 표시' + (demo ? ' ' + muted('— 실제 주소로 옮긴 뒤 운영 서버가 보내는 알림 기준') : '')],
      ['알림에 싣지 않는 것', '이름 · 연락처 · 자가진단 결과 · 증상 같은 건강 정보 ' + muted('— 관리자 화면에서만 봅니다')],
      ['신청자 접수 확인 문자', (n.on ? '켜 둠' : '꺼 둠') + ' · ' + ((info && info.sends && info.sends.applicant) ? '보내는 중' : '아직 보내지 않음 ' + muted('— 문자 발송이 연결되지 않았습니다'))],
      ['접수 확인 문구', '<p class="ad-pre">' + esc(n.text) + '</p><small>' + byteLine(n.text) + '</small>'],
      ['시험 발송', '<button class="ad-btn ad-btn--line ad-btn--sm" type="button" disabled>시험 발송</button> ' + muted('운영 서버가 아직 문자를 보낼 수 없습니다')],
      ['발송 기록', muted('보낸 문자가 없습니다')],
    ];
    return head('알림 설정', '상담 신청이 들어왔을 때 누구에게 알리는지, 신청한 분께 어떤 확인 문자를 보낼지 정합니다.', 'notify') +
      AA.postView('알림 설정', fields, '<a class="ad-btn ad-btn--ink" href="#/notify?edit=1">수정</a>') +
      '<p class="ad-hint">알림 받는 곳을 바꾸거나 문자 발송을 연결하려면 운영 담당자에게 요청해 주세요. 받는 곳 주소는 이 화면에 전부 보이지 않습니다.</p>';
  };
  V.notify.after = function (root) {
    if (AA.mode === 'ops' && info === null && !AA.hq().edit) AA.remote.admin('siteInfo').then(function (r) { info = r; AA.render(); }, function () { info = { err: true }; AA.render(); });
    var f = root.querySelector('#notify-form'); if (!f) return;
    f.addEventListener('input', function () { root.querySelector('#nt-bytes').innerHTML = byteLine(f.text.value); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = { on: f.on.checked, text: f.text.value.trim() }, box = f.querySelector('.ad-err');
      if (!v.text) { box.textContent = '문구를 넣어 주세요'; box.hidden = false; return; }
      if (AA.bytes(v.text) > LMS_MAX) { box.textContent = '문구가 너무 깁니다(' + LMS_MAX + '바이트까지)'; box.hidden = false; return; }
      S.set('notify', v.text === DEF_MSG && !v.on ? null : v, '접수 확인 문구 저장(' + AA.bytes(v.text) + '바이트)').then(function (ok) { if (ok) { AA.toast('저장했습니다'); go('#/notify'); } });
    });
  };
  A['notify-default'] = function () { var f = d.getElementById('notify-form'); f.text.value = DEF_MSG; f.dispatchEvent(new Event('input')); };

  // ───────────────────────────── 자가진단 통계 — 결과 본 사람 → 상담 신청 → 연락 → 예약(30초 안 시험은 빼고 따로 · 10분 안 다시 한 것은 한 사람)
  V.selfcheck = function () {
    var per = AA.period(AA.hq().p || '7d');
    var ck = AA.ck.stats(per);
    var bar = AA.periodBar('selfcheck', per.key);
    var lead = '홈페이지의 2분 자가진단에서 결과까지 본 사람이 상담 신청·예약으로 이어졌는지 봅니다. 고른 답(아픈 곳·증상)은 홈페이지가 남기지 않아 여기에도 없습니다.';
    if (!ck) return head('자가진단 통계', lead) + bar + '<p class="ad-empty">불러오는 중…</p>';
    var apps = L.cache.filter(function (x) { return x.ck && per.has(x.at); });
    var reached = apps.filter(L.reached), booked = apps.filter(L.booked);
    var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '—'; };
    var max = Math.max(ck.people, apps.length, 1);
    var steps = [
      ['결과까지 본 사람', ck.people, '명', ''],
      ['자가진단 뒤 상담 신청', apps.length, '건', '결과 본 사람의 ' + pct(apps.length, ck.people)],
      ['연락 닿음', reached.length, '건', '신청의 ' + pct(reached.length, apps.length)],
      ['예약 완료', booked.length, '건', '신청의 ' + pct(booked.length, apps.length)],
    ];
    var none = !ck.people && !apps.length && !ck.starts;
    return head('자가진단 통계', lead) + bar +
      (ck.err ? '<p class="ad-warn">운영 서버에서 자가진단 기록을 불러오지 못했습니다.</p>' : '') +
      '<div class="ad-fun" role="list">' + steps.map(function (s) { return '<div class="ad-fun__row" role="listitem"><span class="ad-fun__k">' + s[0] + '</span><span class="ad-fun__bar"><i style="width:' + Math.round(s[1] / max * 100) + '%"></i></span><b class="ad-fun__v">' + s[1] + '<small>' + s[2] + '</small></b><span class="ad-fun__r">' + s[3] + '</span></div>'; }).join('') + '</div>' +
      (none ? '<p class="ad-hint">' + per.label + ' 동안 기록이 없습니다.' + (AA.mode === 'demo' ? ' 데모 모드에서는 이 브라우저로 연 데모 홈페이지의 자가진단만 셉니다.' : '') + '</p>' : '') +
      '<h2 class="ad-h2">따로 센 것</h2><table class="ad-table ad-table--kv"><tbody>' +
        '<tr><th scope="row">자가진단 시작</th><td><b>' + ck.starts + '</b>번</td><td class="ad-muted">부위를 고른 횟수</td></tr>' +
        '<tr><th scope="row">시험으로 보고 뺀 진단</th><td><b>' + ck.tests + '</b>번</td><td class="ad-muted">시작부터 ' + AA.CK_TEST_S + '초 안에 결과까지 끝난 것 — 위 숫자에 넣지 않음</td></tr>' +
        '<tr><th scope="row">다시 한 진단</th><td><b>' + ck.repeats + '</b>번</td><td class="ad-muted">같은 창에서 ' + AA.CK_GAP_MIN + '분 안에 다시 한 것 — 한 사람으로 셈</td></tr>' +
      '</tbody></table>' +
      '<p class="ad-hint">‘자가진단 뒤 상담 신청’은 결과를 본 같은 창에서 신청한 것만 셉니다. 연락 닿음은 통화 기록 ‘통화함’·‘예약 완료’가 있거나 상태가 연락함·완료인 신청, 예약 완료는 ‘예약 완료’ 기록이 있거나 상태가 완료인 신청입니다.</p>';
  };
  V.selfcheck.after = function () { var per = AA.period(AA.hq().p || '7d'); if (!AA.ck.stats(per)) AA.ck.fetch(per).then(function () { if (AA.route() === 'selfcheck') AA.render(); }); };

  // ───────────────────────────── 계정·권한
  V.accounts = function () {
    var demo = AA.mode === 'demo';
    var rows = [];
    AA.NAV.forEach(function (g) { g.items.forEach(function (it) {
      var ed = it[2] === 'content.edit' ? (it[0] === 'popup' ? '보기만(바로 반영이라 관리자만 고침)' : '초안 고침 · 반영 요청은 못 함') : '안 보임';
      rows.push('<tr><th scope="row">' + esc((g.title ? g.title + ' › ' : '') + it[1]) + '</th><td>고침</td><td' + (ed === '안 보임' ? ' class="ad-muted"' : '') + '>' + ed + '</td></tr>');
    }); });
    rows.push('<tr><th scope="row">홈페이지 반영 요청</th><td>보냄</td><td class="ad-muted">못 함</td></tr>');
    return head('계정·권한', '관리자 화면에 들어오는 계정과, 역할마다 할 수 있는 일을 봅니다.') +
      '<table class="ad-table ad-table--kv"><tbody>' +
        '<tr><th scope="row">지금 들어온 계정</th><td>' + (demo ? '데모 — 비밀번호 없이 들어옴' : esc(AA.who())) + '</td></tr>' +
        '<tr><th scope="row">역할</th><td>' + esc(AA.ROLE_NAME[AA.role]) + '</td></tr>' +
        '<tr><th scope="row">계정 더하기·비밀번호</th><td>운영 담당자가 운영 서버에서 만듭니다. 편집자 계정이 필요하면 요청해 주세요.</td></tr>' +
      '</tbody></table>' +
      '<h2 class="ad-h2">역할마다 할 수 있는 일</h2>' +
      '<div class="ad-table-wrap"><table class="ad-table ad-table--role"><thead><tr><th scope="col">화면</th><th scope="col">관리자</th><th scope="col">편집자</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
      '<p class="ad-hint">편집자는 의료진·진료 쪽 문구의 초안까지만 고칩니다. 상담 신청(이름·연락처), 통계, 홈페이지 설정은 보이지 않고, 홈페이지 반영 요청도 보낼 수 없습니다.</p>' +
      (demo ? '<div class="ad-actions"><button class="ad-btn ad-btn--line" type="button" data-act="role-editor">편집자 화면으로 보기</button></div><p class="ad-hint">데모에서 편집자에게 보이는 화면을 미리 봅니다. 위쪽 띠의 ‘관리자로 돌아가기’로 돌아옵니다.</p>' : '');
  };

  // ───────────────────────────── 변경 기록 — 누가 언제 무엇을 고쳤는지
  var ACT = { login: '로그인', cfgSet: '저장', cfgRequest: '반영 요청', inqStatus: '신청 상태', inqMemo: '신청 메모', inqPhone: '연락처 열람', inqDelete: '신청 삭제', inqNote: '통화 기록', inqNoteDel: '통화 기록 지움' };
  var audit = { rows: null, more: false, err: '' };
  function auditWhat(r) {
    if (r.action === 'cfgSet') { var p = String(r.note || '').split(' '); return [AA.LABEL[p[0]] || p[0], p.slice(1).join(' ') || '저장'].join(' — '); }
    if (r.action === 'cfgRequest') return String(r.note || '').split(',').map(function (k) { return AA.LABEL[k] || k; }).join(' · ');
    if (/^inq/.test(r.action)) return '신청 ' + String(r.note || '').split(' ')[0] + (String(r.note || '').split(' ')[1] ? ' — ' + String(r.note).split(' ').slice(1).join(' ') : '');
    return r.note || '';
  }
  V.log = function () {
    var lead = '관리자 화면에서 고친 것과 상담 신청을 다룬 것을 때 순서로 모읍니다.';
    if (AA.mode === 'demo') {
      var list = AA.logs();
      return head('변경 기록', lead + ' 데모 모드에서는 이 브라우저에서 한 것만 남습니다.') +
        AA.board({ key: 'log', rows: list, unit: '건', empty: '아직 기록이 없습니다.',
          cols: [
            { label: '때', w: '150px', html: function (x) { return esc(AA.fmt.dt(x.at)); } },
            { label: '누가', w: '120px', html: function (x) { return esc(x.by); } },
            { label: '어디', w: '140px', html: function (x) { return esc(x.area); } },
            { label: '무엇', html: function (x) { return esc(x.what); } },
          ] });
    }
    if (audit.err) return head('변경 기록', lead) + empty(audit.err);
    if (!audit.rows) return head('변경 기록', lead) + empty('불러오는 중…');
    return head('변경 기록', lead + ' 로그인한 곳(주소)은 보이지 않습니다.') +
      '<div class="ad-table-wrap"><table class="ad-table"><thead><tr><th scope="col">때</th><th scope="col">누가</th><th scope="col">한 일</th><th scope="col">무엇</th></tr></thead><tbody>' +
      (audit.rows.length ? audit.rows.map(function (r) { return '<tr><td>' + esc(AA.fmt.dt(r.at)) + '</td><td>' + esc(r.actor) + '</td><td>' + esc(ACT[r.action] || r.action) + '</td><td>' + esc(auditWhat(r)) + '</td></tr>'; }).join('') : '<tr><td colspan="4">아직 기록이 없습니다.</td></tr>') +
      '</tbody></table></div>' + (audit.more ? '<p><button class="ad-btn ad-btn--line ad-btn--sm" type="button" data-act="log-more">더 보기</button></p>' : '');
  };
  function loadAudit(before) {
    return AA.remote.admin('auditList', { n: 100, before: before || 0 }).then(function (r) {
      audit.rows = (before ? audit.rows : []).concat(r.audits || []); audit.more = !!r.more; audit.err = '';
    }, function (e) { audit.err = AA.unsupported(e) ? '운영 서버에 변경 기록 열람 기능이 아직 없습니다. 상담 신청 한 건의 열람·변경 기록은 그 신청 보기에서 봅니다.' : '변경 기록을 불러오지 못했습니다.'; });
  }
  V.log.after = function () { if (AA.mode === 'ops' && !audit.rows && !audit.err) loadAudit(0).then(function () { if (AA.route() === 'log') AA.render(); }); };
  A['log-more'] = function () { var last = audit.rows[audit.rows.length - 1]; loadAudit(last ? last.id : 0).then(AA.render); };
})();
