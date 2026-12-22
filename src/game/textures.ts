import * as THREE from 'three';

export function createSignTexture(
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawFn(ctx, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface SignTextureSet {
  stopSignTex: THREE.CanvasTexture;
  speedLimitTex: THREE.CanvasTexture;
  pedCrossTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createSignTextures(maxAnisotropy: number): SignTextureSet {
  const stopSignTex = createSignTexture((ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, s, s);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.beginPath();
    const r = s * 0.44;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 0, 4);
    ctx.restore();
  }, maxAnisotropy);

  const speedLimitTex = createSignTexture((ctx, s) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, s - 28, s - 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPEED', s / 2, 58);
    ctx.fillText('LIMIT', s / 2, 100);
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('25', s / 2, 182);
  }, maxAnisotropy);

  const pedCrossTex = createSignTexture((ctx, s) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 12;
    ctx.strokeRect(16, 16, s - 32, s - 32);
    ctx.save();
    ctx.translate(s / 2, s / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -44, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-7, -28, 14, 34);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(-22, 42);
    ctx.moveTo(2, 4);
    ctx.lineTo(22, 42);
    ctx.moveTo(-4, -22);
    ctx.lineTo(20, -4);
    ctx.moveTo(4, -22);
    ctx.lineTo(-20, -4);
    ctx.stroke();
    ctx.restore();
  }, maxAnisotropy);

  return {
    stopSignTex,
    speedLimitTex,
    pedCrossTex,
    dispose: () => {
      stopSignTex.dispose();
      speedLimitTex.dispose();
      pedCrossTex.dispose();
    },
  };
}
