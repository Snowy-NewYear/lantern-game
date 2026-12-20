// 쪽지 글 거르기: (1) 욕설·비속어 (2) 개인정보(전화번호·이메일·주민번호·계좌·주소·SNS 아이디·링크)
// - 쓰는 사람: 걸리면 [풍등 만들기]·날리기를 막고 이유를 알려 준다 (checkText)
// - 다른 사람 풍등: 서버에서 받은 글은 걸린 부분을 ○로 가린다 (maskText)
// 띄어쓰기·특수문자·숫자를 끼워 넣어 피하는 것(시 발, 시1발, ㅅ.ㅂ)도 잡는다.

// 욕설·비속어 (붙여 쓴 모양 기준, 소문자)
const BAD = [
  // 한국어
  '시발', '씨발', '씨빨', '시빨', '씨바', '시바', '씹새', '씹창', '씹년', '씹할', '씹덕', '씨팔', '시팔', 'ㅅㅂ', 'ㅆㅂ', 'ㅅㅃ', 'ㅆㅃ', '쓰발', '쌍년', '쌍놈',
  '병신', '븅신', '빙신', 'ㅂㅅ', '좆', '존나', '졸라', 'ㅈㄴ', 'ㅈㄹ', '지랄', '염병', '옘병', '썅',
  '개새끼', '개새기', '개색기', '개색끼', '개세끼', '이새끼', '저새끼', '니새끼', '새끼야', '쌔끼', 'ㅅㄲ', '개년', '개놈', '개같', '개소리', '개좆',
  '미친놈', '미친년', '미친새', '미친개', '또라이', '돌아이', '닥쳐', '엿먹', '엿이나',
  '느금마', '니애미', '니애비', '느그애미', '애미없', '애비없', '엠창', '앰창', 'ㄴㄱㅁ', '패드립',
  '창녀', '걸레년', '보지털', '자지털', '섹스', '야동', '딸딸이', '좆밥', '등신', '머저리', '찐따', '한남충', '김치녀', '맘충', '틀딱',
  '뒈져', '뒤져라', '죽여버', '자살해', '디져',
  // 영어
  'fuck', 'fuk', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cunt', 'nigger', 'nigga', 'motherfucker', 'wtf', 'stfu',
];
// 욕설이 들어 있지만 괜찮은 말
const OK_WORDS = ['시발점', '시발역', '시바견', '시바이누', '시바스'];

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

/** 거르기용으로 붙여 쓴 글: 소문자, 띄어쓰기·기호 빼기, 한글 사이에 낀 숫자도 빼기 */
function squash(text) {
  const s = String(text || '').toLowerCase();
  let out = '';
  const map = []; // out의 각 글자가 원래 글의 몇 번째인지 (가리기용)
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[\s.,·~!?\-_=+*/\\|'"`^()[\]{}<>:;@#$%&]/.test(ch)) continue;
    if (/[0-9]/.test(ch)) {
      // 한글 사이에 끼운 숫자(시1발)는 빼고, 나머지 숫자는 둔다
      const prev = out[out.length - 1];
      const next = s.slice(i + 1).match(/[^\s0-9.,·~!?\-_]/)?.[0];
      if (prev && next && HANGUL.test(prev) && HANGUL.test(next)) continue;
    }
    out += ch;
    map.push(i);
  }
  return { out, map };
}

function findBad(text) {
  const { out, map } = squash(text);
  const hits = [];
  for (const w of BAD) {
    let at = out.indexOf(w);
    while (at >= 0) {
      const okHere = OK_WORDS.some((ok) => {
        const k = ok.indexOf(w);
        return k >= 0 && out.slice(at - k, at - k + ok.length) === ok;
      });
      if (!okHere) hits.push([map[at], map[at + w.length - 1] + 1, w]);
      at = out.indexOf(w, at + 1);
    }
  }
  return hits;
}

// 개인정보 (원래 글에서 찾는다)
const PRIVACY = [
  { kind: '주민등록번호', re: /\d{6}\s*-\s*[1-8]\d{6}/g },
  { kind: '전화번호', re: /(?:\+?82[\s.-]?)?0\d{1,2}[\s.)-]*\d{3,4}[\s.-]*\d{4}/g },
  { kind: '이메일', re: /[A-Za-z0-9._%+-]+\s*(?:@|＠|\(at\)|골뱅이)\s*[A-Za-z0-9.-]+\s*(?:\.|닷|dot)\s*[A-Za-z]{2,}/gi },
  { kind: '계좌·카드 번호', re: /\d(?:[\s-]*\d){9,}/g }, // 숫자 10자리 이상
  { kind: '링크', re: /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|kr|co\.kr|io|me|ly|gg)\b/gi },
  { kind: 'SNS 아이디', re: /(?:카톡|카카오톡|오픈채팅|오카|인스타|insta|instagram|디엠|dm|텔레|telegram|트위터|twitter|틱톡|tiktok|디코|discord|라인)\s*(?:아이디|id|계정)?\s*[:：]?\s*@?[A-Za-z0-9._]{3,}/gi },
  { kind: 'SNS 아이디', re: /(?:^|\s)@[A-Za-z0-9._]{3,}/g },
  { kind: '주소', re: /[가-힣]+(?:시|도|구|군)\s*[가-힣0-9]+(?:로|길|동|읍|면)\s*\d+(?:[-\s]\d+)?(?:\s*번지)?|\d+\s*동\s*\d+\s*호|[가-힣A-Za-z]+\s*(?:아파트|빌라|오피스텔)\s*\d+/g },
];

function findPrivacy(text) {
  const s = String(text || '');
  const hits = [];
  for (const p of PRIVACY) {
    p.re.lastIndex = 0;
    let m;
    while ((m = p.re.exec(s))) {
      if (!m[0].trim()) {
        p.re.lastIndex++;
        continue;
      }
      const lead = m[0].length - m[0].trimStart().length;
      hits.push([m.index + lead, m.index + m[0].length, p.kind]);
    }
  }
  return hits;
}

/** 쓰는 사람용: { ok, kind: '욕설'|'개인정보', what } */
export function checkText(text) {
  if (findBad(text).length) return { ok: false, kind: '욕설', what: '' };
  const p = findPrivacy(text);
  if (p.length) return { ok: false, kind: '개인정보', what: p[0][2] };
  return { ok: true };
}

/** 쓰는 사람에게 보여 줄 한 줄 */
export function checkMessage(r) {
  if (r.ok) return '';
  if (r.kind === '욕설') return '고운 말로 남겨 주세요. 욕설이나 비속어는 풍등에 적을 수 없어요.';
  return `${r.what} 같은 개인정보는 다른 사람도 볼 수 있어서 적을 수 없어요.`;
}

/** 다른 사람에게 보일 글: 걸린 부분을 ○로 가린다 */
export function maskText(text) {
  const s = String(text || '');
  const hits = [...findBad(s), ...findPrivacy(s)];
  if (!hits.length) return s;
  const chars = [...s];
  // 인덱스는 UTF-16 기준 — 한글·영문·숫자는 한 칸이라 그대로 쓴다
  for (const [a, b] of hits) for (let i = a; i < b && i < chars.length; i++) if (chars[i] !== ' ') chars[i] = '○';
  return chars.join('');
}
