/* Mapa Mental 3D — Nodos
   Renderiza el grafo 3D sincronizado desde la app principal.
   Arquitectura profesional con distribución física adaptativa, fuerzas personalizadas D3
   y sanitización estricta de grafos para evitar colisiones y bucles en plantillas complejas. */
import * as THREE from 'three';
import ForceGraph3D from '3d-force-graph';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import * as d3 from 'd3-force-3d';

// ---------------------------------------------------------------------------
// Utilidades de color y conversión
// ---------------------------------------------------------------------------
function hexToRgb(hex) {
  const h = (hex || '#1e40af').replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0
  };
}

function hexToRgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function mix(hex, target, amount) {
  const c = hexToRgb(hex);
  const t = hexToRgb(target);
  const r = Math.round(c.r + (t.r - c.r) * amount);
  const g = Math.round(c.g + (t.g - c.g) * amount);
  const b = Math.round(c.b + (t.b - c.b) * amount);
  return `rgb(${r},${g},${b})`;
}

const lighten = (hex, a) => mix(hex, '#ffffff', a);
const darken = (hex, a) => mix(hex, '#000000', a);

// ---------------------------------------------------------------------------
// Helpers de dibujo en Canvas (3x para HiDPI ultra nítido)
// ---------------------------------------------------------------------------
function drawHexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const hx = x + r * Math.cos(angle);
    const hy = y + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(truncated + '…').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + '…';
}

function makeCanvas(w, h, scale = 3) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  return { canvas, ctx };
}

// ---------------------------------------------------------------------------
// Renderizado de Sprites 3D (Tarjetas y Nodos nítidos)
// ---------------------------------------------------------------------------
function createNodeSprite(node, isSelected, isSearchMatch) {
  const depth = node.depth || 0;
  const title = node.name || 'Sin título';
  const icon = node.icon || '';
  const branchColor = node.branchColor || node.color || '#1e40af';

  let W, H, scaleX, scaleY;
  if (depth === 0) {
    W = 440; H = 220; scaleX = 48; scaleY = 24;
  } else if (depth === 1) {
    W = 380; H = 140; scaleX = 40; scaleY = 14.7;
  } else if (depth === 2) {
    W = 320; H = 100; scaleX = 34; scaleY = 10.6;
  } else {
    W = 280; H = 80; scaleX = 28; scaleY = 8;
  }

  const { canvas, ctx } = makeCanvas(W, H, 3);
  const cx = W / 2;
  const cy = H / 2;
  ctx.clearRect(0, 0, W, H);

  const accent = isSelected ? '#fbbf24' : isSearchMatch ? '#38bdf8' : branchColor;

  if (depth === 0) {
    // Raíz: Hexágono prominente con degradado sofisticado
    const r = 90;
    const fillFrom = isSelected ? '#fde68a' : lighten(branchColor, 0.25);
    const fillTo = isSelected ? '#b45309' : darken(branchColor, 0.4);
    const border = isSelected ? '#fef3c7' : isSearchMatch ? '#38bdf8' : 'rgba(255, 255, 255, 0.85)';

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawHexPath(ctx, cx, cy, r);
    ctx.fillStyle = fillTo;
    ctx.fill();
    ctx.restore();

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, fillFrom);
    grad.addColorStop(1, fillTo);
    drawHexPath(ctx, cx, cy, r);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = isSelected ? 6 : 3.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    drawHexPath(ctx, cx, cy, r * 0.88);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (icon) {
      ctx.font = '36px sans-serif';
      ctx.fillText(icon, cx, cy - 22);
      ctx.font = 'bold 22px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(truncateText(ctx, title, 280), cx, cy + 22);
    } else {
      ctx.font = 'bold 24px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(truncateText(ctx, title, 290), cx, cy);
    }
  } else if (depth === 1) {
    // Rama Principal: Tarjeta oscura estilizada
    const rx = 10;
    const ry = 8;
    const w = W - 20;
    const h = H - 16;
    const cornerR = 12;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    drawRoundedRectPath(ctx, rx, ry, w, h, cornerR);
    ctx.fillStyle = isSelected ? '#1c2640' : '#12192e';
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, rx, ry, w, h, cornerR);
    ctx.fillStyle = isSelected ? '#1e2942' : '#12192e';
    ctx.fill();
    ctx.lineWidth = isSelected ? 3 : isSearchMatch ? 2.5 : 1.8;
    ctx.strokeStyle = isSelected ? '#fbbf24' : isSearchMatch ? '#38bdf8' : lighten(branchColor, 0.1);
    ctx.stroke();

    ctx.save();
    drawRoundedRectPath(ctx, rx + 2, ry + 2, 8, h - 4, 4);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = isSelected ? '#fef3c7' : '#ffffff';
    const textX = rx + 24;
    const displayText = (icon ? `${icon} ` : '') + title;
    ctx.fillText(truncateText(ctx, displayText, w - 38), textX, cy);
  } else if (depth === 2) {
    // Sub-tema
    const rx = 8;
    const ry = 6;
    const w = W - 16;
    const h = H - 12;
    const cornerR = 10;

    drawRoundedRectPath(ctx, rx, ry, w, h, cornerR);
    ctx.fillStyle = isSelected ? '#1a233a' : '#0f1629';
    ctx.fill();
    ctx.lineWidth = isSelected ? 2.5 : 1.4;
    ctx.strokeStyle = isSelected ? '#fbbf24' : isSearchMatch ? '#38bdf8' : 'rgba(255, 255, 255, 0.15)';
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(rx + 18, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 16px Inter, system-ui, sans-serif';
    ctx.fillStyle = isSelected ? '#fef3c7' : '#e2e8f0';
    ctx.fillText(truncateText(ctx, (icon ? `${icon} ` : '') + title, w - 42), rx + 34, cy);
  } else {
    // Hoja
    const rx = 6;
    const ry = 4;
    const w = W - 12;
    const h = H - 8;
    const cornerR = h / 2;

    drawRoundedRectPath(ctx, rx, ry, w, h, cornerR);
    ctx.fillStyle = isSelected ? '#182038' : '#0b1020';
    ctx.fill();
    ctx.lineWidth = isSelected ? 2 : 1.2;
    ctx.strokeStyle = isSelected ? '#fbbf24' : isSearchMatch ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)';
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(rx + 16, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillStyle = isSelected ? '#fef3c7' : '#cbd5e1';
    ctx.fillText(truncateText(ctx, (icon ? `${icon} ` : '') + title, w - 36), rx + 28, cy);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.colorSpace = THREE.SRGBColorSpace;

  const spriteMaterial = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false
  });

  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

// ---------------------------------------------------------------------------
// Halo ambiental refinado (Normal blending, sin cegar)
// ---------------------------------------------------------------------------
function createHalo(color, scale) {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size, size, 2);
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, hexToRgba(color, 0.18));
  g.addColorStop(0.4, hexToRgba(color, 0.08));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    blending: THREE.NormalBlending,
    depthTest: false,
    depthWrite: false,
    fog: false
  });
  const halo = new THREE.Sprite(material);
  halo.scale.set(scale, scale, 1);
  return halo;
}

/** Objeto 3D compuesto del nodo */
function createNodeObject(node, isSelected, isSearchMatch) {
  const group = new THREE.Group();
  const branchColor = node.branchColor || node.color || '#1e40af';
  const depth = node.depth || 0;

  const sprite = createNodeSprite(node, isSelected, isSearchMatch);
  group.add(sprite);

  const haloScale = depth === 0 ? 56 : depth === 1 ? 44 : depth === 2 ? 36 : 28;
  const halo = createHalo(isSelected ? '#fbbf24' : isSearchMatch ? '#38bdf8' : branchColor, haloScale);
  halo.position.z = -2;
  group.add(halo);

  group.userData = { nodeId: node.id, nodeData: node };
  return group;
}

// ---------------------------------------------------------------------------
// Campo de estrellas atmosférico
// ---------------------------------------------------------------------------
function addStarField(scene) {
  const count = 480;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 500 + Math.random() * 400;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x94a3b8,
    size: 1.5,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    fog: false
  });
  scene.add(new THREE.Points(geometry, material));
}

// ---------------------------------------------------------------------------
// Sanitizador Profesional de Grafos (Evita conflictos, nulos y bucles)
// ---------------------------------------------------------------------------
function sanitizeGraphData(data) {
  if (!data || !Array.isArray(data.nodes)) {
    return { nodes: [], links: [] };
  }

  const validNodes = [];
  const nodeIds = new Set();

  data.nodes.forEach((n) => {
    if (n && n.id && !nodeIds.has(n.id)) {
      nodeIds.add(n.id);
      validNodes.push({
        ...n,
        name: n.name || 'Sin título',
        depth: typeof n.depth === 'number' ? n.depth : 0,
        val: typeof n.val === 'number' ? n.val : 1,
        branchColor: n.branchColor || n.color || '#1e40af',
        childCount: typeof n.childCount === 'number' ? n.childCount : 0,
        wikilinks: Array.isArray(n.wikilinks) ? n.wikilinks : []
      });
    }
  });

  const validLinks = [];
  const linkSet = new Set();

  if (Array.isArray(data.links)) {
    data.links.forEach((l) => {
      const srcId = typeof l.source === 'object' ? l.source?.id : l.source;
      const tgtId = typeof l.target === 'object' ? l.target?.id : l.target;

      if (srcId && tgtId && nodeIds.has(srcId) && nodeIds.has(tgtId) && srcId !== tgtId) {
        const key = `${srcId}->${tgtId}:${l.type || 'hierarchy'}`;
        if (!linkSet.has(key)) {
          linkSet.add(key);
          validLinks.push({
            source: srcId,
            target: tgtId,
            type: l.type || 'hierarchy',
            color: l.color || '#475569'
          });
        }
      }
    });
  }

  return { nodes: validNodes, links: validLinks };
}

// ---------------------------------------------------------------------------
// Elementos UI y Estado
// ---------------------------------------------------------------------------
const wrap = document.getElementById('graph-wrap');
const emptyState = document.getElementById('empty-state');
const statsEl = document.getElementById('stats');
const nodeCountEl = document.getElementById('node-count');

// Botones y controles
const btnBackTree = document.getElementById('btn-back-tree');
const selectLayout = document.getElementById('select-layout');
const btnRefit = document.getElementById('btn-refit');
const btnRotate = document.getElementById('btn-rotate');
const btnBloom = document.getElementById('btn-bloom');
const btnParticles = document.getElementById('btn-particles');
const btnPng = document.getElementById('btn-png');

// Buscador
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');

// Panel de detalles (Overlay)
const detailPanel = document.getElementById('detail-panel');
const detailIcon = document.getElementById('detail-icon');
const detailTitle = document.getElementById('detail-title');
const detailBadge = document.getElementById('detail-badge');
const detailTrail = document.getElementById('detail-trail');
const detailContent = document.getElementById('detail-content');
const detailChildrenChips = document.getElementById('detail-children-chips');
const detailWikilinkChips = document.getElementById('detail-wikilink-chips');
const detailClose = document.getElementById('detail-close');
const detailBtnFocus = document.getElementById('detail-btn-focus');
const detailBtnCopy = document.getElementById('detail-btn-copy');
const detailBtnEdit = document.getElementById('detail-btn-edit');

// Formulario de sub-nodo y toast
const addChildForm = document.getElementById('add-child-form');
const addChildInput = document.getElementById('add-child-input');
const toastEl = document.getElementById('toast');

let selectedId = null;
let searchQuery = '';
let autoRotate = true;
let bloomEnabled = true;
let particlesEnabled = true;
let hasData = false;
let hoverNode = null;
let currentLayout = 'force'; // 'force' | 'radial' | 'dag'
let currentGraphData = { nodes: [], links: [] };

// ---------------------------------------------------------------------------
// Inicialización del Grafo 3D (3d-force-graph)
// ---------------------------------------------------------------------------
const graph = ForceGraph3D({
  rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true }
})(wrap)
  .width(wrap.clientWidth)
  .height(wrap.clientHeight)
  .backgroundColor('#070b16')
  .nodeId('id')
  .d3VelocityDecay(0.32)
  .nodeThreeObject((node) => {
    const isSelected = node.id === selectedId;
    const isMatch = searchQuery && node.name.toLowerCase().includes(searchQuery);
    return createNodeObject(node, isSelected, isMatch);
  })
  .nodeLabel(() => '')
  .linkWidth((l) => (l.type === 'wikilink' ? 1.4 : 1.8))
  .linkColor((l) => (l.type === 'wikilink' ? '#f59e0b' : l.color || '#475569'))
  .linkOpacity((l) => (l.type === 'wikilink' ? 0.85 : 0.35))
  .linkCurvature((l) => (l.type === 'wikilink' ? 0.35 : 0.1))
  .linkDirectionalParticles((l) => (particlesEnabled && l.type === 'wikilink' ? 2 : 0))
  .linkDirectionalParticleWidth(1.5)
  .linkDirectionalParticleSpeed(0.012)
  .linkDirectionalParticleColor('#fde68a')
  .onNodeClick((node) => {
    if (!node) return;
    selectNode(node);
  })
  .onNodeHover((n) => {
    wrap.style.cursor = n ? 'pointer' : 'default';
    if (hoverNode && hoverNode.__threeObj) hoverNode.__threeObj.scale.setScalar(1);
    hoverNode = n;
    if (n && n.__threeObj) n.__threeObj.scale.setScalar(1.12);
  });

// ---------------------------------------------------------------------------
// Configuración Profesional de Fuerzas D3 Adaptativas
// ---------------------------------------------------------------------------
function configureGraphPhysics(mode) {
  currentLayout = mode;

  // Fuerza de colisión esférica por tamaño de sprite (evita traslapes)
  graph.d3Force('collide', d3.forceCollide((node) => {
    return node.depth === 0 ? 36 : node.depth === 1 ? 28 : node.depth === 2 ? 22 : 18;
  }).iterations(3));

  // Fuerza de repulsión adaptativa
  graph.d3Force('charge', d3.forceManyBody().strength((node) => {
    return node.depth === 0 ? -280 : node.depth === 1 ? -140 : -70;
  }).distanceMax(550));

  // Distancia de enlace diferenciada: jerarquía vs wikilinks
  graph.d3Force('link', d3.forceLink().id(d => d.id).distance((link) => {
    return link.type === 'wikilink' ? 140 : 65;
  }).strength((link) => {
    return link.type === 'wikilink' ? 0.15 : 0.95;
  }));

  if (mode === 'radial') {
    graph.d3Force('radial', d3.forceRadial((d) => (d.depth || 0) * 85, 0, 0, 0).strength(0.8));
    graph.d3Force('depthY', null);
  } else if (mode === 'dag') {
    graph.d3Force('radial', null);
    graph.d3Force('depthY', d3.forceY((d) => (d.depth || 0) * -70).strength(0.65));
  } else {
    graph.d3Force('radial', null);
    graph.d3Force('depthY', null);
  }

  if (typeof graph.d3AlphaTarget === 'function') {
    graph.d3AlphaTarget(0.3);
  }
}

// Inicializa las fuerzas en modo orgánico 3D
configureGraphPhysics('force');

// ---------------------------------------------------------------------------
// Atmósfera e Iluminación (Niebla + Bloom Refinado)
// ---------------------------------------------------------------------------
graph.scene().fog = new THREE.FogExp2(0x070b16, 0.0012);
addStarField(graph.scene());

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(graph.width(), graph.height()),
  0.45,   // strength
  0.45,   // radius
  0.50    // threshold
);
graph.postProcessingComposer().addPass(bloomPass);

graph.cameraPosition({ x: 0, y: -110, z: 270 }, { x: 0, y: 0, z: 0 }, 0);
if (graph.controls()) {
  graph.controls().autoRotate = autoRotate;
  graph.controls().autoRotateSpeed = 0.35;
}

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// ---------------------------------------------------------------------------
// Selección de Nodo y Transición de Cámara
// ---------------------------------------------------------------------------
function selectNode(node) {
  if (!node) return;
  selectedId = node.id;
  statsEl.textContent = `seleccionado: ${node.name}`;

  detailIcon.textContent = node.icon || '📄';
  detailTitle.textContent = node.name || 'Sin título';
  if (detailBadge) {
    detailBadge.textContent = node.depth === 0 ? 'Raíz' : `Nivel ${node.depth}`;
  }

  // Ruta dinámicamente cliqueable
  if (detailTrail) {
    detailTrail.innerHTML = '';
    const breadcrumbParts = (node.breadcrumb || node.name).split(' › ');
    breadcrumbParts.forEach((part, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.textContent = ' › ';
        detailTrail.appendChild(sep);
      }
      const item = document.createElement('span');
      item.className = 'panel-trail-item';
      item.textContent = part;
      item.addEventListener('click', () => {
        const targetNode = currentGraphData.nodes.find(n => n.name.trim().toLowerCase() === part.trim().toLowerCase());
        if (targetNode) selectNode(targetNode);
      });
      detailTrail.appendChild(item);
    });
  }

  detailContent.textContent = node.contentSnippet || 'Sin contenido adicional en esta nota.';

  // Chips de Hijos
  if (detailChildrenChips) {
    detailChildrenChips.innerHTML = '';
    const childLinks = (currentGraphData.links || []).filter(l => {
      const srcId = typeof l.source === 'object' ? l.source.id : l.source;
      return l.type === 'hierarchy' && srcId === node.id;
    });

    if (childLinks.length > 0) {
      childLinks.forEach(l => {
        const tgtId = typeof l.target === 'object' ? l.target.id : l.target;
        const childNode = currentGraphData.nodes.find(n => n.id === tgtId);
        if (childNode) {
          const chip = document.createElement('span');
          chip.className = 'chip';
          chip.textContent = (childNode.icon ? `${childNode.icon} ` : '🌿 ') + childNode.name;
          chip.addEventListener('click', () => selectNode(childNode));
          detailChildrenChips.appendChild(chip);
        }
      });
    } else {
      const emptySpan = document.createElement('span');
      emptySpan.style.fontSize = '11px';
      emptySpan.style.color = '#64748b';
      emptySpan.textContent = 'Sin sub-nodos asociados';
      detailChildrenChips.appendChild(emptySpan);
    }
  }

  // Chips de Wikilinks [[ ]]
  if (detailWikilinkChips) {
    detailWikilinkChips.innerHTML = '';
    const wikilinks = node.wikilinks || [];
    if (wikilinks.length > 0) {
      wikilinks.forEach(wTitle => {
        const targetNode = currentGraphData.nodes.find(n => n.name.trim().toLowerCase() === wTitle.trim().toLowerCase());
        const chip = document.createElement('span');
        chip.className = 'chip wikilink';
        chip.textContent = `🔗 [[${wTitle}]]`;
        if (targetNode) {
          chip.title = 'Hacer clic para enfocar este nodo enlazado';
          chip.addEventListener('click', () => selectNode(targetNode));
        } else {
          chip.style.opacity = '0.6';
          chip.title = 'Nota enlazada no encontrada';
        }
        detailWikilinkChips.appendChild(chip);
      });
    } else {
      const emptySpan = document.createElement('span');
      emptySpan.style.fontSize = '11px';
      emptySpan.style.color = '#64748b';
      emptySpan.textContent = 'Sin referencias wikilinks';
      detailWikilinkChips.appendChild(emptySpan);
    }
  }

  detailPanel.classList.add('open');

  const dist = node.depth === 0 ? 110 : node.depth === 1 ? 85 : 65;
  const targetPos = {
    x: node.x || 0,
    y: node.y || 0,
    z: node.z || 0
  };
  const cameraPos = {
    x: node.x || 0,
    y: (node.y || 0) - 15,
    z: (node.z || 0) + dist
  };
  graph.cameraPosition(cameraPos, targetPos, 850);
}

function closeDetailPanel() {
  selectedId = null;
  detailPanel.classList.remove('open');
  statsEl.textContent = `total: ${currentGraphData.nodes.length} nodos`;
}

// ---------------------------------------------------------------------------
// Aplicación de datos recibidos
// ---------------------------------------------------------------------------
function applyData(data) {
  const sanitized = sanitizeGraphData(data);
  emptyState.classList.remove('show');
  hasData = true;
  currentGraphData = sanitized;
  graph.graphData(sanitized);

  const n = sanitized.nodes.length;
  const l = sanitized.links.length;
  nodeCountEl.textContent = `${n} nodos · ${l} enlaces`;

  if (!hasFitted) {
    hasFitted = true;
    setTimeout(() => graph.zoomToFit(700, 55), 1000);
  }
}

// ---------------------------------------------------------------------------
// Sincronización en vivo (BroadcastChannel + LocalStorage + Poll HTTP)
// ---------------------------------------------------------------------------
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nodos-graph-sync') : null;

if (channel) {
  channel.onmessage = (event) => {
    if (event.data && event.data.nodes) {
      applyData(event.data);
    }
  };
}

window.addEventListener('storage', (e) => {
  if (e.key === 'nodos_graph_data' && e.newValue) {
    try {
      applyData(JSON.parse(e.newValue));
    } catch {}
  }
});

function loadLocalGraphData() {
  try {
    const local = localStorage.getItem('nodos_graph_data');
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed && parsed.nodes) {
        applyData(parsed);
        return true;
      }
    }
  } catch {}
  return false;
}

let hasFitted = false;
let lastSig = '';

async function poll() {
  try {
    const res = await fetch('/graph.json?v=' + Date.now(), { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const sig = JSON.stringify(data);
      if (sig !== lastSig) {
        lastSig = sig;
        applyData(data);
      }
      if (!selectedId && !searchQuery) {
        const time = new Date().toLocaleTimeString('es-ES');
        statsEl.textContent = `sincronizado ${time} · ${data.nodes.length} nodos`;
      }
      return;
    }
  } catch {}

  if (!hasData) {
    const loaded = loadLocalGraphData();
    if (!loaded) {
      emptyState.classList.add('show');
      statsEl.textContent = 'esperando datos del árbol…';
    }
  }
}

// ---------------------------------------------------------------------------
// Redimensionado y Controles UI
// ---------------------------------------------------------------------------
const ro = new ResizeObserver(() => {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w > 0 && h > 0) {
    graph.width(w).height(h);
    bloomPass.setSize(w, h);
  }
});
ro.observe(wrap);

// Buscador
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  searchClear.style.display = searchQuery ? 'block' : 'none';

  if (!currentGraphData.nodes) return;

  const matches = currentGraphData.nodes.filter(n => n.name.toLowerCase().includes(searchQuery));
  if (searchQuery) {
    statsEl.textContent = `búsqueda: ${matches.length} coincidencia(s)`;
    if (matches.length === 1) {
      selectNode(matches[0]);
    }
  } else {
    statsEl.textContent = `total: ${currentGraphData.nodes.length} nodos`;
  }

  graph.nodeThreeObject((node) => {
    const isSelected = node.id === selectedId;
    const isMatch = searchQuery && node.name.toLowerCase().includes(searchQuery);
    return createNodeObject(node, isSelected, isMatch);
  });
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  searchClear.style.display = 'none';
  statsEl.textContent = `total: ${currentGraphData.nodes.length} nodos`;
  graph.nodeThreeObject((node) => createNodeObject(node, node.id === selectedId, false));
});

// Selector de Algoritmo de Distribución 3D
if (selectLayout) {
  selectLayout.addEventListener('change', (e) => {
    configureGraphPhysics(e.target.value);
    showToast(`Distribución 3D: ${e.target.options[e.target.selectedIndex].text}`);
  });
}

// Botones de control
btnRefit.addEventListener('click', () => {
  closeDetailPanel();
  graph.cameraPosition({ x: 0, y: -110, z: 270 }, { x: 0, y: 0, z: 0 }, 500);
  setTimeout(() => graph.zoomToFit(400, 55), 520);
});

btnRotate.addEventListener('click', () => {
  autoRotate = !autoRotate;
  if (graph.controls()) graph.controls().autoRotate = autoRotate;
  btnRotate.textContent = `⟳ auto-rotar: ${autoRotate ? 'on' : 'off'}`;
  btnRotate.classList.toggle('active', autoRotate);
});

btnBloom.addEventListener('click', () => {
  bloomEnabled = !bloomEnabled;
  bloomPass.enabled = bloomEnabled;
  btnBloom.textContent = `✨ Luces: ${bloomEnabled ? 'On' : 'Off'}`;
  btnBloom.classList.toggle('active', bloomEnabled);
});

btnParticles.addEventListener('click', () => {
  particlesEnabled = !particlesEnabled;
  btnParticles.textContent = `⚡ Partículas: ${particlesEnabled ? 'On' : 'Off'}`;
  btnParticles.classList.toggle('active', particlesEnabled);
  graph.linkDirectionalParticles((l) => (particlesEnabled && l.type === 'wikilink' ? 2 : 0));
});

btnPng.addEventListener('click', () => {
  const canvas = wrap.querySelector('canvas');
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = 'nodos-grafo-3d.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

if (btnBackTree) {
  btnBackTree.addEventListener('click', () => {
    if (window.opener && !window.opener.closed) {
      window.opener.focus();
    } else {
      window.location.href = '/';
    }
  });
}

detailClose.addEventListener('click', closeDetailPanel);
detailBtnFocus.addEventListener('click', () => {
  if (selectedId && currentGraphData.nodes) {
    const node = currentGraphData.nodes.find(n => n.id === selectedId);
    if (node) selectNode(node);
  }
});

if (detailBtnCopy) {
  detailBtnCopy.addEventListener('click', () => {
    if (!selectedId || !currentGraphData.nodes) return;
    const node = currentGraphData.nodes.find(n => n.id === selectedId);
    if (!node) return;

    const textToCopy = `# ${node.name}\n\n${node.contentSnippet || ''}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('¡Resumen copiado al portapapeles!');
      }).catch(() => {
        showToast('No se pudo copiar');
      });
    } else {
      showToast('Copia no soportada en este navegador');
    }
  });
}

if (addChildForm) {
  addChildForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = addChildInput ? addChildInput.value.trim() : '';
    if (!title || !selectedId) return;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel('nodos-add-child');
        ch.postMessage({ parentId: selectedId, title });
      } catch {}
    }
    showToast(`Sub-nodo "${title}" creado`);
    if (addChildInput) addChildInput.value = '';
  });
}

if (detailBtnEdit) {
  detailBtnEdit.addEventListener('click', () => {
    if (selectedId) {
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel('nodos-select-node');
          ch.postMessage({ nodeId: selectedId });
        } catch {}
      }
      if (window.opener && !window.opener.closed) {
        window.opener.focus();
      } else {
        window.location.href = '/';
      }
    }
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (detailPanel.classList.contains('open')) {
      closeDetailPanel();
    }
  }
});

// Arranque
loadLocalGraphData();
poll();
setInterval(poll, 1500);
