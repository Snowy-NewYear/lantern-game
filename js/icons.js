// 문양 편집 아이콘: 단순한 선 아이콘 (이전·다음 버튼 글자색 = currentColor)
const P = {
  // 상하 반전: 위·아래 삼각형 + 가운데 점선 (버튼을 꽉 채우게)
  flipV:
    '<path d="M12 2.5 L19 9.5 H5 Z" fill="currentColor" stroke="none"/><path d="M12 21.5 L19 14.5 H5 Z" fill="currentColor" stroke="none" opacity=".5"/>' +
    '<path d="M2 12 H22" stroke-dasharray="2.4 2.2"/>',
  // 좌우 반전
  flipH:
    '<path d="M2.5 12 L9.5 5 V19 Z" fill="currentColor" stroke="none"/><path d="M21.5 12 L14.5 5 V19 Z" fill="currentColor" stroke="none" opacity=".5"/>' +
    '<path d="M12 2 V22" stroke-dasharray="2.4 2.2"/>',
  // 왼쪽 90° 회전: 4분의 3 원 + 끝에 떨어진 화살촉(꽉 찬 삼각형) + 가운데 점
  rotL:
    '<path d="M13 5.1 A7 7 0 1 1 5 12.5"/><path d="M7.4 5 L12.6 1.6 V8.4 Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12.5" r="1.8" fill="currentColor" stroke="none"/>',
  // 오른쪽 90° 회전
  rotR:
    '<path d="M11 5.1 A7 7 0 1 0 19 12.5"/><path d="M16.6 5 L11.4 1.6 V8.4 Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12.5" r="1.8" fill="currentColor" stroke="none"/>',
  // 복사: 겹친 종이 두 장 (뒷장은 옅게)
  copy:
    '<path d="M9 3 H15 L19 7 V17 H9 Z" opacity=".55"/><path d="M5 7 H11 L15 11 V21 H5 Z" fill="currentColor" fill-opacity=".12"/><path d="M11 7 V11 H15"/>',
  // 되돌리기: U자로 돌아오는 화살표
  undo: '<path d="M9 5 L4.5 9.5 L9 14"/><path d="M5 9.5 H14 A5 5 0 0 1 14 19.5 H9"/>',
  // 취소: 엑스
  close: '<path d="M6 6 L18 18 M18 6 L6 18" stroke-width="2.8"/>',
  // 완료: 체크
  check: '<path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" stroke-width="2.8"/>',
  // 설정: 톱니바퀴 (다른 아이콘과 같은 선 굵기)
  gear: '<path d="M19.06 10.57 L21.53 10.85 L21.53 13.15 L19.06 13.43 L18.00 15.98 L19.55 17.93 L17.93 19.55 L15.98 18.00 L13.43 19.06 L13.15 21.53 L10.85 21.53 L10.57 19.06 L8.02 18.00 L6.07 19.55 L4.45 17.93 L6.00 15.98 L4.94 13.43 L2.47 13.15 L2.47 10.85 L4.94 10.57 L6.00 8.02 L4.45 6.07 L6.07 4.45 L8.02 6.00 L10.57 4.94 L10.85 2.47 L13.15 2.47 L13.43 4.94 L15.98 6.00 L17.93 4.45 L19.55 6.07 L18.00 8.02 Z"/><circle cx="12" cy="12" r="3.2"/>',
  // 한 칸 앞으로: 뒷장(옅게) 위에 앞장(채움)이 올라온다
  front: '<rect x="3" y="3" width="11" height="11" rx="1.5" opacity=".5"/><rect x="10" y="10" width="11" height="11" rx="1.5" fill="currentColor" fill-opacity=".28"/>',
  // 시작 메뉴·위 줄 (다른 마을 게임처럼 버튼마다 아이콘)
  // 게임 시작: 망치
  hammer: '<path d="M4.5 19.5 L12.5 11.5" stroke-width="2.6"/><path d="M9.5 8.5 L14.5 3.5 L20.5 9.5 L18.5 11.5 L16 9 L12.5 12.5 Z" fill="currentColor" fill-opacity=".3"/>',
  // 내 풍등: 풍등
  lantern: '<path d="M9 3 H15"/><rect x="5.5" y="5" width="13" height="13" rx="5.5" fill="currentColor" fill-opacity=".22"/><path d="M12 5 V18"/><path d="M10 20.5 H14"/>',
  // 밤하늘: 반짝이는 별 둘
  sparkle: '<path d="M10 2.5 L11.9 8.1 L17.5 10 L11.9 11.9 L10 17.5 L8.1 11.9 L2.5 10 L8.1 8.1 Z" fill="currentColor" fill-opacity=".3"/><path d="M18 14 L18.9 16.1 L21 17 L18.9 17.9 L18 20 L17.1 17.9 L15 17 L17.1 16.1 Z" fill="currentColor" stroke-width="1.4"/>',
  // 나가기: 문 밖으로 나가는 화살표
  exit: '<path d="M13 4 H5 V20 H13"/><path d="M9.5 12 H20.5"/><path d="M16.5 8 L20.5 12 L16.5 16"/>',
  // 삭제: 휴지통
  trash: '<path d="M4 6.5 H20"/><path d="M9.5 6.5 V4 H14.5 V6.5"/><path d="M6 6.5 L7 20.5 H17 L18 6.5"/><path d="M10 10 V17 M14 10 V17"/>',
};

/** 아이콘 SVG 요소 (크기 px). 색은 버튼 글자색을 따른다 */
export function pixIcon(name, size = 26) {
  const wrap = document.createElement('span');
  wrap.className = 'ed-ico';
  wrap.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
  return wrap;
}
