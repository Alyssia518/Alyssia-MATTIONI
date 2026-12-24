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
  const isMobile = window.innerWidth <= 768;

  nodes.forEach((node, i) => {
    const nodeRect = node.getBoundingClientRect();
    let targetX, targetY;

    if (isMobile) {
      // On vise le petit point d'ancrage (::before) à gauche du texte
      const onLeft = i % 2 === 0;
      targetX = onLeft
        ? nodeRect.left - wrapRect.left
        : nodeRect.right - wrapRect.left;
      targetY = nodeRect.top + nodeRect.height / 2 - wrapRect.top;
    } else {
      // On vise le haut du texte, légèrement décalé vers le point d'ancrage
      targetX = nodeRect.left + 3 - wrapRect.left;
      targetY = nodeRect.top + nodeRect.height / 2 - wrapRect.top;
    }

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
