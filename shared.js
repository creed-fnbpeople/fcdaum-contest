/* =====================================================================
 * FC다움 활용사례 콘테스트 — 공통 설정 · 검증 · 문서/메일 템플릿
 * 브라우저(응모 화면), 로컬 테스트 서버(Node), Google Apps Script에서
 * 같은 파일을 그대로 씁니다. (Apps Script에는 Shared.gs로 복사됨)
 * ===================================================================== */
var FCD = (function () {
  var C = {
    title: 'FC다움 활용사례 콘테스트',
    deadline: '2027-01-12T00:00:00+09:00', // 1.11(월) 23:59까지 접수 (12일 0시 정각에 마감). 2026-12-22 연장(원래 12.21)
    deadlineLabel: '1.11(월) 23:59',
    announceLabel: '1.15(금)',
    retentionLabel: '2027년 2월 28일',
    maxFiles: 30,
    maxFileMB: 10,
    maxTotalMB: 40,
    maxText: 3000,
    exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'heic', 'heif', 'pdf'],
    categories: {
      A: {
        code: 'A', key: 'ai', tag: '부문 1', name: 'AI 업무 개선 아이디어', fileLabel: 'AI업무개선아이디어',
        badge: '아이디어 단계도 응모 가능',
        desc: 'AI를 활용해 브랜드 업무를 개선하는 제안 또는 적용 사례',
        questions: [
          { id: 'q1', label: '평소 어떤 업무가 불편하여 AI를 활용하기로 하였나요?',
            ph: '예) 매주 들어오는 매장 문의를 사람이 하나씩 분류하느라 반나절이 걸렸어요.' },
          { id: 'q2', label: '어떤 방법으로 업무를 해결하셨나요? / 할 예정인가요?',
            ph: '예) 문의 내역을 AI에게 주고 유형별로 분류한 뒤 FAQ 초안을 만들게 했어요.' },
          { id: 'q3', label: '어떤 순서로 AI를 활용하셨나요?',
            help: '나만의 프롬프트가 있다면 간단하게 공유해 주셔도 됩니다.',
            ph: '1. 문의 내역을 엑셀로 내려받아요\n2. AI에게 붙여 넣고 이렇게 요청해요: "…"\n3. 담당자가 결과를 검토해요', files: true },
          { id: 'q4', label: '무엇이 달라졌나요? / 달라질 것을 기대하나요?',
            ph: '예) 분류 시간이 반나절에서 30분으로 줄었어요. (아이디어라면 기대 효과와 확인 방법)' }
        ]
      },
      B: {
        code: 'B', key: 'fc', tag: '부문 2', name: 'FC다움 실전 활용 사례', fileLabel: 'FC다움실전활용사례',
        badge: '실제 적용한 사례', target: 'FC다움 이용 브랜드 대상',
        desc: 'FC다움 기능을 실제 업무에 적용해 시간, 누락, 확인 절차 등을 개선한 사례',
        questions: [
          { id: 'q1', label: 'FC다움의 어떤 기능을 이용하셨나요?',
            ph: '예) 스마트공지 설문, 업무·프로젝트' },
          { id: 'q2', label: '어떤 방법 및 순서로 업무를 진행하셨나요?',
            ph: '1. 스마트공지로 설문을 보내요\n2. 응답 현황에서 미응답 매장을 확인해요\n3. …' },
          { id: 'q3', label: '결과물을 공유해 주세요.',
            help: '화면 캡처나 결과 자료를 아래 첨부 파일에 올리거나, 글로 설명해 주세요. 둘 중 하나만 있어도 돼요.',
            ph: '결과물에 대한 설명 (선택)', files: true, textOptional: true },
          { id: 'q4', label: '해당 기능을 활용하신 이후 무엇이 달라졌나요?',
            ph: '예) 미응답 매장 확인이 하루에서 10분으로 줄었어요.' }
        ]
      }
    },
    consents: {
      privacy: {
        title: '개인정보 수집·이용 동의', required: true,
        rows: [
          ['수집 항목', '이메일, 브랜드명, 담당자명, 연락처, 응모 내용과 첨부 파일'],
          ['이용 목적', '응모 접수와 수정 링크 발송, 심사, 수상 안내 연락과 경품 지급, FC다움 어워즈 시상'],
          ['보유 기간', '행사 종료 후 2027년 2월 28일까지 보관하고 지체 없이 파기합니다.'],
          ['동의 거부', '동의하지 않을 수 있으나, 동의하지 않으면 응모할 수 없습니다.']
        ]
      },
      disclose: { title: '수상 시 브랜드명·수상자 이름 공개', required: false },
      awards: {
        title: '수상 시 FC다움 어워즈 소개 협조', required: false,
        note: '수상 시 FC다움 어워즈 소개 협조를 위해 별도 연락드리겠습니다.<br>현장 참석 또는 소개 자료를 제작합니다.'
      }
    }
  };

  function trim(v) { return String(v == null ? '' : v).replace(/^\s+|\s+$/g, ''); }
  function digits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function extOf(name) { var m = /\.([^.]+)$/.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; }
  function mimeOf(ext) {
    return ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
      bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf' })[ext] || 'application/octet-stream';
  }
  function isImageExt(ext) { return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'].indexOf(ext) >= 0; }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trim(v)) && trim(v).length <= 120; }

  function fmtPhone(v) {
    var d = digits(v).slice(0, 11);
    if (d.indexOf('02') === 0) {
      if (d.length <= 2) return d;
      if (d.length <= 5) return d.slice(0, 2) + '-' + d.slice(2);
      if (d.length <= 9) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
      return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6, 10);
    }
    if (d.length <= 3) return d;
    if (d.length <= 6) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function isPhone(v) { var d = digits(v); return d.charAt(0) === '0' && d.length >= 9 && d.length <= 11; }

  function isClosed(now) { return (now || new Date()).getTime() >= new Date(C.deadline).getTime(); }

  /* 2026-12-03 14:05 (KST) */
  function fmtKST(d) {
    var t = new Date(new Date(d).getTime() + 9 * 3600000).toISOString();
    return t.slice(0, 10) + ' ' + t.slice(11, 16);
  }

  /* 입력값 정리: 허용된 필드만 남기고 길이를 자른다 */
  function clean(cat, d) {
    d = d || {}; var a = d.answers || {}; var c = d.consents || {};
    var out = {
      brand: trim(d.brand).slice(0, 50),
      name: trim(d.name).slice(0, 30),
      phone: fmtPhone(d.phone),
      answers: {},
      consents: {
        privacy: c.privacy === true,
        disclose: c.disclose === true ? true : (c.disclose === false ? false : null),
        publish: (c.publish === 'anon' || c.publish === 'brand' || c.publish === 'none') ? c.publish : null,
        awards: c.awards === true ? true : (c.awards === false ? false : null)
      }
    };
    var cc = C.categories[cat];
    if (cc) cc.questions.forEach(function (q) { out.answers[q.id] = String(a[q.id] == null ? '' : a[q.id]).replace(/\r\n/g, '\n').slice(0, C.maxText); });
    return out;
  }

  /* 오류가 없으면 빈 객체 */
  function validate(cat, d, fileCount) {
    var e = {}; var cc = C.categories[cat];
    if (!cc) { e._ = '응모 부문을 선택해 주세요.'; return e; }
    d = d || {}; var a = d.answers || {};
    if (!trim(d.brand)) e.brand = '브랜드명을 입력해 주세요.';
    if (!trim(d.name)) e.name = '담당자명을 입력해 주세요.';
    if (!isPhone(d.phone)) e.phone = '연락받으실 연락처를 정확히 입력해 주세요.';
    cc.questions.forEach(function (q) {
      var v = trim(a[q.id]);
      if (v.length > C.maxText) e[q.id] = C.maxText.toLocaleString() + '자 이내로 작성해 주세요.';
      else if (!v) {
        if (q.textOptional) { if (!fileCount) e[q.id] = '결과물을 첨부하거나 내용을 적어 주세요.'; }
        else e[q.id] = '내용을 입력해 주세요.';
      }
    });
    if (fileCount > C.maxFiles) e.files = '첨부 파일은 최대 ' + C.maxFiles + '개까지 올릴 수 있어요.';
    if (!(d.consents && d.consents.privacy === true)) e.privacy = '개인정보 수집·이용에 동의해야 응모할 수 있어요.';
    return e;
  }

  function consentText(key, v) {
    if (key === 'privacy') return v ? '동의' : '미동의';
    if (key === 'awards') return v === true ? '확인함' : '미확인';
    if (key === 'publish') return v === 'anon' ? '익명 게시' : v === 'brand' ? '브랜드명 표기 게시' : v === 'none' ? '게시를 원하지 않음' : '선택 안 함';
    return v === true ? '동의' : v === false ? '동의하지 않음' : '선택 안 함';
  }

  function safeName(s, max) {
    return trim(s).replace(/[\\/:*?"<>|\x00-\x1f]/g, '').replace(/\s+/g, '').slice(0, max || 30) || '이름없음';
  }
  function zipName(entryNo, cat, brand) {
    return entryNo + '_' + safeName(brand, 24) + '_' + C.categories[cat].fileLabel + '.zip';
  }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  /* ZIP 안의 첨부 파일 이름 */
  function zipFileName(i, name) {
    var ext = extOf(name); var base = String(name).replace(/\.[^.]+$/, '');
    return pad(i + 1, 2) + '_' + safeName(base, 40) + (ext ? '.' + ext : '');
  }

  /* ZIP에 함께 넣는 응모서(HTML). 연락처·이메일은 넣지 않는다(관리자 시트에만 보관). */
  function entryDocHtml(e) {
    var cc = C.categories[e.cat]; var d = e.data; var files = e.files || [];
    var qa = cc.questions.map(function (q, i) {
      var body = trim(d.answers[q.id]) ? '<div class="ans">' + esc(d.answers[q.id]) + '</div>' : '<div class="ans empty">(작성 안 함)</div>';
      var att = '';
      if (q.files && files.length) {
        att = '<div class="att">' + files.map(function (f, j) {
          var zn = zipFileName(j, f.name);
          return isImageExt(extOf(zn))
            ? '<figure><a href="' + esc(zn) + '"><img src="' + esc(zn) + '" alt=""></a><figcaption>' + esc(zn) + '</figcaption></figure>'
            : '<figure class="doc"><a href="' + esc(zn) + '">' + esc(zn) + '</a></figure>';
        }).join('') + '</div>';
      }
      return '<section class="q"><h3><span>Q' + (i + 1) + '</span>' + esc(q.label) + '</h3>' + body + att + '</section>';
    }).join('');
    var cs = d.consents;
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(e.entryNo) + ' 응모서</title><style>' +
      'body{margin:0;background:#F4EFE4;font-family:Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#13222C;line-height:1.65;word-break:keep-all}' +
      '.wrap{max-width:820px;margin:0 auto;padding:36px 20px 60px}' +
      'header{background:#001C29;color:#FFF6E5;border-radius:18px;padding:28px 30px}' +
      'header small{color:#E2B24A;font-weight:700;letter-spacing:.2em;font-size:12px}' +
      'header h1{margin:6px 0 0;font-size:26px}header p{margin:6px 0 0;color:rgba(255,246,229,.75);font-size:14px}' +
      'table{width:100%;border-collapse:collapse;margin-top:18px;background:#fff;border-radius:14px;overflow:hidden}' +
      'th,td{text-align:left;padding:11px 16px;border-bottom:1px solid #EEE6D6;font-size:14.5px;vertical-align:top}th{width:150px;color:#6B5A3A;background:#FBF7EE;font-weight:700}' +
      '.q{background:#fff;border-radius:14px;padding:20px 22px;margin-top:14px}.q h3{margin:0;font-size:16.5px}' +
      '.q h3 span{display:inline-block;color:#B07F1E;font-family:Georgia,serif;font-weight:900;margin-right:8px}' +
      '.ans{white-space:pre-wrap;margin-top:10px;font-size:15px}.ans.empty{color:#999}' +
      '.att{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-top:14px}' +
      'figure{margin:0;border:1px solid #EEE6D6;border-radius:10px;overflow:hidden;background:#FBF7EE}figure img{display:block;width:100%;height:130px;object-fit:cover}' +
      'figcaption{font-size:12px;padding:6px 8px;color:#555;word-break:break-all}figure.doc{padding:14px;font-size:13px;word-break:break-all}' +
      'h2{font-size:15px;margin:28px 0 0;color:#6B5A3A}.foot{font-size:12px;color:#888;margin-top:26px}' +
      '</style></head><body><div class="wrap">' +
      '<header><small>2026 FC다움 활용사례 콘테스트</small><h1>' + esc(e.entryNo) + ' · ' + esc(cc.name) + '</h1>' +
      '<p>최초 접수 ' + esc(fmtKST(e.createdAt)) + (e.editCount ? ' · 최종 수정 ' + esc(fmtKST(e.updatedAt)) + ' (수정 ' + e.editCount + '회)' : '') + '</p></header>' +
      '<table><tr><th>브랜드명</th><td>' + esc(d.brand) + '</td></tr><tr><th>담당자명</th><td>' + esc(d.name) + '</td></tr>' +
      '<tr><th>첨부 파일</th><td>' + files.length + '개</td></tr></table>' +
      qa +
      '<h2>동의 내역</h2><table>' +
      '<tr><th>개인정보 수집·이용</th><td>' + consentText('privacy', cs.privacy) + '</td></tr>' +
      '<tr><th>브랜드명·이름 공개</th><td>' + consentText('disclose', cs.disclose) + '</td></tr>' +
      '<tr><th>어워즈 소개 협조</th><td>' + consentText('awards', cs.awards) + '</td></tr></table>' +
      '<p class="foot">연락처와 이메일은 관리자 전용 시트에만 보관합니다.</p>' +
      '</div></body></html>';
  }

  /* 안내 메일. kind: submit | update | link */
  function mailSubject(kind, entryNo) {
    if (kind === 'link') return '[FC다움 콘테스트] 응모 내용 수정 링크를 보내드립니다';
    if (kind === 'update') return '[FC다움 콘테스트] 응모 내용이 수정되었습니다';
    return '[FC다움 콘테스트] 정상적으로 응모되었습니다';
  }
  function mailHtml(o) {
    var gold = '#E2B24A', ivory = '#FFF6E5', navy = '#001C29', card = '#06283A';
    var head = o.kind === 'link' ? '응모 내용 수정 링크' : o.kind === 'update' ? '응모 내용이 수정되었습니다' : '정상적으로 응모되었습니다';
    var lead = o.kind === 'link'
      ? '요청하신 수정 링크를 보내드립니다. 아래 버튼을 누르면 응모 내용을 확인하고 수정할 수 있어요.'
      : esc(o.name) + '님, 우리 브랜드의 마법 같은 이야기를 들려주셔서 고맙습니다.' + (o.kind === 'update' ? '<br>수정하신 내용으로 다시 저장했어요.' : '');
    var rows = (o.entries || []).map(function (en) {
      return '<tr><td style="padding:14px 18px;border-top:1px solid rgba(226,178,74,.22)">' +
        '<div style="font-size:13px;color:' + gold + ';font-weight:700;letter-spacing:.08em">' + esc(en.catName) + '</div>' +
        '<div style="font-size:16px;color:' + ivory + ';font-weight:700;margin-top:4px">' + esc(en.brand) + '</div>' +
        '<div style="font-size:13px;color:rgba(255,246,229,.65);margin-top:4px">' + (en.updated ? '최종 수정 ' : '접수 ') + esc(fmtKST(en.at)) + ' · 첨부 ' + en.fileCount + '개</div>' +
        '</td></tr>';
    }).join('');
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
      '<body style="margin:0;padding:0;background:' + navy + '">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + navy + ';font-family:Pretendard,\'Malgun Gothic\',\'Apple SD Gothic Neo\',sans-serif">' +
      '<tr><td align="center" style="padding:36px 14px">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">' +
      '<tr><td align="center" style="padding-bottom:22px;color:' + gold + ';font-size:12px;font-weight:700;letter-spacing:.3em">✦ 2026 FCDAUM CONTEST ✦</td></tr>' +
      '<tr><td style="background:' + card + ';border:1px solid rgba(226,178,74,.45);border-radius:18px;padding:34px 28px">' +
      '<div style="font-size:13px;color:' + gold + ';font-weight:700">FC다움 활용사례 콘테스트</div>' +
      '<div style="font-family:\'Noto Serif KR\',\'Nanum Myeongjo\',Batang,serif;font-size:26px;font-weight:900;color:' + ivory + ';margin-top:8px;line-height:1.35">' + head + '</div>' +
      '<div style="font-size:15px;color:rgba(255,246,229,.8);margin-top:14px;line-height:1.7">' + lead + '</div>' +
      (rows ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;background:rgba(0,28,41,.6);border-radius:12px;border:1px solid rgba(226,178,74,.22)">' + rows + '</table>' : '') +
      '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px auto 0"><tr><td align="center" style="border-radius:12px;background:#FFD62E">' +
      '<a href="' + esc(o.editUrl) + '" style="display:inline-block;padding:16px 38px;font-size:17px;font-weight:800;color:#14212B;text-decoration:none">응모 내용 수정하기</a></td></tr></table>' +
      '<div style="font-size:13px;color:rgba(255,246,229,.6);margin-top:18px;line-height:1.7;text-align:center">' +
      '접수 마감 ' + C.deadlineLabel + ' 전까지 이 버튼으로 몇 번이든 수정할 수 있어요.<br>본인 전용 링크이니 다른 사람에게 전달하지 마세요.</div>' +
      '</td></tr>' +
      '<tr><td style="padding:22px 8px 0;font-size:13px;color:rgba(255,246,229,.55);line-height:1.7;text-align:center">' +
      '수상작 발표는 ' + C.announceLabel + '에 공개됩니다.<br>' +
      '이 메일은 응모 시 입력하신 주소로 발송된 발신 전용 메일입니다.</td></tr>' +
      '</table></td></tr></table></body></html>';
  }

  /* 파일 앞부분으로 형식 확인 (bytes: 0~255 정수 배열) */
  function magicOk(b, ext) {
    function at(i) { return b[i] & 0xff; }
    function str(i, n) { var s = ''; for (var k = 0; k < n; k++) s += String.fromCharCode(at(i + k)); return s; }
    if (!b || b.length < 12) return false;
    if (ext === 'png') return at(0) === 0x89 && str(1, 3) === 'PNG';
    if (ext === 'jpg' || ext === 'jpeg') return at(0) === 0xff && at(1) === 0xd8;
    if (ext === 'gif') return str(0, 4) === 'GIF8';
    if (ext === 'webp') return str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP';
    if (ext === 'bmp') return str(0, 2) === 'BM';
    if (ext === 'heic' || ext === 'heif') return str(4, 4) === 'ftyp';
    if (ext === 'pdf') return str(0, 5) === '%PDF-';
    return false;
  }

  return {
    C: C, trim: trim, esc: esc, extOf: extOf, mimeOf: mimeOf, isImageExt: isImageExt, isEmail: isEmail,
    fmtPhone: fmtPhone, isPhone: isPhone, isClosed: isClosed, fmtKST: fmtKST, clean: clean, validate: validate,
    consentText: consentText, zipName: zipName, zipFileName: zipFileName, entryDocHtml: entryDocHtml,
    mailSubject: mailSubject, mailHtml: mailHtml, magicOk: magicOk, pad: pad
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FCD;
