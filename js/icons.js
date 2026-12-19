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
  // 완료: 체크
  check: '<path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" stroke-width="2.8"/>',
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
