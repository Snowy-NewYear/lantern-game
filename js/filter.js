// 쪽지 글 거르기: (1) 욕설·비속어 (2) 개인정보(전화번호·이메일·주민번호·계좌·주소·SNS 아이디·링크)
// - 쓰는 사람: 걸리면 [풍등 만들기]·날리기를 막고 이유를 알려 준다 (checkText)
// - 다른 사람 풍등: 서버에서 받은 글은 걸린 부분을 ○로 가린다 (maskText)
// 띄어쓰기·특수문자·숫자를 끼워 넣어 피하는 것(시 발, 시1발, ㅅ.ㅂ)도 잡는다.

// 욕설·비속어·음란·혐오 (붙여 쓴 모양 기준, 소문자). 띄어쓰기·기호를 빼고 글 안 어디에 있어도 잡는다
// 2026-12-21 확장: 패드립 · 유행 비하어 · 혐오 · 저주/자해 유도 · 음란 은어 · 성매매 · 불법촬영 · 우회 표기
// ※ 마을(snow-village world/merge/word_filter.js)의 닉네임 검사도 같은 목록을 쓴다. 고칠 때 두 곳을 같이 고칠 것.
const BAD = [
  // ── 기본 욕설
  '시발', '씨발', '씨빨', '시빨', '씨바', '시바', '씹새', '씹창', '씹년', '씹할', '씹덕', '씨팔', '시팔', 'ㅅㅂ', 'ㅆㅂ', 'ㅅㅃ', 'ㅆㅃ', '쓰발', '쌍년', '쌍놈',
  '병신', '븅신', '빙신', 'ㅂㅅ', '좆', '존나', '졸라', 'ㅈㄴ', 'ㅈㄹ', '지랄', '염병', '옘병', '썅',
  '개새끼', '개새기', '개색기', '개색끼', '개세끼', '이새끼', '저새끼', '니새끼', '새끼야', '쌔끼', 'ㅅㄲ', '개년', '개놈', '개같', '개소리', '개좆',
  '미친놈', '미친년', '미친새', '미친개', '또라이', '돌아이', '닥쳐', '엿먹', '엿이나',
  '창녀', '걸레년', '보지털', '자지털', '섹스', '야동', '딸딸이', '좆밥', '등신', '머저리', '찐따', '한남충', '김치녀', '맘충', '틀딱',
  // ── 패드립 (부모·가족 모욕)
  '느금마', '느금', '니애미', '니애비', '느개비', '니엄마', '니아빠', '느그애미', '느그엄마', '느그아빠', '니네엄마', '니네아빠', '니가족',
  '애미뒤짐', '애비뒤짐', '애미없', '애비없', '애미리스', '애비리스', '애미창', '애비충', '호로자식', '호로새끼', '후레자식',
  '엠창', '앰창', '엄창', '앱창', '패드립', 'ㄴㄱㅁ', 'ㄴㄱㅂ', 'ㅇㅁㄷㅈ', 'ㅇㅂㄷㅈ', 'ㄴㅇㅁ', 'ㄴㅇㅂ',
  // ── 조롱·비하 유행어
  '잼민', '잼얘', '연금충', '핑프', '뇌절', '망생이', '앰생', '엠생', '인생망함',
  '와꾸', '빻았', '빻음', '돼지년', '돼지놈', '한남', '한녀', '메갈', '꼴페미', '냄져',
  '저능아', '백치', '뇌없음', '뇌텅텅', '지능순', '조현병자',
  // ── 저주·고인 조롱·자해 유도
  '뒈져', '뒤져라', '뒤짐', '디져', '죽여버', '자살해', '목매라', '재기해', '운지', '노무현조롱', '삼일한',
  // ── 음란 은어·신조어
  'ㅅㅅ', 'ㅅㅅ각', '떡각', '떡감', '원나잇', '모텔각', 'ㅍㅌ', 'ㄲㅈ', 'ㅂㅃ', '19ㄱ', '69각',
  '색스', '섻', '섺', '섿', 'ㅂㅈㅇ', 'ㅈㅈㅇ', 'ㄸㅊㄷ', 'ㅇㅅㄱ', 'ㅍㄹ',
  '젖가슴', '슴가', '엉덩이골', '팬티노출', '노브라', '꼭튀', '도끼자국', '성기노출',   '애널', '항문성교', '쓰리썸', '난교', '에셈', 'ㅂㄷㅅㅇ', '자위', '딜도', '오나홀', '온나홀',
  '후배위', '정상위', '기승위', '69자세', '식스나인', '딥쓰롯', '파이즈리', '풋잡', '핸드잡', '핑거링', '커닐링구스', '림잡', '더블침투',
  '정액', '쿠퍼액', '애액', '보짓물', '젖물', '발정', '발기', '조루', '몽정', '오르가즘', '가버려', '싸버려',
  '육덕', '꼴림', '꼴린', '떡감', '쪼임', '왕가슴', '거유', '빈유', '골반깡패', '엉덩이빵빵', '허벅지품평',
  '섹트', '일탈계', '몸캠', '영통섹', '폰섹', '텔레야동', '품번', '자막야동', '토렌트야동',
  // ── 불법 촬영·착취
  '몰카', '불법촬영', '리벤지포르노', '지인능욕', '아청물', '조건만남', '원조교제', '포르노',
  // ── 성매매·알선
  '오피', '휴게텔', '키스방', '룸빵', '보도방', '출장안마', '건마', '애인대행', '스폰서구함', '페이만남',
  // ── 성기·체위 완곡 표현 (쥬지·뷰지·자궁 류)
  '쥬지', '뷰지', '봊', 'ㅂㅈ', 'ㅂ지', '보ㅈ', 'ㅈ지', '자ㅈ', '보짓', '자짓', '고기몽둥이', '정자방출', '암컷함락', '정자주유', '정자주개', '천연딜도', '아기방채우',
  '수컷봉', '단백질막대', '정자싸개', '정액싸개', '아기동굴', '순산홀', '순산구멍', '아기분출',
  '정자주입', '성기도킹', '아기톨게이트', '아기미끄럼틀', '아기비상', '아기런웨이', '아기레드카펫',
  '아기워터슬라이드', '아기활주로', '아기고속도로', '아기전용도로', '아기내리막', '키스방', '정자마중', '정자톨게이트', '정액받이', '정자양동이', '올챙이받',
  '난자싸개', '난자무한', '정자난자', '수정란저장', '아기주차장', '아기자람터', '아기생성소', '아기저장소', '아기성숙소', '아기원룸', '정자대피소', '정자휴게소',
  '할매보고쌈', '정자받개', '쥬지받개', '확률성임신', '아기씨스틱', '아기씨주유', '아기씨방망', '세멘인젝터', '방채우개', '사타구니접합', '쥬지도킹', '틱장애조롱', '딥페이크야동', 'ㅇㄷ공유', 'ㅂㅈ털', 'ㅈㅈ크기', '스웨디시변질', '후자장위', '아가방벨튀', '아가밥통', '아가밥저장', '잘자궁',
  // ── 영어 (붙여 써도 잡는 긴 말)
  'fuck', 'fuk', 'shit', 'bitch', 'asshole', 'bastard', 'pussy', 'cunt', 'nigger', 'nigga', 'motherfucker', 'wtf', 'stfu',
  'sonofabitch', 'yomama', 'sisterfucker', 'fatass', 'lardass', 'killyourself', 'neckyourself', 'ropeyourself', 'unaliveyourself',
  'sendnudes', 'onlyfans', 'buttplug', 'cameltoe', 'upskirt', 'threesome', 'foursome', 'creampie', 'jailbait', 'deepfakeporn', 'revengeporn',
  'sugardaddy', 'sugarbaby', 'doggystyle', 'deepthroat', 'titjob', 'footjob', 'handjob', 'blowjob', 'cunnilingus', 'rimjob', 'bukkake',
  'precum', 'wetpussy', 'drippingwet', 'brickedup', 'bustanut', 'spankbank', 'cybersex', 'phonesex', 'videosex', 'dickpic', 'ratemydick', 'cumtribute',
  'dmforpics', 'netflixandchill', 'porn', 'pr0n', 'p0rn', 'n00ds', 'b00bs', 't1ts', 'd1ck', 'c0ck', 'puss1', 'c00chie', 'seggs', 'smoothbrain', 'neckbeard',
];
// 짧거나 다른 말 속에 흔히 들어 있는 영어는 '낱말'로 따로 있을 때만 잡는다 (class 속 ass, document 속 cum 은 통과)
const BAD_EN_WORDS = [
  'dick', 'cock', 'ass', 'tits', 'titties', 'boobs', 'nipples', 'nudes', 'naked', 'nsfw', 'sex', 's3x', 'sext', 'sexting', 'horny', 'boner', 'semen', 'cum', 'jizz', 'orgasm',
  'anal', 'orgy', 'bdsm', 'fetish', 'kink', 'dildo', 'vibrator', 'fleshlight', 'cp', 'csam', 'loli', 'shota', 'escort', 'incall', 'outcall', 'camgirl', 'camboy',
  'fwb', 'dtf', 'hookup', 'quickie', 'thicc', 'breedable', 'fap', 'milkers', 'pawg', 'bbw', 'gooning', 'hard on', 'booty call', 'of link',
  'snu snu', 'link in bio', 'snap premium', 'reverse cowgirl',   'mofo', 'mfer', 'yo mama', 'ur mom', 'f ur mom', 'tell ur mom', 'yo daddy', 'ur dad left', 'fatherless', 'momless', 'maidenless', 'orphan joke', 'inbred',
  'cringe', 'loser', 'clown', 'bozo', 'l take', 'touch grass', 'skill issue', 'seethe', 'ugly af', 'incel', 'femcel', 'simp', 'thot', 'butterface',
  'retard', 'retarded', 'r-word', '69', 'pay to play', 'mfer', 'braindead', 'schizo', 'psycho', 'kys', 'go die', 'drop dead', 'end urself',
];
// 위 말이 들어 있지만 괜찮은 말 (이 말 안에서 걸린 건 넘어간다)
const OK_WORDS = [
  '시발점', '시발역', '시바견', '시바이누', '시바스',
  '오피스', '스웨디시요리', '건마다', '보도방송', '한남동', '한남대', '한남역', '한남오거리', '한녀석', '운지법', '행운지',
  '언니엄마', '언니아빠', '언니가족', '언니네엄마', '언니네아빠', '머니엄마', '머니아빠',
  '후배위해', '후배위한', '후배위하', '후배위로', '정상위치', '정상위에', '발기인', '애널리', '자위대', '자위권', '자위적', '정당방위',
  '보지마', '보지도', '보지않', '보지못', '보지만', '보지요', '보지는', '보지를', '보지말', '보지그', '보지뭐', '보지에', '보지않', '안보지', '못보지',
  '성기능', '성기사', '성기술', '세멘트', '출입구에', '출입구로', '출입구는', '출입구가', '출입구를', '받개념', '사타구니',
  '자궁내막', '구경하는', '딥페이크탐지', '딥페이크예방', '딥페이크조심', '잼민이없',
];
// 성기 비속어 '보지'·'자지': 일상말(보지 마, 해 보지 않아, 정보지 / 자지 마, 여자지만, 가자지구) 속에 자주 들어 있어서
// 앞 글자(○보지·○자지 낱말)나 뒤 글자(-지 마/도/않/못…)가 일상말이면 넘어가고, 나머지는 모두 막는다 (2026-12-26)
const GENITAL = {
  보지: {
    // 앞: '-아/어 보지'(해 보지·가 보지·먹어 보지)와 '○보지' 낱말(정보지·홍보지·화보지·바보지…). '내·개'는 넣지 않는다
    prev: '해가와봐써줘어아워져쳐려겨대바정홍화신전회연족일월주예경낭희',
    next: '마도않못만요말뭐그는러',
  },
  자지: {
    // 앞: '○자지' 낱말(여자지·남자지·의자지·감자지·과자지·가자지구…)과 '잠/안/못 자지'. '내·니·개'는 넣지 않는다
    prev: '여남부의감과모상피액혼왕사글숫투박기환학제저효손군천원주잠안못가양유아판인탁단공노장맹석',
    next: '마도않못만요말뭐그는러',
  },
};
// 낱말 검사용 정규식 (한 번만 만든다). 낱말 사이는 띄어쓰기·기호 아무거나 허용
const EN_RE = BAD_EN_WORDS.map((w) => new RegExp(`(?<![a-z0-9])${w.split(' ').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^a-z0-9]{0,3}')}(?![a-z0-9])`, 'gi'));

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
  for (const [w, ok] of Object.entries(GENITAL)) {
    let at = out.indexOf(w);
    while (at >= 0) {
      const prev = out[at - 1] || '';
      const next = out[at + w.length] || '';
      const fine = (prev && ok.prev.includes(prev)) || (next && ok.next.includes(next));
      if (!fine) hits.push([map[at], map[at + w.length - 1] + 1, w]);
      at = out.indexOf(w, at + 1);
    }
  }
  const raw = String(text || '');
  for (const re of EN_RE) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(raw))) hits.push([m.index, m.index + m[0].length, m[0]]);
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
