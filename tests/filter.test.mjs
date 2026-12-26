import test from 'node:test';
import assert from 'node:assert/strict';
import { checkText, maskText } from '../js/filter.js';
import { REFLECT, phrasesFor } from '../js/reflect.js';

test('욕설·비속어를 띄어쓰기·숫자·기호로 피해도 잡는다', () => {
  for (const t of ['시발', '시 발 진짜', '씨1발', 'ㅅ.ㅂ', '병신같아', '존나 좋아', 'F u c k', '개.새.끼', '니애미']) assert.equal(checkText(t).kind, '욕설', t);
});

test('비슷하지만 괜찮은 말은 통과', () => {
  for (const t of ['새해 시발점이 되길', '새끼 고양이와 함께', '불이 꺼져도 괜찮아', '시바견 키우고 싶어요', '돌아보지 말고 앞으로', '죽어라 노력할게', '샅샅이 뒤져서 찾자']) assert.ok(checkText(t).ok, t);
});

test('개인정보를 잡는다', () => {
  const cases = { '010-1234-5678로 연락해': '전화번호', '내 번호 01012345678': '전화번호', 'abc@naver.com 으로': '이메일', '900101-1234567': '주민등록번호', '국민 123456789012 입금': '계좌·카드 번호', '카톡 아이디 snowy_77': 'SNS 아이디', '인스타 @my.id': 'SNS 아이디', 'www.example.com 놀러와': '링크', '서울시 마포구 월드컵로 123': '주소', '101동 1203호': '주소' };
  for (const [t, kind] of Object.entries(cases)) {
    const r = checkText(t);
    assert.equal(r.kind, '개인정보', t);
    assert.equal(r.what, kind, t);
  }
});

test('연도·숫자가 든 평범한 소원은 통과', () => {
  for (const t of ['2027년에는 건강하게', '하루 3번 웃기', '10kg 감량 성공', '토익 900점 넘기']) assert.ok(checkText(t).ok, t);
});

test('추천 문구는 모두 통과', () => {
  for (const c of REFLECT) for (const q of c.q27) for (const p of phrasesFor(q)) assert.ok(checkText(p).ok, p);
});

test('다른 사람 글은 걸린 부분만 가린다', () => {
  assert.equal(maskText('행복하자 시발'), '행복하자 ○○');
  assert.equal(maskText('연락 010-1234-5678'), '연락 ○○○○○○○○○○○○○');
  assert.equal(maskText('건강하게'), '건강하게');
});

// 2026-12-21 확장 목록
test('패드립·음란 은어·완곡 표현·영어 슬랭을 막는다', () => {
  for (const t of ['니 애미', '느그 엄마', 'ㄴㄱㅂ', '호로자식', '쥬지', '뷰지채우개', '아기씨스틱', '정자주유기', '잘자궁내일보지', '오피', '몸캠', '후배위', 'kys', 'kill yourself', 'sugar daddy', 'send nudes', 's3x', 'c0ck', 'yo mama'])
    assert.equal(checkText(t).ok, false, t);
});
test('평범한 소원은 통과한다', () => {
  for (const t of ['내일 보지 뭐', '오피스텔로 이사', '후배 위해 열심히', '언니 엄마 모두 행복', '한남동 맛집', '행운지수 높게', '임신테스트기 두 줄 나오길', '딥페이크 범죄 없어지길', 'class 1등', 'scope', '자위대', '발기인 대회', '시바견', '정자에서 쉬기', '엄마 안부 전해요', '우리 아기방 꾸미기'])
    assert.equal(checkText(t).ok, true, t);
});

test('성기 비속어(보지·자지)는 막고, 일상말 속 보지·자지는 통과', () => {
  for (const t of ['보지', '자지', '내자지', '니보지', '보 지', '자1지', '보지야', '개보지', '큰자지', 'ㅂㅈ', '봊이']) assert.equal(checkText(t).ok, false, t);
  for (const t of ['보지 마', '해보지 않을래', '정보지', '홍보지 만들기', '여자지만 괜찮아', '자지 말고 공부', '일찍 자지 않기', '가자지구 평화', '바보지만 행복', '먹어보지도 못한', '자지러지게 웃었다']) assert.equal(checkText(t).ok, true, t);
});
