// 문양 편집 아이콘: 단순한 선 아이콘 (이전·다음 버튼 글자색 = currentColor)
const P = {
  // 상하 반전: 위·아래 삼각형 + 가운데 점선 + 작은 화살표
  flipV:
    '<path d="M9 3 L14 9 H4 Z" fill="currentColor" stroke="none"/><path d="M9 21 L14 15 H4 Z" fill="currentColor" stroke="none" opacity=".55"/>' +
    '<path d="M2 12 H16" stroke-dasharray="2.2 2"/><path d="M19.5 4 V10 M17.5 6 L19.5 4 L21.5 6"/><path d="M19.5 14 V20 M17.5 18 L19.5 20 L21.5 18"/>',
  // 좌우 반전
  flipH:
    '<path d="M3 4 L9 9 L3 14 Z" fill="currentColor" stroke="none"/><path d="M21 4 L15 9 L21 14 Z" fill="currentColor" stroke="none" opacity=".55"/>' +
    '<path d="M12 2 V16" stroke-dasharray="2.2 2"/><path d="M4 19.5 H10 M6 17.5 L4 19.5 L6 21.5"/><path d="M14 19.5 H20 M18 17.5 L20 19.5 L18 21.5"/>',
  // 왼쪽 90° 회전: 반시계 원 화살표 + 가운데 점
  rotL:
    '<path d="M6.3 8 A8 8 0 1 1 5 14.5"/><path d="M3 4.5 L6.4 8.2 L10.4 6.4"/><circle cx="12.5" cy="13" r="1.7" fill="currentColor" stroke="none"/>',
  // 오른쪽 90° 회전
  rotR:
    '<path d="M17.7 8 A8 8 0 1 0 19 14.5"/><path d="M21 4.5 L17.6 8.2 L13.6 6.4"/><circle cx="11.5" cy="13" r="1.7" fill="currentColor" stroke="none"/>',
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
export function pixIcon(name, size = 24) {
  const wrap = document.createElement('span');
  wrap.className = 'ed-ico';
  wrap.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
  return wrap;
}
