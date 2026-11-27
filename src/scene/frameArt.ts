import * as THREE from 'three';

export interface FrameArtTextures {
  readonly byMaterialName: Readonly<Record<string, THREE.CanvasTexture>>;
  readonly dispose: () => void;
}

const SIZE = 512;

function createCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for picture frame texture');
  }

  draw(ctx, SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function drawPosterBase(
  ctx: CanvasRenderingContext2D,
  size: number,
  bgHex: string,
  accentHex: string,
): void {
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle radial glow behind emblem
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.45,
    size * 0.04,
    size * 0.5,
    size * 0.45,
    size * 0.48,
  );
  grad.addColorStop(0, `${accentHex}24`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Minimalist inner mat border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, size - 52, size - 52);
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  size: number,
  label: string,
  color: string,
): void {
  ctx.font = '600 22px "JetBrains Mono", "Fira Code", ui-monospace, monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size * 0.5, size * 0.82);
}

/**
 * Frame 1: Arch Linux minimal geometric "A" emblem on dark slate.
 */
function drawArchPoster(ctx: CanvasRenderingContext2D, size: number): void {
  drawPosterBase(ctx, size, '#0f172a', '#1793d1');

  const cx = size * 0.5;
  const topY = size * 0.21;
  const bottomY = size * 0.67;
  const halfW = size * 0.22;

  // Outer geometric A silhouette with carved inner notch
  ctx.save();
  ctx.fillStyle = '#1793d1';
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx + halfW, bottomY);
  ctx.quadraticCurveTo(cx + halfW * 0.48, bottomY - 26, cx + halfW * 0.24, bottomY - 12);
  ctx.lineTo(cx + halfW * 0.16, bottomY - 46);
  ctx.quadraticCurveTo(cx, bottomY - 76, cx - halfW * 0.16, bottomY - 46);
  ctx.lineTo(cx - halfW * 0.24, bottomY - 12);
  ctx.quadraticCurveTo(cx - halfW * 0.48, bottomY - 26, cx - halfW, bottomY);
  ctx.closePath();
  ctx.fill();

  // Subtle upper-left facet highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx - halfW * 0.34, topY + (bottomY - topY) * 0.42);
  ctx.lineTo(cx + halfW * 0.12, topY + (bottomY - topY) * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawCaption(ctx, size, 'ARCH LINUX', '#94a3b8');
}

/**
 * Frame 2: Debian minimal spiral emblem on dark charcoal.
 */
function drawDebianPoster(ctx: CanvasRenderingContext2D, size: number): void {
  drawPosterBase(ctx, size, '#18181b', '#d70a53');

  const cx = size * 0.5;
  const cy = size * 0.45;

  ctx.save();
  ctx.strokeStyle = '#d70a53';
  ctx.lineCap = 'round';

  // Logarithmic-style spiral stroke
  const turns = 2.15;
  const steps = 160;
  const maxR = size * 0.21;

  for (let i = 1; i <= steps; i++) {
    const t0 = (i - 1) / steps;
    const t1 = i / steps;
    const a0 = t0 * Math.PI * 2 * turns - Math.PI * 0.35;
    const a1 = t1 * Math.PI * 2 * turns - Math.PI * 0.35;
    const r0 = Math.pow(t0, 0.85) * maxR;
    const r1 = Math.pow(t1, 0.85) * maxR;

    ctx.lineWidth = 4 + t1 * 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
    ctx.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
    ctx.stroke();
  }
  ctx.restore();

  drawCaption(ctx, size, 'DEBIAN', '#a1a1aa');
}

/**
 * Frame 3: Ubuntu minimal "Circle of Friends" emblem on warm dark charcoal.
 */
function drawUbuntuPoster(ctx: CanvasRenderingContext2D, size: number): void {
  drawPosterBase(ctx, size, '#1c1917', '#e95420');

  const cx = size * 0.5;
  const cy = size * 0.45;
  const ringR = size * 0.145;
  const nodeR = size * 0.195;
  const dotRadius = 15;

  ctx.save();
  // Ring segments
  ctx.strokeStyle = '#e95420';
  ctx.lineWidth = 20;
  ctx.lineCap = 'butt';

  const gap = 0.28;
  for (let i = 0; i < 3; i++) {
    const startAngle = (i * Math.PI * 2) / 3 + gap;
    const endAngle = ((i + 1) * Math.PI * 2) / 3 - gap;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, startAngle, endAngle);
    ctx.stroke();
  }

  // Three outer nodes
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const nx = cx + Math.cos(angle) * nodeR;
    const ny = cy + Math.sin(angle) * nodeR;

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(nx, ny, dotRadius + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e95420';
    ctx.beginPath();
    ctx.arc(nx, ny, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawCaption(ctx, size, 'UBUNTU', '#a8a29e');
}

/**
 * Generates crisp 512x512 CanvasTextures for the 3 pegboard picture frames.
 */
export function createFrameArtTextures(): FrameArtTextures {
  const frameOne = createCanvasTexture(drawArchPoster);
  const frameTwo = createCanvasTexture(drawDebianPoster);
  const frameThree = createCanvasTexture(drawUbuntuPoster);

  const byMaterialName: Record<string, THREE.CanvasTexture> = {
    'Photo Frame One': frameOne,
    'Photo Frame Two': frameTwo,
    'Photo Frame Three': frameThree,
  };

  return {
    byMaterialName,
    dispose: () => {
      frameOne.dispose();
      frameTwo.dispose();
      frameThree.dispose();
    },
  };
}
