import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ForceGraph3D from '3d-force-graph';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import * as d3 from 'd3-force-3d';
import { useNodeStore } from '../../store/nodeStore';
import type { GraphNode, GraphData } from '../../types';

// ---------------------------------------------------------------------------
// Helpers de Color y Canvas
// ---------------------------------------------------------------------------
function hexToRgb(hex: string) {
  const h = (hex || '#1e40af').replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0
  };
}

function hexToRgba(hex: string, alpha: number) {
  const c = hexToRgb(hex);
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function mix(hex: string, target: string, amount: number) {
  const c = hexToRgb(hex);
  const t = hexToRgb(target);
  const r = Math.round(c.r + (t.r - c.r) * amount);
  const g = Math.round(c.g + (t.g - c.g) * amount);
  const b = Math.round(c.b + (t.b - c.b) * amount);
  return `rgb(${r},${g},${b})`;
}

const lighten = (hex: string, a: number) => mix(hex, '#ffffff', a);
const darken = (hex: string, a: number) => mix(hex, '#000000', a);

function drawHexPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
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

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(truncated + '…').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + '…';
}

function makeCanvas(w: number, h: number, scale = 3) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  return { canvas, ctx };
}

// ---------------------------------------------------------------------------
// Creación de Sprites de Nodos (HiDPI 3x)
// ---------------------------------------------------------------------------
function createNodeSprite(node: GraphNode, isSelected: boolean, isSearchMatch: boolean) {
  const depth = node.depth || 0;
  const title = node.name || 'Sin título';
  const icon = node.icon || '';
  const branchColor = node.branchColor || node.color || '#1e40af';

  let W: number, H: number, scaleX: number, scaleY: number;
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
    const rx = 10; const ry = 8; const w = W - 20; const h = H - 16; const cornerR = 12;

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
    const rx = 8; const ry = 6; const w = W - 16; const h = H - 12; const cornerR = 10;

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
    const rx = 6; const ry = 4; const w = W - 12; const h = H - 8; const cornerR = h / 2;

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

function createHalo(color: string, scale: number) {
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

function createNodeObject(node: GraphNode, isSelected: boolean, isSearchMatch: boolean) {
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

function addStarField(scene: THREE.Scene) {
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

// Componente React Principal
export default function Map3DView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  const { getGraphData, setViewMode, selectNode: selectStoreNode, addChild } = useNodeStore();

  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [layoutMode, setLayoutMode] = useState<'force' | 'radial' | 'dag'>('force');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [addChildTitle, setAddChildTitle] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const data = getGraphData();

    const instance = (ForceGraph3D as any)({
      rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true }
    })(containerRef.current)
      .width(containerRef.current.clientWidth)
      .height(containerRef.current.clientHeight)
      .backgroundColor('#070b16')
      .nodeId('id')
      .d3VelocityDecay(0.32)
      .nodeThreeObject((node: GraphNode) => {
        const isSelected = selectedNode?.id === node.id;
        const isMatch = searchQuery ? node.name.toLowerCase().includes(searchQuery) : false;
        return createNodeObject(node, isSelected, isMatch);
      })
      .nodeLabel(() => '')
      .linkWidth((l: any) => (l.type === 'wikilink' ? 1.4 : 1.8))
      .linkColor((l: any) => (l.type === 'wikilink' ? '#f59e0b' : l.color || '#475569'))
      .linkOpacity((l: any) => (l.type === 'wikilink' ? 0.85 : 0.35))
      .linkCurvature((l: any) => (l.type === 'wikilink' ? 0.35 : 0.1))
      .linkDirectionalParticles((l: any) => (particlesEnabled && l.type === 'wikilink' ? 2 : 0))
      .linkDirectionalParticleWidth(1.5)
      .linkDirectionalParticleSpeed(0.012)
      .linkDirectionalParticleColor('#fde68a')
      .onNodeClick((node: GraphNode) => {
        if (!node) return;
        setSelectedNode(node);
        selectStoreNode(node.id);
        
        const dist = node.depth === 0 ? 110 : node.depth === 1 ? 85 : 65;
        const targetPos = { x: (node as any).x || 0, y: (node as any).y || 0, z: (node as any).z || 0 };
        const cameraPos = { x: (node as any).x || 0, y: ((node as any).y || 0) - 15, z: ((node as any).z || 0) + dist };
        instance.cameraPosition(cameraPos, targetPos, 850);
      });

    // Configurar fuerzas
    instance.d3Force('collide', d3.forceCollide((node: any) => {
      return node.depth === 0 ? 36 : node.depth === 1 ? 28 : node.depth === 2 ? 22 : 18;
    }).iterations(3));

    instance.d3Force('charge', d3.forceManyBody().strength((node: any) => {
      return node.depth === 0 ? -280 : node.depth === 1 ? -140 : -70;
    }).distanceMax(550));

    instance.d3Force('link', d3.forceLink().id((d: any) => d.id).distance((link: any) => {
      return link.type === 'wikilink' ? 140 : 65;
    }).strength((link: any) => {
      return link.type === 'wikilink' ? 0.15 : 0.95;
    }));

    // Entorno 3D y Bloom
    instance.scene().fog = new THREE.FogExp2(0x070b16, 0.0012);
    addStarField(instance.scene());

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(instance.width(), instance.height()),
      0.45, 0.45, 0.50
    );
    instance.postProcessingComposer().addPass(bloomPass);
    bloomPassRef.current = bloomPass;

    instance.cameraPosition({ x: 0, y: -110, z: 270 }, { x: 0, y: 0, z: 0 }, 0);
    if (instance.controls()) {
      instance.controls().autoRotate = autoRotate;
      instance.controls().autoRotateSpeed = 0.35;
    }

    instance.graphData(data);
    graphRef.current = instance;

    setTimeout(() => instance.zoomToFit(700, 55), 600);

    // Redimensionado
    const handleResize = () => {
      if (containerRef.current && instance) {
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        instance.width(w).height(h);
        bloomPass.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    // Suscripción al store para actualización en vivo
    const unsub = useNodeStore.subscribe(() => {
      if (graphRef.current) {
        graphRef.current.graphData(useNodeStore.getState().getGraphData());
      }
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      unsub();
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, []);

  // Cambios de modo de físicas D3 en vivo (Seguro, sin invalidar el motor)
  useEffect(() => {
    if (!graphRef.current) return;
    if (layoutMode === 'radial') {
      graphRef.current.d3Force('radial', d3.forceRadial((d: any) => (d.depth || 0) * 85, 0, 0, 0).strength(0.8));
      graphRef.current.d3Force('depthY', null);
    } else if (layoutMode === 'dag') {
      graphRef.current.d3Force('radial', null);
      graphRef.current.d3Force('depthY', d3.forceY((d: any) => (d.depth || 0) * -70).strength(0.65));
    } else {
      graphRef.current.d3Force('radial', null);
      graphRef.current.d3Force('depthY', null);
    }
    if (typeof graphRef.current.d3AlphaTarget === 'function') {
      graphRef.current.d3AlphaTarget(0.3);
    }
  }, [layoutMode]);

  useEffect(() => {
    if (graphRef.current && graphRef.current.controls()) {
      graphRef.current.controls().autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    if (bloomPassRef.current) {
      bloomPassRef.current.enabled = bloomEnabled;
    }
  }, [bloomEnabled]);

  const handleAddChildSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNode || !addChildTitle.trim()) return;
    const newId = addChild(selectedNode.id, addChildTitle.trim(), '');
    selectStoreNode(newId);
    showToast(`Sub-nodo "${addChildTitle}" creado`);
    setAddChildTitle('');
  };

  const handleCopyNode = () => {
    if (!selectedNode) return;
    const textToCopy = `# ${selectedNode.name}\n\n${selectedNode.contentSnippet || ''}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast('¡Resumen copiado al portapapeles!');
    }).catch(() => {
      showToast('No se pudo copiar');
    });
  };

  const handleCapturePng = () => {
    if (!containerRef.current) return;
    const canvas = containerRef.current.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'nodos-grafo-3d.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const currentGraph = getGraphData();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#070b16', color: '#e6ebf5', fontFamily: 'Inter, sans-serif', position: 'relative', overflow: 'hidden' }}>
      {/* Topbar superior */}
      <header style={{ height: 50, background: 'rgba(7, 11, 22, 0.92)', backdropFilter: 'blur(14px)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', zIndex: 10 }}>
        <button
          onClick={() => setViewMode('editor')}
          style={{ background: 'rgba(63, 148, 132, 0.22)', border: '1px solid #3f9484', color: '#ffffff', fontWeight: 600, fontSize: 12, padding: '6px 14px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <span>🌳</span>
          <span>Volver al Árbol</span>
        </button>

        <div style={{ fontFamily: 'Fraunces, serif', fontStyle: 'italic', fontWeight: 500, fontSize: 15.5, paddingRight: 12, borderRight: '1px solid rgba(255, 255, 255, 0.08)', color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
          🧠 Mapa 3D
        </div>

        {/* Buscador */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: 220 }}>
          <span style={{ position: 'absolute', left: 8, fontSize: 11, color: '#7c88a8', pointerEvents: 'none' }}>🔍</span>
          <input
            type="text"
            placeholder="Buscar nodo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', height: 28, background: 'rgba(26, 34, 64, 0.6)', border: '1px solid rgba(255, 255, 255, 0.16)', borderRadius: 6, padding: '0 24px 0 28px', fontSize: 12, color: '#fff', outline: 'none' }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: 6, background: 'none', border: 'none', color: '#7c88a8', cursor: 'pointer', fontSize: 12 }}>✕</button>
          )}
        </div>

        <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, color: '#7c88a8', flex: 1 }}>
          {selectedNode ? `seleccionado: ${selectedNode.name}` : `total: ${currentGraph.nodes.length} nodos`}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <select
            value={layoutMode}
            onChange={(e) => setLayoutMode(e.target.value as any)}
            style={{ background: 'rgba(26, 34, 64, 0.85)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 8px', fontSize: 11.5, fontFamily: 'IBM Plex Mono, monospace', cursor: 'pointer', outline: 'none' }}
          >
            <option value="force">🌐 3D Orgánico</option>
            <option value="radial">🎯 3D Concentrico</option>
            <option value="dag">🌳 3D Jerárquico</option>
          </select>

          <button onClick={() => setBloomEnabled(!bloomEnabled)} style={{ background: bloomEnabled ? 'rgba(63, 148, 132, 0.25)' : 'rgba(26, 34, 64, 0.7)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 10px', fontSize: 11.5, cursor: 'pointer' }}>
            ✨ Luces: {bloomEnabled ? 'On' : 'Off'}
          </button>
          <button onClick={() => setParticlesEnabled(!particlesEnabled)} style={{ background: particlesEnabled ? 'rgba(63, 148, 132, 0.25)' : 'rgba(26, 34, 64, 0.7)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 10px', fontSize: 11.5, cursor: 'pointer' }}>
            ⚡ Partículas: {particlesEnabled ? 'On' : 'Off'}
          </button>
          <button onClick={() => setAutoRotate(!autoRotate)} style={{ background: autoRotate ? 'rgba(63, 148, 132, 0.25)' : 'rgba(26, 34, 64, 0.7)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 10px', fontSize: 11.5, cursor: 'pointer' }}>
            ⟳ auto-rotar: {autoRotate ? 'on' : 'off'}
          </button>
          <button onClick={() => { setSelectedNode(null); graphRef.current?.zoomToFit(400, 55); }} style={{ background: 'rgba(26, 34, 64, 0.7)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 10px', fontSize: 11.5, cursor: 'pointer' }}>
            🎯 centrar
          </button>
          <button onClick={handleCapturePng} style={{ background: '#2b6e63', border: '1px solid #3f9484', color: '#fff', borderRadius: 6, padding: '5px 10px', fontSize: 11.5, cursor: 'pointer', fontWeight: 600 }}>
            📷 Captura
          </button>
        </div>
      </header>

      {/* Sub-header de Leyenda */}
      <div style={{
        display: 'flex', gap: 16, padding: '6px 16px', fontSize: 11,
        fontFamily: 'IBM Plex Mono, monospace', color: '#7c88a8',
        background: 'rgba(7, 11, 22, 0.65)', backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)', alignItems: 'center', flexWrap: 'wrap', zIndex: 5
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <i style={{ width: 11, height: 11, display: 'inline-block', background: '#34d399', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
          raíz
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <i style={{ width: 11, height: 11, display: 'inline-block', background: '#38bdf8', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
          rama
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <i style={{ width: 16, height: 2, display: 'inline-block', background: '#d9a441', borderRadius: 2 }} />
          enlace [[ ]]
        </span>
        <span style={{ flex: 1 }} />
        <span>{currentGraph.nodes.length} nodos · {currentGraph.links.length} enlaces</span>
      </div>

      {/* Contenedor del Grafo 3D */}
      <div ref={containerRef} style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }} />

      {/* OVERLAY FLOTANTE DINÁMICO DEL NODO */}
      {selectedNode && (
        <div style={{
          position: 'fixed', top: 66, right: 20, width: 360, maxHeight: 'calc(100vh - 86px)',
          background: 'rgba(13, 19, 38, 0.88)', backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255, 255, 255, 0.16)', borderRadius: 16,
          boxShadow: '0 24px 50px rgba(0, 0, 0, 0.75)', padding: 18,
          display: 'flex', flexDirection: 'column', gap: 12, zIndex: 9999, overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
              <span style={{ fontSize: 26, background: 'rgba(255,255,255,0.06)', padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
                {selectedNode.icon || '📄'}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#fff', margin: 0, lineHeight: 1.3 }}>{selectedNode.name}</h3>
                <span style={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace', color: '#3f9484', background: 'rgba(63, 148, 132, 0.18)', padding: '2px 7px', borderRadius: 4, width: 'fit-content', border: '1px solid rgba(63, 148, 132, 0.3)' }}>
                  {selectedNode.depth === 0 ? 'Raíz' : `Nivel ${selectedNode.depth}`}
                </span>
              </div>
            </div>
            <button onClick={() => setSelectedNode(null)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#7c88a8', fontSize: 14, cursor: 'pointer', padding: '4px 8px', borderRadius: 6 }}>✕</button>
          </div>

          {/* Ruta interactiva */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, color: '#94a3b8', background: 'rgba(7, 11, 22, 0.6)', padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            {(selectedNode.breadcrumb || selectedNode.name).split(' › ').map((part, idx, arr) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span> › </span>}
                <span
                  onClick={() => {
                    const target = currentGraph.nodes.find(n => n.name.trim().toLowerCase() === part.trim().toLowerCase());
                    if (target) setSelectedNode(target);
                  }}
                  style={{ color: '#3f9484', cursor: 'pointer', textDecoration: 'none' }}
                >
                  {part}
                </span>
              </React.Fragment>
            ))}
          </div>

          <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.55, maxHeight: 140, overflowY: 'auto', background: 'rgba(7, 11, 22, 0.6)', padding: 12, borderRadius: 8, border: '1px solid rgba(255,255,255,0.06)' }}>
            {selectedNode.contentSnippet || 'Sin contenido adicional en esta nota.'}
          </div>

          {/* Sub-nodos (Hijos) */}
          <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10.5, color: '#7c88a8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Sub-nodos (Hijos)</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxHeight: 90, overflowY: 'auto' }}>
            {currentGraph.links.filter(l => l.type === 'hierarchy' && l.source === selectedNode.id).map(l => {
              const childNode = currentGraph.nodes.find(n => n.id === l.target);
              if (!childNode) return null;
              return (
                <span
                  key={childNode.id}
                  onClick={() => setSelectedNode(childNode)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 8px', borderRadius: 5, background: 'rgba(30, 42, 74, 0.6)', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#cbd5e1', cursor: 'pointer' }}
                >
                  {(childNode.icon ? `${childNode.icon} ` : '🌿 ') + childNode.name}
                </span>
              );
            })}
          </div>

          {/* Wikilinks */}
          <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10.5, color: '#7c88a8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Wikilinks [[ ]]</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxHeight: 90, overflowY: 'auto' }}>
            {(selectedNode.wikilinks || []).map(wTitle => {
              const targetNode = currentGraph.nodes.find(n => n.name.trim().toLowerCase() === wTitle.trim().toLowerCase());
              return (
                <span
                  key={wTitle}
                  onClick={() => targetNode && setSelectedNode(targetNode)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 8px', borderRadius: 5, background: 'rgba(217, 164, 65, 0.12)', border: '1px solid rgba(217, 164, 65, 0.3)', color: '#fde68a', cursor: targetNode ? 'pointer' : 'default', opacity: targetNode ? 1 : 0.6 }}
                >
                  🔗 [[{wTitle}]]
                </span>
              );
            })}
          </div>

          {/* Formulario Añadir Hijo */}
          <form onSubmit={handleAddChildSubmit} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              placeholder="Nombre del nuevo sub-nodo..."
              value={addChildTitle}
              onChange={(e) => setAddChildTitle(e.target.value)}
              style={{ flex: 1, height: 28, background: 'rgba(7, 11, 22, 0.7)', border: '1px solid rgba(255, 255, 255, 0.16)', borderRadius: 6, padding: '0 8px', fontSize: 12, color: '#fff', outline: 'none' }}
            />
            <button type="submit" style={{ height: 28, background: '#2b6e63', border: 'none', color: '#fff', fontSize: 11.5, padding: '0 10px', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>
              + Añadir
            </button>
          </form>

          {/* Acciones */}
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button onClick={handleCopyNode} style={{ flex: 1, padding: '7.5px 10px', fontSize: 11.5, borderRadius: 6, cursor: 'pointer', background: 'rgba(26, 34, 64, 0.8)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#e2e8f0' }}>
              📋 Copiar
            </button>
            <button
              onClick={() => {
                selectStoreNode(selectedNode.id);
                setViewMode('editor');
              }}
              style={{ flex: 1, padding: '7.5px 10px', fontSize: 11.5, borderRadius: 6, cursor: 'pointer', background: '#2b6e63', border: '1px solid #3f9484', color: '#ffffff', fontWeight: 600 }}
            >
              📝 En Editor
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: 'rgba(13, 19, 38, 0.95)', border: '1px solid #3f9484', color: '#fff', padding: '8px 18px', borderRadius: 8, fontSize: 12, fontFamily: 'IBM Plex Mono, monospace', zIndex: 10000 }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
}
