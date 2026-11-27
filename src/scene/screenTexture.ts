import * as THREE from 'three';

export interface TerminalScreenHandle {
  readonly texture: THREE.CanvasTexture;
  readonly update: (elapsed: number) => void;
}

const WIDTH = 512;
const HEIGHT = 320;
const TARGET_FPS = 12;
const FRAME_INTERVAL = 1 / TARGET_FPS;

const BG_COLOR = '#0b0f14';
const ACCENT_GREEN = '#00ff9c';
const ACCENT_CYAN = '#38bdf8';
const TEXT_MUTED = '#64748b';
const TEXT_BRIGHT = '#e2e8f0';
const BAR_TRACK = '#16202c';

const CODE_LINES: readonly { text: string; color: string }[] = [
  { text: 'static void enqueue_task_grr(struct rq *rq,', color: TEXT_BRIGHT },
  { text: '    struct task_struct *p, int flags) {', color: TEXT_BRIGHT },
  { text: '  struct sched_grr_entity *grr = &p->grr;', color: ACCENT_CYAN },
  { text: '  list_add_tail(&grr->run_list, &rq->grr.queue);', color: ACCENT_GREEN },
  { text: '  rq->grr.nr_running++;', color: TEXT_BRIGHT },
  { text: '}', color: TEXT_BRIGHT },
];

/**
 * Creates a dynamic 512x320 CanvasTexture rendering a live Linux kernel
 * terminal with animated CPU runqueue bars and blinking cursor at ~12fps.
 */
export function createTerminalScreenTexture(): TerminalScreenHandle {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for terminal screen texture');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let lastDrawTime = -Infinity;

  const draw = (elapsed: number): void => {
    // Background
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle scanline grid
    ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    for (let y = 0; y < HEIGHT; y += 4) {
      ctx.fillRect(0, y, WIDTH, 1);
    }

    // Header bar
    ctx.fillStyle = '#111822';
    ctx.fillRect(0, 0, WIDTH, 34);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 34, WIDTH, 1);

    // Window dots
    const dotColors = ['#ff5f56', '#ffbd2e', '#27c93f'];
    dotColors.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(18 + idx * 16, 17, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Title
    ctx.font = '600 13px "JetBrains Mono", "Fira Code", monospace';
    ctx.fillStyle = ACCENT_CYAN;
    ctx.fillText('~/grr-scheduler — sched_class.c', 74, 22);

    // Code block
    ctx.font = '13px "JetBrains Mono", "Fira Code", monospace';
    CODE_LINES.forEach((line, idx) => {
      const y = 62 + idx * 20;
      ctx.fillStyle = TEXT_MUTED;
      ctx.fillText(String(idx + 1).padStart(2, '0'), 14, y);
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 42, y);
    });

    // Divider
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 182, WIDTH - 28, 1);

    // Live CPU runqueue bars
    ctx.font = '600 11px "JetBrains Mono", "Fira Code", monospace';
    ctx.fillStyle = ACCENT_CYAN;
    ctx.fillText('SMP RUNQUEUE LOAD [balance_grr]', 14, 202);

    const cpuCount = 4;
    const barX = 76;
    const barWidth = WIDTH - barX - 66;
    for (let cpu = 0; cpu < cpuCount; cpu++) {
      const y = 214 + cpu * 18;
      const wave =
        0.48 +
        0.34 * Math.sin(elapsed * 2.1 + cpu * 1.45) +
        0.12 * Math.cos(elapsed * 3.7 + cpu * 0.9);
      const load = Math.max(0.08, Math.min(0.96, wave));

      ctx.fillStyle = TEXT_MUTED;
      ctx.fillText(`CPU${cpu}`, 14, y + 10);

      ctx.fillStyle = BAR_TRACK;
      ctx.fillRect(barX, y + 1, barWidth, 10);

      ctx.fillStyle = load > 0.78 ? ACCENT_CYAN : ACCENT_GREEN;
      ctx.fillRect(barX, y + 1, Math.round(barWidth * load), 10);

      ctx.fillStyle = TEXT_BRIGHT;
      ctx.fillText(`${Math.round(load * 100)}%`, WIDTH - 50, y + 10);
    }

    // Footer prompt + blinking cursor
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, HEIGHT - 34, WIDTH - 28, 1);

    ctx.font = '600 12px "JetBrains Mono", "Fira Code", monospace';
    ctx.fillStyle = ACCENT_GREEN;
    const promptText = 'matt.bonis // kernel 6.14';
    ctx.fillText(promptText, 14, HEIGHT - 13);

    const cursorVisible = Math.floor(elapsed * 2) % 2 === 0;
    if (cursorVisible) {
      const promptWidth = ctx.measureText(promptText).width;
      ctx.fillStyle = ACCENT_GREEN;
      ctx.fillRect(22 + promptWidth, HEIGHT - 24, 8, 14);
    }

    texture.needsUpdate = true;
  };

  // Draw initial frame immediately
  draw(0);
  lastDrawTime = 0;

  const update = (elapsed: number): void => {
    if (elapsed < lastDrawTime || elapsed - lastDrawTime >= FRAME_INTERVAL) {
      lastDrawTime = elapsed;
      draw(elapsed);
    }
  };

  return { texture, update };
}
