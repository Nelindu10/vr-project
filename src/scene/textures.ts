import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createOakFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = '#c8a67d';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  const plankRows = 10;
  const plankH = size / plankRows;
  const plankW = 512;

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankH;
    const offset = ((row * 173) % 380) - 240;

    for (let col = -1; col < 4; col++) {
      const x = col * plankW + offset;
      const hash = Math.abs(Math.sin(row * 12.9898 + col * 78.233) * 43758.5453) % 1;
      const tone = Math.round((hash - 0.5) * 24);
      const r = 198 + tone;
      const g = 162 + Math.round(tone * 0.85);
      const b = 122 + Math.round(tone * 0.65);

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x, y, plankW, plankH);

      // Subtle per-plank satin roughness variation
      const rVal = 82 + Math.round((hash - 0.5) * 32);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x, y, plankW, plankH);

      // Rich natural oak wood grain fibers
      for (let gLine = 0; gLine < 14; gLine++) {
        const gy = y + 4 + gLine * (plankH / 14.5);
        const alpha = 0.05 + ((gLine * 7) % 5) * 0.018;
        ctx.strokeStyle = `rgba(98, 66, 36, ${alpha})`;
        ctx.lineWidth = gLine % 3 === 0 ? 1.6 : 0.9;
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(
          x + plankW * 0.3,
          gy + ((gLine % 2 === 0 ? 1 : -1) * 3.5),
          x + plankW * 0.68,
          gy + ((gLine % 2 === 0 ? -1 : 1) * 3),
          x + plankW - 2,
          gy,
        );
        ctx.stroke();

        // Matching grain variation in roughness map
        rCtx.strokeStyle = `rgba(145, 145, 145, ${alpha * 1.4})`;
        rCtx.lineWidth = 1;
        rCtx.beginPath();
        rCtx.moveTo(x + 2, gy);
        rCtx.lineTo(x + plankW - 2, gy);
        rCtx.stroke();
      }

      // Subtle knot highlight on occasional planks
      if (hash > 0.72) {
        const kx = x + plankW * (0.25 + (hash - 0.72) * 1.8);
        const ky = y + plankH * 0.5;
        ctx.fillStyle = 'rgba(110, 74, 42, 0.22)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 14, 5, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp micro-bevel plank seams
      ctx.strokeStyle = 'rgba(72, 48, 28, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();

      rCtx.strokeStyle = 'rgb(220, 220, 220)';
      rCtx.lineWidth = 2;
      rCtx.beginPath();
      rCtx.moveTo(x, y);
      rCtx.lineTo(x, y + plankH);
      rCtx.stroke();
    }

    ctx.strokeStyle = 'rgba(72, 48, 28, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();

    rCtx.strokeStyle = 'rgb(220, 220, 220)';
    rCtx.lineWidth = 2;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();
  }

  return {
    map: finalizeColorTexture(colorCanvas, 4, 3.5),
    roughnessMap: finalizeDataTexture(roughCanvas, 4, 3.5),
  };
}

export function createConcreteWallTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#e7eaee';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle architectural troweled concrete mottling
  for (let i = 0; i < 650; i++) {
    const x = ((i * 73) % size);
    const y = ((i * 137) % size);
    const r = 8 + (i % 28);
    const dark = i % 2 === 0;
    ctx.fillStyle = dark ? 'rgba(198, 204, 212, 0.16)' : 'rgba(248, 250, 252, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = dark ? 'rgba(110, 110, 110, 0.18)' : 'rgba(155, 155, 155, 0.18)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Architectural panel seams
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size / 2 - 2);
  ctx.strokeRect(1, size / 2 + 1, size - 2, size / 2 - 2);

  bCtx.strokeStyle = 'rgb(70, 70, 70)';
  bCtx.lineWidth = 2;
  bCtx.strokeRect(1, 1, size - 2, size / 2 - 2);
  bCtx.strokeRect(1, size / 2 + 1, size - 2, size / 2 - 2);

  return {
    map: finalizeColorTexture(colorCanvas, 3, 2),
    bumpMap: finalizeDataTexture(bumpCanvas, 3, 2),
  };
}

export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const v = 185 + ((y * 19) % 34);
    ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 8}, 0.45)`;
    ctx.fillRect(0, y, size, 1);
  }

  return finalizeColorTexture(canvas, 2, 2);
}

export function createRugTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dde3ea';
  ctx.fillRect(0, 0, size, size);

  // Fine bouclé weave
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(100, 116, 139, 0.12)' : 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 5) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.08)';
    ctx.fillRect(x, 0, 2, size);
  }

  // Minimalist border frame
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  return finalizeColorTexture(canvas, 1, 1);
}

export function createConferenceRugTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich charcoal-slate architectural low-pile carpet
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.04)';
    ctx.fillRect(x, 0, 1.5, size);
  }

  // Subtle geometric border inset
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, size - 60, size - 60);

  return finalizeColorTexture(canvas, 1, 1);
}

export function createPresentationSlideTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  // Sleek dark studio presentation slide backdrop
  const bg = ctx.createLinearGradient(0, 0, 1280, 720);
  bg.addColorStop(0, '#0b1120');
  bg.addColorStop(1, '#111c33');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);

  // Subtle top accent bar
  const bar = ctx.createLinearGradient(0, 0, 1280, 0);
  bar.addColorStop(0, '#0284c7');
  bar.addColorStop(0.55, '#14b8a6');
  bar.addColorStop(1, '#6366f1');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 1280, 8);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SIMULATEHUB CORP  ·  ENGINEERING ALL-HANDS', 54, 54);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('Q4 Sprint Roadmap & Portal Latency Architecture', 54, 102);

  // Left Card: Sprint Roadmap Timeline
  ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
  ctx.fillRect(54, 138, 720, 326);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 138, 720, 326);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Sprint Execution Timeline (Weeks 1 - 4)', 80, 178);

  const phases = [
    { label: 'W1: Query Profiling', start: 0, len: 0.28, color: '#38bdf8', status: 'DONE' },
    { label: 'W2: Index on users(email)', start: 0.22, len: 0.34, color: '#14b8a6', status: 'IN PROGRESS' },
    { label: 'W3: Redis API Cache Layer', start: 0.48, len: 0.32, color: '#818cf8', status: 'NEXT' },
    { label: 'W4: Load Test & Cutover', start: 0.74, len: 0.24, color: '#f59e0b', status: 'PLANNED' },
  ];
  phases.forEach((p, idx) => {
    const py = 210 + idx * 60;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px sans-serif';
    ctx.fillText(p.label, 80, py + 24);

    // Track
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(340, py + 4, 396, 28);
    // Bar
    ctx.fillStyle = p.color;
    ctx.fillRect(340 + p.start * 396, py + 4, p.len * 396, 28);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(p.status, 348 + p.start * 396, py + 22);
  });

  // Right Card: Target Architecture Diagram
  ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
  ctx.fillRect(796, 138, 430, 326);
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.3)';
  ctx.strokeRect(796, 138, 430, 326);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Target System Topology', 822, 178);

  const nodes = [
    { y: 206, title: 'Edge API Gateway', sub: 'Rate limit + JWT Auth', c: '#38bdf8' },
    { y: 292, title: 'Redis Cluster Cache', sub: 'p95 Hit Ratio > 92%', c: '#14b8a6' },
    { y: 378, title: 'PostgreSQL Read/Write', sub: 'Composite Index on users', c: '#818cf8' },
  ];
  nodes.forEach((n, idx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(826, n.y, 370, 62);
    ctx.fillStyle = n.c;
    ctx.fillRect(826, n.y, 6, 62);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(n.title, 846, n.y + 27);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px monospace';
    ctx.fillText(n.sub, 846, n.y + 49);

    if (idx < 2) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(1011, n.y + 62);
      ctx.lineTo(1011, n.y + 86);
      ctx.stroke();
    }
  });

  // Bottom KPI Metrics Strip
  const metrics = [
    { k: 'Current Login p95', v: '4.28 s', c: '#f87171' },
    { k: 'Post-Fix Target', v: '< 260 ms', c: '#34d399' },
    { k: 'DB CPU Reduction', v: '-68 %', c: '#38bdf8' },
    { k: 'Sprint Velocity', v: '42 pts', c: '#fbbf24' },
  ];
  metrics.forEach((m, idx) => {
    const mx = 54 + idx * 298;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(mx, 492, 278, 168);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeRect(mx, 492, 278, 168);
    ctx.fillStyle = m.c;
    ctx.fillRect(mx, 492, 278, 5);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText(m.k, mx + 24, 542);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(m.v, mx + 24, 608);
  });

  return finalizeColorTexture(canvas, 1, 1);
}

export function createMonitorTexture(variant: 'pm' | 'eng' | 'secondary'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'pm') {
    // High-res Ultrawide PM Analytics & Sprint Dashboard
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 512);

    // Top bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 52);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 15, 22, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SimulateHub Ops · Q4 Client Portal Latency Investigation', 60, 33);

    // KPI Cards Row
    const kpis = [
      { label: 'Login p95 Latency', value: '4.28 s', delta: '+310%', color: '#dc2626' },
      { label: 'Checkout Timeout Rate', value: '8.4 %', delta: 'Critical', color: '#ea580c' },
      { label: 'DB CPU Utilization', value: '91.2 %', delta: 'users table', color: '#2563eb' },
      { label: 'Cache Hit Ratio', value: '0.0 %', delta: 'Disabled', color: '#7c3aed' },
    ];
    kpis.forEach((kpi, idx) => {
      const x = 24 + idx * 246;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, 72, 230, 104);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 72, 230, 104);
      ctx.fillStyle = kpi.color;
      ctx.fillRect(x, 72, 230, 5);

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(kpi.label, x + 16, 102);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(kpi.value, x + 16, 142);
      ctx.fillStyle = kpi.color;
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(kpi.delta, x + 150, 142);
    });

    // Kanban columns below
    const cols = [
      { title: 'Backlog / Triage', accent: '#2563eb', x: 24 },
      { title: 'Engineering Investigation', accent: '#d97706', x: 356 },
      { title: 'Intern Action Plan', accent: '#059669', x: 688 },
    ];
    cols.forEach((col, i) => {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(col.x, 198, 312, 290);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(col.title, col.x + 16, 228);

      for (let c = 0; c < 3 - (i === 2 ? 1 : 0); c++) {
        const cy = 246 + c * 78;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(col.x + 14, cy, 284, 64);
        ctx.fillStyle = col.accent;
        ctx.fillRect(col.x + 14, cy, 5, 64);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(col.x + 32, cy + 16, 175, 10);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(col.x + 32, cy + 36, 125, 8);
      }
    });
  } else if (variant === 'eng') {
    // High-res Ultrawide IDE + Live SQL Trace & Latency Profiler
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, 1024, 512);

    // Top IDE Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('simulatehub-api  |  query-profiler.sql  &  p95-latency-stream', 22, 27);

    // Left Code Editor Pane
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 58, 496, 434);
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(18, 58, 496, 434);

    const codeLines = [
      { text: '-- Slow Auth & Checkout Query Trace', color: '#64748b' },
      { text: 'EXPLAIN (ANALYZE, BUFFERS)', color: '#c084fc' },
      { text: 'SELECT id, email, tier, role', color: '#e2e8f0' },
      { text: 'FROM users', color: '#38bdf8' },
      { text: 'WHERE email = $1 AND active = true;', color: '#e2e8f0' },
      { text: '', color: '#e2e8f0' },
      { text: '-> Seq Scan on users  (actual=1840.2 ms)', color: '#f87171' },
      { text: '   Rows Removed by Filter: 492,810', color: '#fbbf24' },
      { text: '   WARN: Missing index on users(email)', color: '#fbbf24' },
      { text: '', color: '#e2e8f0' },
      { text: '// API Gateway Cache Status', color: '#64748b' },
      { text: 'GET /api/v1/checkout/summary -> MISS', color: '#f87171' },
      { text: 'Cache-Control: none (0% cache hit)', color: '#fbbf24' },
      { text: 'FIX: CREATE INDEX + Redis API Cache', color: '#34d399' },
    ];
    ctx.font = '15px monospace';
    codeLines.forEach((line, idx) => {
      ctx.fillStyle = '#475569';
      ctx.fillText(String(idx + 1).padStart(2, '0'), 30, 92 + idx * 27);
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 64, 92 + idx * 27);
    });

    // Right Telemetry Chart Pane
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(530, 58, 476, 434);
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(530, 58, 476, 434);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('Endpoint Latency (ms) — Live Stream', 552, 92);

    // Grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let gy = 120; gy <= 320; gy += 50) {
      ctx.beginPath();
      ctx.moveTo(552, gy);
      ctx.lineTo(984, gy);
      ctx.stroke();
    }

    // Latency spike curve
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const pts = [290, 282, 260, 195, 145, 165, 130, 142, 124, 150, 136];
    pts.forEach((py, idx) => {
      const px = 560 + idx * 42;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Terminal summary bar
    ctx.fillStyle = '#020617';
    ctx.fillRect(552, 344, 432, 126);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('[trace] login_p95=4280ms  checkout_p95=5120ms', 568, 376);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('[cause-1] Unoptimized SQL on users table', 568, 408);
    ctx.fillStyle = '#34d399';
    ctx.fillText('[cause-2] No API caching layer enabled', 568, 440);
  } else {
    // Secondary Monitoring Screen
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 24, 976, 464);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('Cluster Throughput & DB Connection Pool', 48, 70);

    const bars = [0.85, 0.42, 0.92, 0.38, 0.78, 0.64, 0.88, 0.48];
    bars.forEach((val, idx) => {
      const bh = val * 280;
      ctx.fillStyle = val > 0.75 ? '#ef4444' : '#14b8a6';
      ctx.fillRect(72 + idx * 112, 430 - bh, 64, bh);
    });
  }

  return finalizeColorTexture(canvas, 1, 1);
}

export function createWhiteboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1280, 640);

  // Subtle architectural grid dots
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  for (let x = 28; x < 1260; x += 28) {
    for (let y = 28; y < 620; y += 28) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Title header
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('SYSTEM ARCHITECTURE & LATENCY ROOT-CAUSE BOARD', 46, 68);

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(46, 86);
  ctx.lineTo(880, 86);
  ctx.stroke();

  // System Architecture Diagram Boxes
  const drawArchBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    border: string,
    fill: string,
    title: string,
    sub: string,
  ) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(title, x + 16, y + 36);
    ctx.fillStyle = '#475569';
    ctx.font = '16px monospace';
    ctx.fillText(sub, x + 16, y + 66);
  };

  const drawArrow = (x1: number, y1: number, x2: number, y2: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 14 * Math.cos(ang - 0.4), y2 - 14 * Math.sin(ang - 0.4));
    ctx.lineTo(x2 - 14 * Math.cos(ang + 0.4), y2 - 14 * Math.sin(ang + 0.4));
    ctx.closePath();
    ctx.fill();
  };

  drawArchBox(54, 150, 210, 92, '#2563eb', '#eff6ff', 'Client Portal', 'Login + Checkout UI');
  drawArrow(264, 196, 336, 196, '#334155');

  drawArchBox(340, 150, 230, 92, '#0284c7', '#f0f9ff', 'API Gateway', 'p95: 4.28s (TIMEOUT)');
  drawArrow(570, 180, 650, 150, '#dc2626');
  drawArrow(570, 214, 650, 290, '#d97706');

  drawArchBox(654, 112, 260, 88, '#dc2626', '#fef2f2', 'PostgreSQL DB', 'users table: SEQ SCAN');
  drawArchBox(654, 250, 260, 88, '#059669', '#ecfdf5', 'Redis API Cache', 'Status: MISSING / OFF');

  // Bullet takeaways
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Sprint Investigation Notes:', 54, 400);
  ctx.fillStyle = '#334155';
  ctx.font = '21px sans-serif';
  ctx.fillText('1. Add composite index & optimize queries on users table', 64, 442);
  ctx.fillText('2. Enable Redis response caching on auth & checkout APIs', 64, 480);
  ctx.fillText('3. Target: reduce p95 latency from 4.2s -> < 280ms', 64, 518);

  // Colorful Sticky Notes on the right
  const notes = [
    { x: 970, y: 112, w: 230, h: 126, bg: '#fef08a', rot: -0.03, l1: 'ASK DAVID', l2: 'Check SQL EXPLAIN' },
    { x: 990, y: 268, w: 230, h: 126, bg: '#bae6fd', rot: 0.025, l1: 'API CACHE', l2: 'TTL 60s on session' },
    { x: 965, y: 425, w: 235, h: 126, bg: '#fbcfe8', rot: -0.02, l1: 'SARAH REVIEW', l2: 'Submit Action Plan!' },
  ];

  notes.forEach((n) => {
    ctx.save();
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    ctx.rotate(n.rot);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(-n.w / 2 + 5, -n.h / 2 + 6, n.w, n.h);
    ctx.fillStyle = n.bg;
    ctx.fillRect(-n.w / 2, -n.h / 2, n.w, n.h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(n.l1, -n.w / 2 + 20, -10);
    ctx.fillStyle = '#334155';
    ctx.font = '19px sans-serif';
    ctx.fillText(n.l2, -n.w / 2 + 20, 26);
    ctx.restore();
  });

  return finalizeColorTexture(canvas, 1, 1);
}

export function createPlaidTexture(
  baseHex = '#1e3a5f',
  stripe1Hex = '#0f766e',
  stripe2Hex = '#e2e8f0',
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let i = 0; i < size; i += step) {
    ctx.fillStyle = stripe1Hex;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(i, 0, 10, size);
    ctx.fillRect(0, i, size, 10);

    ctx.fillStyle = stripe2Hex;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(i + 15, 0, 3, size);
    ctx.fillRect(0, i + 15, size, 3);
  }
  ctx.globalAlpha = 1;

  return finalizeColorTexture(canvas, 2, 2);
}

export function createKnitTexture(baseHex = '#475569'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 6) {
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = (x + y) % 12 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
      ctx.fillRect(x, y, 4, 4);
    }
  }

  return finalizeColorTexture(canvas, 3, 3);
}

export function createAcousticFabricTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.16)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, 0, 1, size);
  }

  return finalizeColorTexture(canvas, 3, 1);
}

export function createWallArtTexture(variant: 'bauhaus' | 'horizon' = 'bauhaus'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'bauhaus') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 640);

    // Matted paper inner field
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(38, 38, 436, 564);

    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(256, 250, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f766e';
    ctx.fillRect(116, 354, 280, 138);

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(326, 214, 50, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 640);

    const grad = ctx.createLinearGradient(0, 60, 0, 580);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e40af');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(42, 42, 428, 556);

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(256, 240, 74, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(42, 360, 428, 6);
    ctx.fillRect(42, 392, 428, 3);
  }

  return finalizeColorTexture(canvas, 1, 1);
}

export function createSkyBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#60a5fa');
  grad.addColorStop(0.45, '#bae6fd');
  grad.addColorStop(0.82, '#fef3c7');
  grad.addColorStop(1, '#f8fafc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft warm morning sun glow
  const sun = ctx.createRadialGradient(780, 150, 12, 780, 150, 190);
  sun.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
  sun.addColorStop(0.35, 'rgba(254, 243, 199, 0.45)');
  sun.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1024, 512);

  return finalizeColorTexture(canvas, 1, 1);
}

export function createBuildingFacadeTexture(tone: 'cool' | 'warm' = 'cool'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = tone === 'cool' ? '#475569' : '#64748b';
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 18;
  const padX = 6;
  const padY = 6;
  const w = (256 - padX * (cols + 1)) / cols;
  const h = (512 - padY * (rows + 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * 7 + c * 11) % 5 === 0;
      ctx.fillStyle = lit
        ? tone === 'cool'
          ? '#bae6fd'
          : '#fde68a'
        : '#334155';
      ctx.fillRect(padX + c * (w + padX), padY + r * (h + padY), w, h);
    }
  }

  return finalizeColorTexture(canvas, 1, 1);
}

let cachedCorporateFabricTex: THREE.CanvasTexture | null = null;

export function getCorporateFabricTexture(): THREE.CanvasTexture {
  if (cachedCorporateFabricTex) {
    return cachedCorporateFabricTex;
  }

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Neutral near-white base so material.color renders true tailored corporate hues
  ctx.fillStyle = '#eef1f5';
  ctx.fillRect(0, 0, size, size);

  // Fine suiting / oxford twill micro-weave
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 255, 255, 0.25)' : 'rgba(15, 23, 42, 0.045)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.035)';
    ctx.fillRect(x, 0, 2, size);
  }

  cachedCorporateFabricTex = finalizeColorTexture(canvas, 4, 4);
  return cachedCorporateFabricTex;
}

