// 픽셀아트용 작은 도우미
export const scenePixel = {
  /** 계단식 타원 빛 번짐. k = 세기(0~1), steps = 바깥→안쪽 겹 알파 */
  glow(g, x, y, rx, ry, color, k = 1, steps = [0.06, 0.07, 0.08]) {
    if (k <= 0) return;
    g.save();
    g.fillStyle = color;
    steps.forEach((a, i) => {
      const s = 1 - i / (steps.length + 0.6);
      g.globalAlpha = Math.min(1, a * k);
      const w = rx * s;
      const h = Math.max(1, Math.round(ry * s));
      for (let yy = -h; yy < h; yy += 2) {
        const half = Math.round(w * Math.sqrt(Math.max(0, 1 - ((yy + 1) * (yy + 1)) / (h * h))));
        if (half > 0) g.fillRect(Math.round(x - half), Math.round(y + yy), half * 2, 2);
      }
    });
    g.restore();
  },
};
