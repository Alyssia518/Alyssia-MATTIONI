/* ================================================================
   ÉCRAN DE CHARGEMENT — version fiabilisée
================================================================ */
const loadingContainer = document.getElementById('loadingContainer');
const mainContent = document.getElementById('mainContent');
const loadingVideo = document.getElementById('loadingVideo');

let pageInitialized = false;
let loadingHidden = false;

function hideLoading() {
  if (loadingHidden || !loadingContainer || !mainContent) return;
  loadingHidden = true;
  loadingContainer.classList.add('fade-out');
  setTimeout(() => {
    loadingContainer.style.display = 'none';
    mainContent.classList.add('show');
    document.body.style.overflow = 'hidden';
    if (!pageInitialized) {
      pageInitialized = true;
      initPage();
    }
  }, 500);
}

const introAlreadyPlayed = sessionStorage.getItem('introPlayed') === 'true';

if (introAlreadyPlayed) {
  loadingHidden = true;
  if (loadingContainer) loadingContainer.style.display = 'none';
  if (mainContent) mainContent.classList.add('show');
  document.body.style.overflow = 'hidden';
  pageInitialized = true;
  initPage();
} else {
  sessionStorage.setItem('introPlayed', 'true');

  if (loadingVideo) {
    loadingVideo.addEventListener('ended', hideLoading);
    loadingVideo.addEventListener('error', hideLoading);
    if (loadingVideo.play) {
      const p = loadingVideo.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  // Fallback : max 8 s
  setTimeout(hideLoading, 8000);
}

/* ------------------------------------------------------------------
   Tracé organique
------------------------------------------------------------------- */
function organicConnectorPath(x1, y1, x2, y2) {
  let x = x1;
  let y = y1;
  let wander = 0;
  const points = [`M${x.toFixed(1)},${y.toFixed(1)}`];

  let guard = 0;
  while (guard++ < 400) {
    const remaining = Math.hypot(x2 - x, y2 - y);
    const stepLen = 14 + Math.random() * 10;

    if (remaining <= stepLen) {
      points.push(`L${x2.toFixed(1)},${y2.toFixed(1)}`);
      break;
    }

    const base = Math.atan2(y2 - y, x2 - x);
    wander += (Math.random() - 0.5) * 0.8;
    wander = Math.max(-1.1, Math.min(1.1, wander));

    const calm = Math.min(1, remaining / 90);
    const angle = base + wander * calm;

    x += Math.cos(angle) * stepLen;
    y += Math.sin(angle) * stepLen;
    points.push(`L${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return points.join(' ');
}

/* ------------------------------------------------------------------
   Placement en bazar des boutons (positions en %)
------------------------------------------------------------------- */
const DESKTOP_POSITIONS = [
  { x: 8,  y: 18 },
  { x: 32, y: 62 },
  { x: 52, y: 12 },
  { x: 74, y: 55 },
  { x: 88, y: 22 },
];

const MOBILE_POSITIONS = [
  { x: 10, y: 10 },
  { x: 45, y: 28 },
  { x: 8,  y: 50 },
  { x: 50, y: 70 },
  { x: 15, y: 88 },
];

function placeTrackerItems() {
  const tracker = document.getElementById('trackerNodes');
  const nodes = document.querySelectorAll('.tracker-item');
  if (!tracker || !nodes.length) return;

  const isMobile = window.innerWidth <= 768;
  const positions = isMobile ? MOBILE_POSITIONS : DESKTOP_POSITIONS;

  nodes.forEach((node, i) => {
    const pos = positions[i % positions.length];
    node.style.left = pos.x + '%';
    node.style.top = pos.y + '%';
    // On centre le bouton sur son point
    node.style.transform = 'translate(-50%, -50%)';
  });
}

/* ------------------------------------------------------------------
   Connecteurs hub → chaque bouton
------------------------------------------------------------------- */
function drawTrackerConnectors() {
  const wrap = document.getElementById('trackerWrap');
  const hub = document.getElementById('trackerHub');
  const svg = document.getElementById('trackerSvg');
  const nodes = document.querySelectorAll('.tracker-item');
  if (!wrap || !hub || !svg || !nodes.length) return;

  svg.querySelectorAll('path.connector, path.connector-signal').forEach((p) => p.remove());

  const wrapRect = wrap.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');

  const hubRect = hub.getBoundingClientRect();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svgNS = 'http://www.w3.org/2000/svg';

  const hubX = hubRect.left + hubRect.width / 2 - wrapRect.left;
  const hubY = hubRect.top + hubRect.height / 2 - wrapRect.top;

  nodes.forEach((node, i) => {
    const nodeRect = node.getBoundingClientRect();
    // On vise le centre du bouton
    const targetX = nodeRect.left + nodeRect.width / 2 - wrapRect.left;
    const targetY = nodeRect.top + nodeRect.height / 2 - wrapRect.top;

    const d = organicConnectorPath(hubX, hubY, targetX, targetY);

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'connector');
    svg.appendChild(path);

    if (!reduceMotion) {
      const signal = document.createElementNS(svgNS, 'path');
      signal.setAttribute('d', 'M0,0 L2.6,-3.1 A4,4 0 1,0 2.6,3.1 Z');
      signal.setAttribute('class', 'connector-signal');
      const anim = document.createElementNS(svgNS, 'animateMotion');
      anim.setAttribute('dur', '2.5s');
      anim.setAttribute('begin', `${i * 0.3}s`);
      anim.setAttribute('repeatCount', 'indefinite');
      anim.setAttribute('rotate', 'auto');
      anim.setAttribute('path', d);
      signal.appendChild(anim);
      svg.appendChild(signal);
    }
  });
}

/* ------------------------------------------------------------------
   Motif organique du fond (avec arrêt sur les boutons)
------------------------------------------------------------------- */
function drawOrganicMotif(svgId, W, H, opts) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById(svgId);
  if (!svg) return;
  svg.innerHTML = '';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STRANDS = opts.strands;
  const BUBBLES = opts.bubbles;
  const convergeY = opts.convergeY;
  const convergeStrength = opts.convergeStrength;
  const stops = opts.stops || [];
  const STOP_RADIUS = opts.stopRadius || 30;

  function hitStop(x, y) {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      if (Math.hypot(x - s.x, y - s.y) < STOP_RADIUS) return i;
    }
    return -1;
  }

  const signalStrands = new Set();
  for (let s = 0; s < STRANDS; s++) {
    if (s % 3 === 1) signalStrands.add(s);
  }

  for (let s = 0; s < STRANDS; s++) {
    let x = -10;
    let y = 15 + Math.random() * (H - 30);
    let angle = 0;
    const points = [`M${x.toFixed(1)},${y.toFixed(1)}`];

    while (x < W + 10) {
      const stepLen = 14 + Math.random() * 10;
      angle += (Math.random() - 0.5) * 0.8;
      angle = Math.max(-1.1, Math.min(1.1, angle));
      x += Math.cos(angle) * stepLen;
      y += Math.sin(angle) * stepLen;
      y = Math.max(6, Math.min(H - 6, y));
      const pull = Math.exp(-((x - W / 2) ** 2) / (W * 43)) * convergeStrength;
      y = y * (1 - pull) + convergeY * pull;
      points.push(`L${x.toFixed(1)},${y.toFixed(1)}`);

      if (hitStop(x, y) !== -1) break;
    }

    const d = points.join(' ');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke-width', (0.55 + Math.random() * 0.25).toFixed(2));
    path.setAttribute('opacity', (0.85 + Math.random() * 0.15).toFixed(2));
    if (signalStrands.has(s)) {
      path.setAttribute('stroke-dasharray', '2.5 4');
    }
    svg.appendChild(path);

    if (signalStrands.has(s) && !reduceMotion && d) {
      const signal = document.createElementNS(svgNS, 'path');
      signal.setAttribute('d', 'M0,0 L1.9,-2.3 A3,3 0 1,0 1.9,2.3 Z');
      signal.setAttribute('class', 'is-dot');
      signal.setAttribute('opacity', '0.4');
      const anim = document.createElementNS(svgNS, 'animateMotion');
      anim.setAttribute('dur', `${3.5 + Math.random()}s`);
      anim.setAttribute('repeatCount', 'indefinite');
      anim.setAttribute('rotate', 'auto');
      anim.setAttribute('path', d);
      signal.appendChild(anim);
      svg.appendChild(signal);
    }
  }

  for (let i = 0; i < BUBBLES; i++) {
    const cx = Math.random() * W;
    let cy = 8 + Math.random() * (H - 16);
    const pull = Math.exp(-((cx - W / 2) ** 2) / (W * 43)) * (convergeStrength * 0.8);
    cy = cy * (1 - pull) + convergeY * pull;
    if (hitStop(cx, cy) !== -1) continue;

    const r = opts.pacman ? 4 + Math.random() * 11 : 1.5 + Math.random() * 9;
    const isDot = Math.random() < (opts.pacman ? 0.6 : 0.3);

    if (opts.pacman && isDot) {
      const facing = Math.random() * Math.PI * 2;
      const mouth = (40 + Math.random() * 15) * (Math.PI / 180);
      const a1 = facing - mouth;
      const a2 = facing + mouth;
      const p1x = cx + Math.cos(a1) * r;
      const p1y = cy + Math.sin(a1) * r;
      const p2x = cx + Math.cos(a2) * r;
      const p2y = cy + Math.sin(a2) * r;
      const pac = document.createElementNS(svgNS, 'path');
      pac.setAttribute(
        'd',
        `M${cx.toFixed(1)},${cy.toFixed(1)} L${p1x.toFixed(1)},${p1y.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 1,0 ${p2x.toFixed(1)},${p2y.toFixed(1)} Z`
      );
      pac.setAttribute('class', 'is-dot');
      pac.setAttribute('opacity', '0.3');
      svg.appendChild(pac);
      continue;
    }

    const circle = document.createElementNS(svgNS, 'circle');
    circle.setAttribute('cx', cx.toFixed(1));
    circle.setAttribute('cy', cy.toFixed(1));
    circle.setAttribute('r', r.toFixed(1));
    circle.setAttribute('stroke-width', isDot ? '0' : (0.55 + Math.random() * 0.3).toFixed(2));
    circle.setAttribute('opacity', '0.3');
    if (isDot) circle.setAttribute('class', 'is-dot');
    svg.appendChild(circle);

    if (!isDot && Math.random() < 0.3) {
      const inner = document.createElementNS(svgNS, 'circle');
      inner.setAttribute('cx', cx.toFixed(1));
      inner.setAttribute('cy', cy.toFixed(1));
      inner.setAttribute('r', (r * 0.55).toFixed(1));
      inner.setAttribute('stroke-width', '0.5');
      inner.setAttribute('opacity', '0.3');
      svg.appendChild(inner);
    }
  }
}

/* ------------------------------------------------------------------
   Stops (positions des boutons) dans le viewBox du SVG
------------------------------------------------------------------- */
function getStopsForSvg(svgId, W, H) {
  const svg = document.getElementById(svgId);
  const nodes = document.querySelectorAll('.tracker-item');
  if (!svg || !nodes.length) return [];

  const svgRect = svg.getBoundingClientRect();
  if (!svgRect.width || !svgRect.height) return [];

  const scaleX = W / svgRect.width;
  const scaleY = H / svgRect.height;

  const stops = [];
  nodes.forEach((node) => {
    const r = node.getBoundingClientRect();
    const px = r.left + r.width / 2 - svgRect.left;
    const py = r.top + r.height / 2 - svgRect.top;
    stops.push({ x: px * scaleX, y: py * scaleY });
  });
  return stops;
}

function generateTrackerMotif() {
  const section = document.getElementById('trackerSection');
  const svg = document.getElementById('trackerMotif');
  if (!section || !svg) return;

  const rect = svg.getBoundingClientRect();
  const W = Math.max(280, Math.round(rect.width || section.offsetWidth));
  const H = Math.max(260, Math.round(rect.height || section.offsetHeight));

  const stops = getStopsForSvg('trackerMotif', W, H);

  drawOrganicMotif('trackerMotif', W, H, {
    strands: 4,
    bubbles: 10,
    convergeY: H * 0.5,
    convergeStrength: 0.2,
    pacman: true,
    stops,
    stopRadius: 32,
  });
}

function generateBackgroundMotif() {
  const svg = document.getElementById('bgMotif');
  if (!svg) return;

  const rect = svg.getBoundingClientRect();
  const W = Math.max(280, Math.round(rect.width || window.innerWidth));
  const H = Math.max(260, Math.round(rect.height || window.innerHeight));

  const stops = getStopsForSvg('bgMotif', W, H);

  drawOrganicMotif('bgMotif', W, H, {
    strands: 4,
    bubbles: 10,
    convergeY: H * 0.5,
    convergeStrength: 0.2,
    pacman: true,
    stops,
    stopRadius: 32,
  });
}

/* ------------------------------------------------------------------
   Init
------------------------------------------------------------------- */
function initPage() {
  placeTrackerItems();

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      placeTrackerItems();
      drawTrackerConnectors();
      generateTrackerMotif();
      generateBackgroundMotif();
    })
  );

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      placeTrackerItems();
      drawTrackerConnectors();
      generateTrackerMotif();
      generateBackgroundMotif();
    }, 150);
  });
}
