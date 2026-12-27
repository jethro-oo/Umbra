'use strict';
// The jump and tutorial markers are drawn in screen space.
class Art {
  constructor() {
    this.c = document.getElementById('near').getContext('2d');
  }
  drawLanding(g, v, k) {
    if (g.player.floor || g.player.dying) {
      this.forecast = null;
      return;
    }
    // Limit recalculation while holding a key. Keep camera projection live.
    if (!this.forecast || g.time < this.forecast.at || g.time - this.forecast.at > 0.045) {
      this.forecast = { at: g.time, hit: g.predictLanding() };
    }
    const hit = this.forecast.hit;
    if (!hit) return;
    const [x, y] = renderer.screen(hit.x, hit.y - 2, hit.z, v);
    const c = this.c;
    c.save();
    c.globalAlpha = Math.min(1, hit.seconds * 7);
    c.beginPath();
    c.ellipse(x, y, Math.max(6, 25 * k), Math.max(2.4, 10 * k), 0, 0, TAU);
    c.fillStyle = '#77ffe744';
    c.fill();
    c.lineWidth = Math.max(3, 6 * k);
    c.strokeStyle = '#0e3557bf';
    c.stroke();
    c.lineWidth = Math.max(1.4, 3 * k);
    c.strokeStyle = '#bafff7';
    c.stroke();
    c.restore();
  }
  draw(g, v, t, dt, drag) {
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (home || g.finished) return;
    const r = c.canvas.width / v.w,
      k = v.scale;
    c.setTransform(r, 0, 0, r, 0, 0);
    this.drawLanding(g, v, k);
    const [x, y] = renderer.screen(g.lamp.x, g.lamp.y, 65, v);
    const tip = coaching();
    if (tip?.target) {
      const [a, b] = renderer.screen(...tip.target, 65, v);
      c.save();
      c.setLineDash([8 * k, 8 * k]);
      c.lineDashOffset = -14 * t * k;
      c.strokeStyle = '#fff7d5';
      c.lineWidth = Math.max(1.4, 2.4 * k);
      c.shadowColor = '#221e3d';
      c.shadowBlur = 3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(a, b);
      c.stroke();
      c.beginPath();
      c.arc(a, b, (52 + 4 * Math.sin(t * 3)) * k, 0, TAU);
      c.stroke();
      c.restore();
    } else if (g.index === 0 && !g.mirrored && !g.moved && !drag) {
      c.save();
      c.translate(x - k * 60 + Math.sin(t * 2.3) * 3, y - 8 * k);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-29 * k, 12 * k, -61 * k, 0);
      c.lineTo(-49 * k, -5 * k);
      c.moveTo(-61 * k, 0);
      c.lineTo(-53 * k, 10 * k);
      c.strokeStyle = '#fff9e0';
      c.shadowColor = '#132141';
      c.shadowBlur = 5;
      c.lineWidth = Math.max(1.3, 2.9 * k);
      c.stroke();
      c.font = '700 ' + clamp(22 * k, 11, 32) + 'px Nunito, Arial, sans-serif';
      c.fillStyle = '#fff9e0';
      c.textAlign = 'right';
      c.fillText('Drag left', -72 * k, 6 * k);
      c.restore();
    }
  }
}
