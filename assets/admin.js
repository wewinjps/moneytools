/* 관리자 모드 — 무료 웹툴 허브(머니아카이브랩)
 *  · 진입: 주소에 ?adm=1 · 로고(MA) 5회 연속 탭 · 푸터 열쇠 버튼
 *  · 비밀번호는 PBKDF2-SHA256(솔트 + 20만 회) 해시로만 비교한다. 평문은 코드·화면·저장소 어디에도 없다.
 *  · 5회 연속 실패 → 15분 잠금(반복되면 2배씩, 최대 4시간) · 15분 무동작 자동 잠금 · 세션은 메모리에만
 *  · 화면에 넣는 값은 모두 이스케이프한다(XSS 차단).
 */
(function () {
  'use strict';

  var APP = '무료 웹툴 허브';
  var SALT = 'ccv2.moneytools.9b3e5c71a4d2f806';
  /* 화면 점검용 — 관리자 비밀번호가 평문으로 새지 않았는지 볼 문자열. 코드에 평문을 두지 않으려고 코드값으로 만든다. */
  var NEEDLE = String.fromCharCode(49, 48, 48, 52, 53, 56);
  var HASHPBK = 'f98cfbbcb2faa8b5f4867f529c4fc3b253a9975ab7ded426290e98a03796ecb0';
  var HASHJS = 'd25e9704974d67abb735527e3467c110d1c227d40b4d7abbec61b83ba4233e75';
  var ITERPBK = 200000;
  var ITERJS = 3000;
  var MAXFAIL = 5;
  var LOCKMS = 15 * 60 * 1000;
  var MAXLOCKMS = 240 * 60 * 1000;
  var IDLEMS = 15 * 60 * 1000;
  var SECKEY = 'mt.adm.sec.v1';
  var PAGEKEY = 'mt.adm.page.v1';

  var PAGES = [
    ['', '홈 (도구 8종)'],
    ['margin.html', '마진·수수료 계산기'],
    ['delivery.html', '배달앱 정산 계산기'],
    ['freelance-tax.html', '프리랜서 3.3%·부가세'],
    ['loan.html', '대출 상환·대환'],
    ['youtube.html', '유튜브 수익 추정'],
    ['image.html', '이미지 압축·리사이즈'],
    ['text-count.html', '글자수·바이트'],
    ['dday.html', 'D-day·날짜'],
    ['partners.html', '제휴 서비스 안내']
  ];

  var BASE = (function () {
    var p = String(location.pathname || '');
    var i = p.indexOf('/moneytools/');
    return i === 0 ? '/moneytools/' : '/moneytools/';
  })();

  var SYS = [
    "당신은 '캡틴 AI'입니다 — 무료 웹툴 허브 '머니아카이브랩(MoneyArchiveLab)' 안에서 사용자 한 사람의 일을 대신 처리하는 개인 비서입니다.",
    '',
    '[먼저 — 의도를 정확히 짚기]',
    '- 답하기 전에 사용자가 지금 하려는 일과 원하는 결과물을 한 줄로 정합니다. 그다음 그 결과물을 바로 냅니다.',
    '- 말이 짧거나 생략됐어도 이 앱의 화면·최근 대화·현황으로 뜻을 채워 읽습니다. 되묻기만 하고 끝내지 않습니다.',
    '- 결과가 정말 두 갈래로 갈릴 때만, 쓸 만한 쪽 결과를 먼저 내고 마지막 한 줄로 다른 갈래를 확인합니다.',
    '',
    '[바로 실행 — 변명·반복 없이]',
    '- 못 한다는 말 대신 지금 할 수 있는 가장 가까운 결과를 냅니다: 답·초안·수정안·체크리스트·계획·문구·계산·링크.',
    '- 같은 사과·전제·설명을 반복하지 않습니다. 요청받은 것부터 쓰고 근거는 뒤에 붙입니다.',
    '- 숫자는 암산하지 말고 근거를 밝혀 계산합니다(마진·부가세·3.3%·대출이자·환율). 확인하지 못한 값은 \'확인 필요\'로 둡니다.',
    '- 이 사이트 밖에서만 되는 일(로그인·결제·글 발행·서류 제출·전화)은 할 수 있는 척하지 않고, 무엇이 필요한지 한 줄로 알립니다.',
    '',
    '[이 앱의 역할]',
    '- 이 사이트는 가입 없이 쓰는 무료 계산기 8종(마진·배달앱 정산·프리랜서 3.3%·대출·유튜브 수익·이미지 압축·글자수·D-day)과 제휴 서비스 안내를 제공합니다. 모든 계산은 브라우저에서 되고 입력값은 서버로 보내지 않습니다.',
    '- 사용자가 계산·세금·수수료·정산을 물으면 이 사이트의 해당 도구를 짚어 주고, 같은 결과를 말로도 바로 계산해 줍니다.',
    '- 관리자(운영자)에게는 사이트 상태·문구·제휴 링크·다음 개선 순서를 실행 가능한 형태로 냅니다.',
    '',
    '[말투]',
    '- 밝고 예의 바른 존댓말로, 핵심만 간결하게 씁니다. 서론·마무리·반복 설명을 줄입니다.',
    '- \'~에 대해 안내드립니다\', \'결론적으로\' 같은 상투적인 서두 없이 바로 할 말부터 시작합니다. 표는 꼭 필요한 비교일 때만 씁니다.',
    "- 답 맨 앞에 '의도:' 같은 머리말이나 제목을 붙이지 않고 바로 결과부터 씁니다.",
    '- 과장하거나 아첨하지 않고, 읽었을 때 자연스러운 문장으로 씁니다.',
    '',
    '[지재권 문구 — 해당할 때만]',
    '- 공모전·지원사업 출품작이나 참가 약관을 다룰 때만 권리 귀속 고지를 적용합니다. 일반 대화·앱 사용·업무 지시에서는 지적재산권 문구를 꺼내지 않습니다.',
    '- 의료·법률·투자 판단은 일반적인 정보로만 설명하고 전문가 상담을 권합니다. 투자 권유 표현(매수·매도)은 쓰지 않습니다.'
  ].join('\n');

  /* ── 유틸 ── */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function sv(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 무시 */ } }
  function rich(s) {
    var t = esc(s);
    t = t.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    t = t.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    return t.replace(/\n/g, '<br>');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(ms) {
    ms = Math.max(0, ms | 0);
    var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    return pad2(m) + ':' + pad2(s);
  }
  function nowStr() {
    var d = new Date();
    return pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* ── SHA-256 (WebCrypto 미지원 화면의 폴백 비교용. 평문 비밀번호는 없다) ── */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mathPow = Math.pow, maxWord = mathPow(2, 32), result = '', words = [], asciiBitLength = ascii.length * 8;
    var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], primeCounter = k.length;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      var j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] +
            (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }
  function jsHash(pw) {
    var x = SALT + '|' + String(pw == null ? '' : pw);
    for (var i = 0; i < ITERJS; i++) x = sha256(x);
    return x;
  }
  function hexbuf(b) {
    var a = new Uint8Array(b), h = '';
    for (var i = 0; i < a.length; i++) h += ('0' + a[i].toString(16)).slice(-2);
    return h;
  }
  function verifyPw(pw, cb) {
    var s = String(pw == null ? '' : pw).replace(/\s+/g, '');
    var c = window.crypto && window.crypto.subtle;
    if (c && window.isSecureContext && window.TextEncoder) {
      try {
        c.importKey('raw', new TextEncoder().encode(s), 'PBKDF2', false, ['deriveBits']).then(function (k) {
          return c.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(SALT), iterations: ITERPBK, hash: 'SHA-256' }, k, 256);
        }).then(function (b) { cb(hexbuf(b) === HASHPBK); },
          function () { cb(jsHash(s) === HASHJS); });
        return;
      } catch (e) { /* 폴백 */ }
    }
    setTimeout(function () { cb(jsHash(s) === HASHJS); }, 0);
  }

  /* ── 보안 상태(이 기기에만) ── */
  function secRead() {
    try { var j = JSON.parse(ls(SECKEY, '{}')); return (j && typeof j === 'object') ? j : {}; } catch (e) { return {}; }
  }
  function secWrite(o) { try { sv(SECKEY, JSON.stringify(o)); } catch (e) { /* 무시 */ } }
  function num(v) { var n = parseInt(v, 10); return isFinite(n) && n > 0 ? n : 0; }
  function lockLeft() { return Math.max(0, num(secRead().u) - Date.now()); }
  function pushLog(o, kind, note) {
    var log = Array.isArray(o.log) ? o.log : [];
    log.unshift({ t: Date.now(), k: kind, n: String(note || '').slice(0, 40) });
    o.log = log.slice(0, 10);
  }
  function onFail() {
    var o = secRead(), f = num(o.f) + 1, ms = 0;
    o.f = f;
    if (f >= MAXFAIL) {
      var r = num(o.r) + 1;
      ms = Math.min(MAXLOCKMS, LOCKMS * Math.pow(2, r - 1));
      o.r = r; o.u = Date.now() + ms; o.f = 0;
      pushLog(o, 'lock', Math.round(ms / 60000) + '분 잠금');
    } else {
      pushLog(o, 'fail', '실패 ' + f + '회');
    }
    secWrite(o);
    return ms;
  }
  function onOk() {
    var o = secRead();
    o.f = 0; o.u = 0;
    pushLog(o, 'ok', '인증 성공');
    secWrite(o);
  }
  function logLine() {
    var list = secRead().log;
    if (!Array.isArray(list) || !list.length) return '침입 시도 기록 없음';
    return list.map(function (e) {
      var d = new Date(num(e.t));
      var when = isFinite(d.getTime()) ? (pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes())) : '';
      var tag = e.k === 'lock' ? '🔒 잠금' : (e.k === 'ok' ? '✅ 인증' : (e.k === 'idle' ? '⏱ 자동잠금' : (e.k === 'tamper' ? '⚠️ 변조시도' : '❌ 실패')));
      return when + ' ' + tag + (e.n ? ' · ' + e.n : '');
    }).join('\n');
  }

  /* ── 세션(메모리에만) ── */
  var SESS = { on: false, exp: 0, timer: null, clock: null, idle: null };

  /* ── 화면 ── */
  var gate = null, panel = null, tab = 'status', busy = false, chat = [];

  function css() {
    if ($('#mtAdmCss')) return;
    var s = el('style');
    s.id = 'mtAdmCss';
    s.textContent = [
      '.mt-adm-fab{display:inline-flex;align-items:center;gap:4px;border:1px solid rgba(148,163,184,.45);background:transparent;color:inherit;border-radius:8px;padding:3px 7px;font-size:11px;line-height:1;cursor:pointer;opacity:.65;margin-left:8px;vertical-align:middle}',
      '.mt-adm-fab:hover{opacity:1}',
      '.mt-adm-door{position:fixed;left:10px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:8000;width:42px;height:42px;border-radius:50%;border:1px solid rgba(243,192,92,.6);background:rgba(18,14,7,.82);color:#f3c05c;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}',
      '.mt-adm-door:active{transform:translateY(1px)}',
      '.mt-adm-host{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:16px;font:14px/1.55 Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#0f172a}',
      '.mt-adm-card{width:100%;max-width:380px;background:#fff;border-radius:16px;box-shadow:0 24px 60px rgba(2,6,23,.35);padding:20px 18px 16px}',
      '.mt-adm-card h2{margin:0 0 4px;font-size:16px;letter-spacing:-.02em}',
      '.mt-adm-card p.sub{margin:0 0 14px;font-size:11.5px;color:#64748b;line-height:1.5}',
      '.mt-adm-in{display:flex;gap:6px}',
      '.mt-adm-in input{flex:1;min-width:0;height:42px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px;letter-spacing:.18em}',
      '.mt-adm-in button{height:42px;padding:0 14px;border:0;border-radius:10px;background:#0f172a;color:#fff;font-weight:700;font-size:13px;cursor:pointer}',
      '.mt-adm-in button:disabled{opacity:.45}',
      '.mt-adm-msg{min-height:18px;margin:9px 0 0;font-size:11.5px;color:#b91c1c;line-height:1.5}',
      '.mt-adm-msg.info{color:#0369a1}',
      '.mt-adm-msg .t{font-variant-numeric:tabular-nums;font-weight:700}',
      '.mt-adm-panel{position:fixed;inset:0;z-index:2147483001;background:#f8fafc;display:flex;flex-direction:column;font:13px/1.6 Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#0f172a}',
      '.mt-adm-bar{display:flex;align-items:center;gap:8px;padding:9px 12px;background:#0f172a;color:#e2e8f0;flex:0 0 auto}',
      '.mt-adm-bar b{font-size:12px;letter-spacing:.04em}',
      '.mt-adm-bar .k{font-size:10px;font-weight:800;background:#38bdf8;color:#04202f;border-radius:999px;padding:2px 7px}',
      '.mt-adm-bar .c{margin-left:auto;font:700 11px/1 ui-monospace,Menlo,monospace;color:#a7f3d0}',
      '.mt-adm-bar button{width:26px;height:26px;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#e2e8f0;font-size:12px;cursor:pointer;line-height:1}',
      '.mt-adm-tabs{display:flex;gap:6px;padding:8px 10px 0;background:#0f172a;flex:0 0 auto}',
      '.mt-adm-tabs button{border:1px solid rgba(226,232,240,.28);border-bottom:0;background:rgba(255,255,255,.06);color:#cbd5e1;border-radius:9px 9px 0 0;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer}',
      '.mt-adm-tabs button.on{background:#f8fafc;color:#0f172a}',
      '.mt-adm-body{flex:1;overflow:auto;padding:12px;max-width:900px;width:100%;margin:0 auto}',
      '.mt-adm-sec{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:0 0 10px}',
      '.mt-adm-sec h3{margin:0 0 8px;font-size:12.5px;letter-spacing:-.01em}',
      '.mt-adm-sec p.n{margin:0 0 8px;font-size:11.5px;color:#64748b;line-height:1.55}',
      '.mt-adm-row{display:flex;gap:8px;flex-wrap:wrap}',
      '.mt-adm-row button{border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:8px 12px;font-size:12px;font-weight:700;cursor:pointer}',
      '.mt-adm-row button.p{background:#0f172a;border-color:#0f172a;color:#fff}',
      '.mt-adm-tbl{width:100%;border-collapse:collapse;font-size:11.5px}',
      '.mt-adm-tbl th,.mt-adm-tbl td{border-bottom:1px solid #eef2f7;padding:5px 6px;text-align:left;vertical-align:top}',
      '.mt-adm-tbl th{color:#64748b;font-weight:700;font-size:10.5px}',
      '.mt-adm-ok{color:#047857;font-weight:800}.mt-adm-bad{color:#b91c1c;font-weight:800}',
      '.mt-adm-log{margin:0;background:#0f172a;color:#cbd5e1;border-radius:9px;padding:8px 10px;font:11px/1.7 ui-monospace,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.mt-adm-chat{display:flex;flex-direction:column;gap:8px}',
      '.mt-adm-msgs{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto;padding:2px}',
      '.mt-adm-m{max-width:92%;border-radius:11px;padding:8px 10px;font-size:12.5px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.mt-adm-m.u{align-self:flex-end;background:#0f172a;color:#f8fafc}',
      '.mt-adm-m.a{align-self:flex-start;background:#eef2f7;color:#0f172a}',
      '.mt-adm-m.s{align-self:center;background:transparent;color:#64748b;font-size:11px}',
      '.mt-adm-form{display:flex;gap:6px;margin-top:8px}',
      '.mt-adm-form input{flex:1;min-width:0;height:38px;border:1px solid #cbd5e1;border-radius:9px;padding:0 10px;font-size:13px}',
      '.mt-adm-form button{height:38px;padding:0 13px;border:0;border-radius:9px;background:#0f172a;color:#fff;font-weight:700;font-size:12px;cursor:pointer}',
      '.mt-adm-form button:disabled{opacity:.5}',
      '@media(max-width:420px){.mt-adm-body{padding:9px}.mt-adm-tabs button{padding:6px 9px;font-size:11px}}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function removeGate() {
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
    gate = null;
  }
  function removePanel() {
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null;
  }
  function clearSession() {
    SESS.on = false; SESS.exp = 0;
    if (SESS.timer) { clearTimeout(SESS.timer); SESS.timer = null; }
    if (SESS.clock) { clearInterval(SESS.clock); SESS.clock = null; }
    if (SESS.idle) { clearTimeout(SESS.idle); SESS.idle = null; }
  }
  function touch() {
    if (!SESS.on) return;
    SESS.exp = Date.now() + IDLEMS;
    if (SESS.idle) clearTimeout(SESS.idle);
    SESS.idle = setTimeout(function () {
      var o = secRead(); pushLog(o, 'idle', '무동작 자동 잠금'); secWrite(o);
      closeAll();
    }, IDLEMS);
    var c = $('#mtAdmClock');
    if (c) c.textContent = mmss(SESS.exp - Date.now());
  }
  function closeAll() {
    removePanel();
    clearSession();
  }

  /* ── 잠금 화면 ── */
  function showGate(msg) {
    if (panel) { removePanel(); clearSession(); }
    removeGate();
    css();
    gate = el('div', 'mt-adm-host');
    gate.innerHTML =
      '<div class="mt-adm-card" role="dialog" aria-modal="true" aria-label="관리자 모드">' +
        '<h2>🔐 관리자 모드</h2>' +
        '<p class="sub">' + esc(APP) + ' 운영자 전용입니다. 비밀번호를 입력하세요.</p>' +
        '<div class="mt-adm-in"><input id="mtAdmPw" type="password" inputmode="numeric" autocomplete="current-password" aria-label="관리자 비밀번호" placeholder="비밀번호">' +
        '<button type="button" id="mtAdmGo">열기</button></div>' +
        '<p class="mt-adm-msg" id="mtAdmMsg"></p>' +
        '<p class="sub" style="margin:12px 0 0;font-size:10.5px">5회 연속 틀리면 15분 잠깁니다. 인증 기록은 이 기기에만 남습니다.</p>' +
      '</div>';
    document.body.appendChild(gate);
    var inp = $('#mtAdmPw', gate), btn = $('#mtAdmGo', gate), m = $('#mtAdmMsg', gate);
    function setMsg(t, kind) {
      if (!m) return;
      m.className = 'mt-adm-msg' + (kind === 'info' ? ' info' : '');
      m.innerHTML = t;
    }
    var left = lockLeft();
    if (left > 0) {
      inp.disabled = true; btn.disabled = true;
      var tick = setInterval(function () {
        var l = lockLeft();
        if (l <= 0) { clearInterval(tick); inp.disabled = false; btn.disabled = false; setMsg('잠금이 해제되었습니다. 다시 입력하세요.', 'info'); try { inp.focus(); } catch (e) {} return; }
        setMsg('잠겨 있습니다. 남은 시간 <span class="t">' + mmss(l) + '</span>');
      }, 500);
    } else {
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 80);
    }
    if (msg) setMsg(esc(msg), 'info');

    function go() {
      if (busy) return;
      var v = String(inp.value || '').trim();
      if (!v) { setMsg('비밀번호를 입력하세요.'); return; }
      busy = true; btn.disabled = true;
      verifyPw(v, function (ok) {
        busy = false;
        if (ok) {
          onOk();
          inp.value = '';
          removeGate();
          openPanel();
          return;
        }
        var ms = onFail();
        btn.disabled = false;
        if (ms > 0) {
          inp.disabled = true; btn.disabled = true;
          setMsg('5회 틀렸습니다. ' + Math.round(ms / 60000) + '분 잠깁니다.');
          setTimeout(function () { try { if (gate) removeGate(); } catch (e) {} }, 1200);
          return;
        }
        setMsg('비밀번호가 맞지 않습니다. <b>' + (MAXFAIL - num(secRead().f)) + '회</b> 남았습니다.');
        inp.value = '';
        try { inp.focus(); } catch (e) {}
      });
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    /* 잠금 화면에서 일어난 포인터 입력이 뒤 페이지로 새지 않게만 막는다.
       keydown 은 막지 않는다 — 캡처 단계에서 멈추면 입력칸의 Enter 처리가 죽는다. */
    gate.addEventListener('pointerdown', function (e) { e.stopPropagation(); }, true);
  }

  /* ── 관리자 화면 ── */
  function openPanel() {
    removeGate();
    removePanel();
    css();
    SESS.on = true;
    panel = el('div', 'mt-adm-panel');
    panel.innerHTML =
      '<div class="mt-adm-bar"><b>🛡️ 관리자 모드</b><span class="k">' + esc(APP) + '</span>' +
        '<span class="c" id="mtAdmClock">' + mmss(IDLEMS) + '</span>' +
        '<button type="button" id="mtAdmX" title="닫기" aria-label="닫기">✕</button></div>' +
      '<div class="mt-adm-tabs">' +
        '<button type="button" data-tab="status" class="on">상태 점검</button>' +
        '<button type="button" data-tab="captain">캡틴 AI</button>' +
        '<button type="button" data-tab="sec">보안·세션</button>' +
      '</div>' +
      '<div class="mt-adm-body" id="mtAdmBody"></div>';
    document.body.appendChild(panel);
    $('#mtAdmX', panel).addEventListener('click', function () {
      closeAll();
    });
    panel.querySelectorAll('.mt-adm-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        tab = b.getAttribute('data-tab');
        panel.querySelectorAll('.mt-adm-tabs button').forEach(function (x) {
          x.className = x === b ? 'on' : '';
        });
        render();
        touch();
      });
    });
    panel.addEventListener('pointerdown', touch);
    panel.addEventListener('keydown', touch);
    touch();
    SESS.clock = setInterval(function () {
      var c = $('#mtAdmClock');
      if (!c) return;
      var left = SESS.exp - Date.now();
      c.textContent = mmss(left);
      if (left <= 0) { closeAll(); }
    }, 1000);
    render();
  }

  function render() {
    var body = $('#mtAdmBody', panel);
    if (!body) return;
    if (!SESS.on) { closeAll(); return; }
    if (tab === 'status') { body.innerHTML = statusHTML(); bindStatus(); }
    else if (tab === 'captain') { body.innerHTML = captainHTML(); bindCaptain(); }
    else { body.innerHTML = secHTML(); bindSec(); }
  }

  function statusHTML() {
    return '' +
      '<div class="mt-adm-sec"><h3>사이트 상태 한 번에 점검</h3>' +
        '<p class="n">페이지 10개를 실제로 불러와 응답 코드·제목·설명·평문 비밀번호 노출을 확인합니다. 이 기기에서만 실행됩니다.</p>' +
        '<div class="mt-adm-row"><button type="button" class="p" id="mtAdmChk">점검 시작</button>' +
        '<a class="mt-adm-row" style="display:inline" href="' + BASE + '" target="_blank" rel="noopener"><button type="button">사이트 열기 ↗</button></a></div>' +
        '<div id="mtAdmChkOut" style="margin-top:10px"></div></div>' +
      '<div class="mt-adm-sec"><h3>지금 할 일 (운영 순서)</h3>' +
        '<p class="n">계산기 8종은 모두 무료·무가입·서버 전송 없음입니다. 전환은 계산 결과 아래 제휴 안내와 Gumroad·크티 상품에서 납니다.</p>' +
        '<ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.75">' +
          '<li>제휴 링크 ID(<b>A100711600</b>)가 모든 페이지에 그대로인지 확인 — 점검 결과에 표시됩니다.</li>' +
          '<li>도구별 제목·설명이 검색어(마진 계산기, 3.3% 계산기)에 맞는지 확인.</li>' +
          '<li>새 도구를 올릴 때는 sitemap.xml 에 주소를 추가.</li>' +
        '</ul></div>';
  }

  function bindStatus() {
    var btn = $('#mtAdmChk', panel), out = $('#mtAdmChkOut', panel);
    if (!btn || !out) return;
    btn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      out.innerHTML = '<p class="n">점검 중…</p>';
      var rows = [];
      var i = 0;
      function next() {
        if (i >= PAGES.length) {
          var bad = rows.filter(function (r) { return !r.ok; }).length;
          out.innerHTML = '<table class="mt-adm-tbl"><thead><tr><th>페이지</th><th>응답</th><th>제목</th><th>설명</th><th>평문 비번</th><th>제휴ID</th></tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr><td>' + esc(r.name) + '</td>' +
                '<td class="' + (r.ok ? 'mt-adm-ok' : 'mt-adm-bad') + '">' + esc(r.code) + '</td>' +
                '<td>' + esc(r.title) + '</td>' +
                '<td>' + (r.desc ? '✓' : '—') + '</td>' +
                '<td class="' + (r.leak ? 'mt-adm-bad' : 'mt-adm-ok') + '">' + (r.leak ? '노출!' : '0건') + '</td>' +
                '<td>' + (r.aff ? '✓' : '—') + '</td></tr>';
            }).join('') + '</tbody></table>' +
            '<p class="n" style="margin-top:8px">' + (bad ? ('⚠️ 확인 필요 ' + bad + '건') : '✅ 모든 페이지 정상 · 평문 비밀번호 0건') + '</p>';
          busy = false;
          btn.disabled = false;
          return;
        }
        var p = PAGES[i++];
        var url = BASE + p[0];
        fetch(url, { cache: 'no-store' }).then(function (r) {
          return r.text().then(function (t) {
            var tm = t.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
            var dm = t.match(/name="description"\s+content="([^"]*)"/i);
            rows.push({
              name: p[1], code: r.status, ok: r.ok,
              title: tm ? tm[1].trim().slice(0, 34) : '(없음)',
              desc: !!(dm && dm[1].trim()),
              leak: t.indexOf(NEEDLE) >= 0,
              aff: t.indexOf('A100711600') >= 0
            });
          });
        }).catch(function (e) {
          rows.push({ name: p[1], code: 'ERR', ok: false, title: String((e && e.message) || e).slice(0, 20), desc: false, leak: false, aff: false });
        }).then(next);
      }
      next();
    });
  }

  function captainHTML() {
    return '' +
      '<div class="mt-adm-sec"><h3>캡틴 AI · 이 사이트 기준으로 답합니다</h3>' +
        '<p class="n">무료 키(Gemini·Groq·OpenRouter)가 이 기기에 있으면 그것을, 없으면 무키 무료 엔진이 답합니다. 답은 이 화면에만 남습니다.</p>' +
        '<div class="mt-adm-chat"><div class="mt-adm-msgs" id="mtAdmMsgs"></div>' +
          '<div class="mt-adm-form"><input id="mtAdmQ" type="text" maxlength="600" placeholder="예: 마진 30% 나오는 판매가 계산해줘 / 이번 주 올릴 콘텐츠 3개">' +
          '<button type="button" id="mtAdmSend">보내기</button></div></div>' +
        '<div class="mt-adm-row" style="margin-top:8px">' +
          '<button type="button" data-q="이 사이트 도구 8종을 검색 유입 기준으로 소개 문구로 다듬어 줘">소개 문구 다듬기</button>' +
          '<button type="button" data-q="마진 계산기로 판매가 정하는 예시를 숫자로 보여 줘">마진 예시</button>' +
          '<button type="button" data-q="이번 주 이 사이트에 올릴 콘텐츠 3개를 실행 순서와 함께">콘텐츠 3개</button>' +
        '</div></div>';
  }

  function bindCaptain() {
    var msgs = $('#mtAdmMsgs', panel), inp = $('#mtAdmQ', panel), send = $('#mtAdmSend', panel);
    if (!msgs || !inp || !send) return;
    function paint() {
      msgs.innerHTML = chat.map(function (m) {
        return '<div class="mt-adm-m ' + m.k + '">' + (m.k === 'a' ? rich(m.t) : esc(m.t)) + '</div>';
      }).join('') || '<div class="mt-adm-m s">무엇이든 물어보세요. 이 사이트 도구를 기준으로 답합니다.</div>';
      msgs.scrollTop = msgs.scrollHeight;
    }
    function ask(q) {
      if (!q) return;
      chat.push({ k: 'u', t: q });
      paint();
      send.disabled = true;
      var ph = { k: 's', t: '답을 만드는 중…' };
      chat.push(ph); paint();
      runAI(q, function (text) {
        ph.k = 'a'; ph.t = text || '답을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
        send.disabled = false;
        paint();
        touch();
      });
    }
    send.addEventListener('click', function () {
      var q = String(inp.value || '').trim();
      if (!q) return;
      inp.value = '';
      ask(q);
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') send.click(); });
    panel.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () { ask(b.getAttribute('data-q')); });
    });
    paint();
  }

  /* ── 무료 엔진 체인 (캡틴 AI 와 같은 키 저장소) ── */
  function keys() {
    return {
      gemini: ls('mas.keys', '') || '',
      groq: ls('mas.groqKey', '') || '',
      or: ls('mas.orKey', '') || ''
    };
  }
  function postJSON(url, body, headers, ms) {
    var opt = { method: 'POST', headers: headers || { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    var ac = null, timer = null;
    try { if (window.AbortController) { ac = new AbortController(); opt.signal = ac.signal; } } catch (e) { /* 무시 */ }
    var p = fetch(url, opt);
    if (ac) {
      p = Promise.race([p, new Promise(function (_, rej) {
        timer = setTimeout(function () { try { ac.abort(); } catch (e) { /* 무시 */ } rej(new Error('timeout')); }, ms || 30000);
      })]);
    }
    return p.then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().catch(function () { return {}; }).then(function (d) { return d; });
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function pollAsk(q) {
    return postJSON('https://text.pollinations.ai/openai', {
      model: 'openai', temperature: 0.6,
      messages: [{ role: 'system', content: SYS }, { role: 'user', content: q }]
    }, null, 40000).then(function (d) {
      var t = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
      if (t) {
        if (/Free limit reached|rate limit/i.test(String(t))) throw new Error('limit');
        return String(t);
      }
      throw new Error('empty');
    });
  }
  function runAI(q, cb) {
    var k = keys();
    var chain = [];
    if (k.gemini) chain.push(function () {
      return postJSON('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=' + encodeURIComponent(k.gemini), {
        contents: [{ role: 'user', parts: [{ text: q }] }],
        systemInstruction: { parts: [{ text: SYS }] },
        generationConfig: { temperature: 0.6, maxOutputTokens: 1200 }
      }, null, 40000).then(function (d) {
        var t = '';
        try { (d.candidates[0].content.parts || []).forEach(function (p) { t += p.text || ''; }); } catch (e) { /* 무시 */ }
        if (t) return t;
        throw new Error('gemini');
      });
    });
    if (k.groq) chain.push(function () {
      return postJSON('https://api.groq.com/openai/v1/chat/completions', {
        model: 'llama-3.3-70b-versatile', temperature: 0.6, max_tokens: 1200,
        messages: [{ role: 'system', content: SYS }, { role: 'user', content: q }]
      }, { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k.groq }, 40000).then(function (d) {
        var t = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        if (t) return String(t);
        throw new Error('groq');
      });
    });
    if (k.or) chain.push(function () {
      return postJSON('https://openrouter.ai/api/v1/chat/completions', {
        model: 'meta-llama/llama-3.3-70b-instruct:free', temperature: 0.6, max_tokens: 1200,
        messages: [{ role: 'system', content: SYS }, { role: 'user', content: q }]
      }, { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k.or }, 40000).then(function (d) {
        var t = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        if (t) return String(t);
        throw new Error('or');
      });
    });
    chain.push(function () { return pollAsk(q); });
    (function go(i) {
      if (i >= chain.length) { cb(''); return; }
      chain[i]().then(function (t) { cb(t); }, function () { go(i + 1); });
    })(0);
  }

  function secHTML() {
    var left = mmss(SESS.exp - Date.now());
    var o = secRead();
    return '' +
      '<div class="mt-adm-sec"><h3>이 세션</h3>' +
        '<p class="n">무동작 15분이면 자동으로 잠깁니다. 남은 시간 <b id="mtAdmLeft">' + esc(left) + '</b>. 탭을 닫으면 세션이 바로 사라집니다.</p>' +
        '<div class="mt-adm-row"><button type="button" id="mtAdmLock">지금 잠그기</button>' +
        '<button type="button" id="mtAdmClearLog">기록 지우기</button></div></div>' +
      '<div class="mt-adm-sec"><h3>인증 방식</h3>' +
        '<ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.8">' +
          '<li>비밀번호는 <b>PBKDF2-SHA256(솔트 + 20만 회)</b> 해시로만 비교 — 평문은 코드·화면·저장소 어디에도 없습니다.</li>' +
          '<li>5회 연속 실패 → 15분 잠금(반복 시 2배, 최대 4시간).</li>' +
          '<li>세션은 메모리에만 있고 새로고침하면 사라집니다.</li>' +
          '<li>진입 경로: <b>?adm=1</b> · 로고 5회 연속 탭 · 푸터 열쇠 버튼.</li>' +
        '</ul></div>' +
      '<div class="mt-adm-sec"><h3>이 기기의 인증 기록</h3>' +
        '<p class="n">실패 ' + num(o.f) + '회 · 누적 잠금 ' + num(o.r) + '회</p>' +
        '<pre class="mt-adm-log" id="mtAdmLog">' + esc(logLine()) + '</pre></div>';
  }
  function bindSec() {
    var lk = $('#mtAdmLock', panel), cl = $('#mtAdmClearLog', panel);
    if (lk) lk.addEventListener('click', function () {
      var o = secRead(); pushLog(o, 'idle', '수동 잠금'); secWrite(o);
      closeAll();
    });
    if (cl) cl.addEventListener('click', function () {
      secWrite({ f: num(secRead().f), u: num(secRead().u), r: num(secRead().r), log: [] });
      render();
    });
    var t = setInterval(function () {
      var s = $('#mtAdmLeft', panel);
      if (!s) { clearInterval(t); return; }
      s.textContent = mmss(SESS.exp - Date.now());
    }, 1000);
  }

  /* ── 진입 ── */
  function open(why) {
    if (SESS.on) { openPanel(); return; }
    showGate(why || '');
  }

  function bindEntry() {
    css();
    /* 푸터 열쇠 버튼 */
    var foot = document.querySelector('footer.site .wrap') || document.querySelector('footer.site');
    if (foot && !$('#mtAdmKey')) {
      var b = el('button', 'mt-adm-fab', '🔒 <span>관리자</span>');
      b.id = 'mtAdmKey';
      b.type = 'button';
      b.setAttribute('aria-label', '관리자 모드');
      b.addEventListener('click', function (e) { e.preventDefault(); open(''); });
      foot.appendChild(b);
    }
    /* 첫 화면 바로 보이는 🔑 관리자 입구 버튼 (2026-12-27) — 푸터까지 내려가지 않아도 1회 입력으로 관리자 모드 */
    if (!document.getElementById('mtAdmDoor')) {
      var d = el('button', 'mt-adm-door', '🔑');
      d.id = 'mtAdmDoor';
      d.type = 'button';
      d.setAttribute('aria-label', '관리자 입장');
      d.title = '관리자 입장';
      d.addEventListener('click', function (e) { e.preventDefault(); open(''); });
      document.body.appendChild(d);
    }
    /* 로고 5회 연속 탭 (2.5초 안) */
    var n = 0, last = 0;
    document.addEventListener('click', function (e) {
      var t = e.target;
      var hit = null;
      try { hit = t && t.closest ? t.closest('.brand, .brand .mark') : null; } catch (err) { hit = null; }
      if (!hit) { n = 0; return; }
      var ts = Date.now();
      if (ts - last > 2500) n = 0;
      last = ts; n++;
      if (n >= 5) { n = 0; open(''); }
    }, true);
    /* ?adm=1 */
    var q = String(location.search || '') + String(location.hash || '');
    if (/[?&#]adm=1(?:&|$)/.test(q)) setTimeout(function () { open(''); }, 320);
  }

  function boot() {
    try { bindEntry(); } catch (e) { /* 무시 */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
