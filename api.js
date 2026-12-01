/* =====================================================================
 * 응모 화면 ↔ 서버 통신 모듈
 *  - GitHub Pages: window.FCD_API_URL(Apps Script 웹 앱 /exec 주소)로 fetch POST
 *  - 로컬 테스트:  같은 서버의 'api' 주소로 fetch POST
 *  - 예전 Apps Script 화면(gas/Index.html): google.script.run 사용
 *
 * 요청:  { action, payload }            (Content-Type: text/plain → 사전 요청(OPTIONS) 없음)
 * 응답:  { ok: true, ... } | { ok: false, error: '안내 문구', code: 'CODE' }
 * 실패하면 Promise가 { ok:false, error, code } 형태로 reject 됩니다.
 * ===================================================================== */
var FCDApi = (function () {
  'use strict';
  var TIMEOUT_MS = { upload: 180000, submit: 180000 };
  var DEFAULT_TIMEOUT_MS = 45000;
  /* 데이터가 바뀌지 않는 요청만 연결 실패 시 한 번 더 시도 */
  var RETRY_ONCE = { start: true, verify: true, load: true };

  function err(code, msg) { return { ok: false, code: code, error: msg }; }
  function useGas() { return !window.FCD_API_URL && window.google && google.script && google.script.run; }

  function viaGas(action, payload) {
    return new Promise(function (res, rej) {
      google.script.run.withSuccessHandler(res).withFailureHandler(function (e) {
        rej(err('NETWORK', (e && e.message) || '연결에 문제가 생겼어요.'));
      }).api({ action: action, payload: payload });
    });
  }

  function viaFetch(action, payload) {
    var url = window.FCD_API_URL || 'api';
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS[action] || DEFAULT_TIMEOUT_MS) : null;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: action, payload: payload }),
      credentials: 'omit',      // Google 로그인 여부와 관계없이 같은 결과(익명 요청)
      cache: 'no-store',
      redirect: 'follow',       // Apps Script는 302로 결과 주소를 돌려줌
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.text().then(function (text) {
        var body = null;
        try { body = JSON.parse(text); } catch (e) {}
        if (!body || typeof body !== 'object') {
          throw err('BAD_RESPONSE', r.ok
            ? '서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.'
            : '서버에 문제가 생겼어요. (HTTP ' + r.status + ') 잠시 후 다시 시도해 주세요.');
        }
        return body;
      });
    }, function (e) {
      if (e && e.name === 'AbortError') throw err('TIMEOUT', '서버 응답이 늦어지고 있어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
      if (navigator.onLine === false) throw err('OFFLINE', '인터넷 연결이 끊겼어요. 연결을 확인하고 다시 시도해 주세요.');
      throw err('NETWORK', '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
    }).then(function (body) {
      if (timer) clearTimeout(timer);
      return body;
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  function once(action, payload) {
    return (useGas() ? viaGas(action, payload) : viaFetch(action, payload)).then(function (r) {
      if (!r || r.ok !== true) throw (r && r.error) ? r : err('SERVER', '처리 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
      return r;
    });
  }

  function call(action, payload) {
    payload = payload || {};
    return once(action, payload).catch(function (e) {
      var netFail = e && (e.code === 'NETWORK' || e.code === 'TIMEOUT');
      if (netFail && RETRY_ONCE[action]) {
        return new Promise(function (res) { setTimeout(res, 1200); }).then(function () { return once(action, payload); });
      }
      throw e;
    });
  }

  /* 제출 1건을 구분하는 번호. 같은 번호로 다시 보내면 서버가 중복 저장하지 않음 */
  function newRequestId() {
    var a = '';
    if (window.crypto && crypto.getRandomValues) {
      var b = new Uint8Array(16); crypto.getRandomValues(b);
      for (var i = 0; i < b.length; i++) a += ('0' + b[i].toString(16)).slice(-2);
    } else {
      for (var j = 0; j < 4; j++) a += Math.random().toString(16).slice(2, 10);
    }
    return a;
  }

  return { call: call, newRequestId: newRequestId };
})();
