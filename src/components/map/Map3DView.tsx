import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ForceGraph3D from '3d-force-graph';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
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

function makeCanvas(w: number, h: number, scale = 2) {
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

function prefersLiteGraphics() {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const cores = navigator.hardwareConcurrency || 8;
  return Boolean(nav.connection?.saveData) || cores <= 4;
}

function addStarField(scene: THREE.Scene, count: number) {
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
  const particlesRef = useRef(true);

  const setViewMode = useNodeStore(s => s.setViewMode);
  const selectStoreNode = useNodeStore(s => s.selectNode);
  const addChild = useNodeStore(s => s.addChild);
  const graphData = useNodeStore(s => s.getGraphData());

  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [layoutMode, setLayoutMode] = useState<'force' | 'radial' | 'dag' | 'spiral' | 'pyramid'>('force');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [addChildTitle, setAddChildTitle] = useState('');
  particlesRef.current = particlesEnabled;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const lite = prefersLiteGraphics();
    if (lite) {
      setBloomEnabled(false);
      setParticlesEnabled(false);
      particlesRef.current = false;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setAutoRotate(false);

    const data = useNodeStore.getState().getGraphData();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);

    const instance = (ForceGraph3D as any)({
      rendererConfig: {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      },
    })(containerRef.current)
      .graphData(data)
      .width(containerRef.current.clientWidth)
      .height(containerRef.current.clientHeight)
      .backgroundColor('#070b16')
      .nodeId('id')
      .d3AlphaDecay(0.06)
      .d3VelocityDecay(0.4)
      .nodeThreeObject((node: GraphNode) => {
        try {
          return createNodeObject(node, false, false);
        } catch (err) {
          console.warn('Node render fallback:', err);
          return new THREE.Mesh(
            new THREE.SphereGeometry(6),
            new THREE.MeshBasicMaterial({ color: node.color || '#3b82f6' })
          );
        }
      })
      .nodeLabel(() => '')
      .linkWidth((l: any) => (l.type === 'wikilink' ? 1.4 : 1.8))
      .linkColor((l: any) => (l.type === 'wikilink' ? '#f59e0b' : l.color || '#475569'))
      .linkOpacity((l: any) => (l.type === 'wikilink' ? 0.85 : 0.35))
      .linkCurvature((l: any) => (l.type === 'wikilink' ? 0.35 : 0.1))
      .linkDirectionalParticles((l: any) => (particlesRef.current && l.type === 'wikilink' ? 2 : 0))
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

    graphRef.current = instance;

    try {
      instance.renderer().setPixelRatio(pixelRatio);
      const linkForce = instance.d3Force('link');
      linkForce?.distance?.((link: any) => (link.type === 'wikilink' ? 140 : 70));
      linkForce?.strength?.((link: any) => (link.type === 'wikilink' ? 0.12 : 0.85));
      const chargeForce = instance.d3Force('charge');
      chargeForce?.strength?.((node: any) => (node.depth === 0 ? -260 : node.depth === 1 ? -130 : -60));
      chargeForce?.distanceMax?.(480);

      instance.scene().fog = new THREE.FogExp2(0x070b16, 0.0012);
      addStarField(instance.scene(), lite ? 120 : 240);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(instance.width() / 2), Math.floor(instance.height() / 2)),
        0.32, 0.4, 0.65
      );
      bloomPass.enabled = !lite;
      instance.postProcessingComposer().addPass(bloomPass);
      bloomPassRef.current = bloomPass;

      instance.cameraPosition({ x: 0, y: -110, z: 270 }, { x: 0, y: 0, z: 0 }, 0);
      if (instance.controls()) {
        instance.controls().autoRotate = !lite && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        instance.controls().autoRotateSpeed = 0.35;
      }
    } catch (err) {
      console.warn('Scene setup warning:', err);
    }

    setTimeout(() => {
      if (graphRef.current && graphRef.current.zoomToFit) {
        graphRef.current.zoomToFit(700, 55);
      }
    }, 600);

    // Redimensionado
    const handleResize = () => {
      if (containerRef.current && graphRef.current) {
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        graphRef.current.width(w).height(h);
        if (bloomPassRef.current) bloomPassRef.current.setSize(Math.floor(w / 2), Math.floor(h / 2));
      }
    };
    window.addEventListener('resize', handleResize);

    const onVisibility = () => {
      if (!graphRef.current) return;
      if (document.hidden) graphRef.current.pauseAnimation?.();
      else graphRef.current.resumeAnimation?.();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let updateTimer: ReturnType<typeof setTimeout> | null = null;
    const unsub = useNodeStore.subscribe((state, prev) => {
      if (state.nodes === prev.nodes && state.rootIds === prev.rootIds) return;
      if (updateTimer) clearTimeout(updateTimer);
      updateTimer = setTimeout(() => {
        if (!graphRef.current) return;
        try {
          graphRef.current.graphData(state.getGraphData());
          graphRef.current.d3ReheatSimulation?.();
        } catch (err) {
          console.warn('Graph update warning:', err);
        }
      }, 80);
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVisibility);
      unsub();
      if (updateTimer) clearTimeout(updateTimer);
      if (instance) {
        try {
          if (typeof instance.pauseAnimation === 'function') instance.pauseAnimation();
          if (typeof instance._destructor === 'function') instance._destructor();
        } catch {}
      }
      graphRef.current = null;
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, []);

  // Cambios de modo de físicas D3 en vivo con posicionamiento geométrico seguro (sin fallos por ciclos de wikilinks)
  useEffect(() => {
    if (!graphRef.current) return;

    const currentData = graphRef.current.graphData();
    if (!currentData || !currentData.nodes) return;
    const nodes = currentData.nodes;

    // 1. Desbloquear posiciones fijas previas para permitir la recálculo
    nodes.forEach((n: any) => {
      delete n.fx;
      delete n.fy;
      delete n.fz;
    });

    if (layoutMode === 'radial') {
      // 🎯 MODO 3D CONCÉNTRICO (Esferas radiales 3D perfectas por profundidad con distribución de Fibonacci)
      const depthGroups: Record<number, any[]> = {};
      nodes.forEach((n: any) => {
        const d = n.depth || 0;
        if (!depthGroups[d]) depthGroups[d] = [];
        depthGroups[d].push(n);
      });

      Object.entries(depthGroups).forEach(([depthStr, group]) => {
        const d = parseInt(depthStr, 10);
        if (d === 0) {
          group.forEach((n: any) => {
            n.fx = 0; n.fy = 0; n.fz = 0;
          });
        } else {
          const radius = 110 + (d - 1) * 95;
          const count = group.length;
          const goldenRatio = (1 + Math.sqrt(5)) / 2;

          group.forEach((n: any, i: number) => {
            const theta = (2 * Math.PI * i) / goldenRatio;
            const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
            n.fx = radius * Math.sin(phi) * Math.cos(theta);
            n.fy = radius * Math.sin(phi) * Math.sin(theta);
            n.fz = radius * Math.cos(phi);
          });
        }
      });

    } else if (layoutMode === 'dag') {
      // 🌳 MODO 3D JERÁRQUICO (Niveles planos horizontales en cascada vertical Eje Y)
      const depthGroups: Record<number, any[]> = {};
      nodes.forEach((n: any) => {
        const d = n.depth || 0;
        if (!depthGroups[d]) depthGroups[d] = [];
        depthGroups[d].push(n);
      });

      Object.entries(depthGroups).forEach(([depthStr, group]) => {
        const d = parseInt(depthStr, 10);
        const yLevel = 140 - d * 90; // Nivel vertical descendente
        const count = group.length;
        const radius = Math.max(35, count * 32);

        group.forEach((n: any, i: number) => {
          const angle = (2 * Math.PI * i) / count;
          n.fx = radius * Math.cos(angle);
          n.fy = yLevel;
          n.fz = radius * Math.sin(angle);
        });
      });

    } else if ((layoutMode as string) === 'spiral') {
      // 🔮 MODO 3D HÉLICE (Espiral helicoidal tridimensional)
      nodes.forEach((n: any, idx: number) => {
        const angle = idx * 0.55;
        const radius = 95 + (n.depth || 0) * 35;
        n.fx = radius * Math.cos(angle);
        n.fz = radius * Math.sin(angle);
        n.fy = 120 - (n.depth || 0) * 65 - idx * 10;
      });

    } else if ((layoutMode as string) === 'pyramid') {
      // 🔺 MODO PIRÁMIDE CUADRADA (Cuadrado con caras triangulares)
      const depthGroups: Record<number, any[]> = {};
      nodes.forEach((n: any) => {
        const d = n.depth || 0;
        if (!depthGroups[d]) depthGroups[d] = [];
        depthGroups[d].push(n);
      });

      Object.entries(depthGroups).forEach(([depthStr, group]) => {
        const d = parseInt(depthStr, 10);
        const yLevel = 150 - d * 80;
        const S = d * 55; // Mitad del lado del cuadrado en este nivel
        const count = group.length;

        if (d === 0 || count === 1) {
          group.forEach((n: any) => {
            n.fx = 0; n.fy = yLevel; n.fz = 0;
          });
        } else {
          group.forEach((n: any, i: number) => {
            const t = i / count;
            let x = 0, z = 0;
            if (t < 0.25) {
              const p = t / 0.25; // 0 a 1
              x = -S + p * (2 * S);
              z = -S;
            } else if (t < 0.5) {
              const p = (t - 0.25) / 0.25;
              x = S;
              z = -S + p * (2 * S);
            } else if (t < 0.75) {
              const p = (t - 0.5) / 0.25;
              x = S - p * (2 * S);
              z = S;
            } else {
              const p = (t - 0.75) / 0.25;
              x = -S;
              z = S - p * (2 * S);
            }
            n.fx = x;
            n.fy = yLevel;
            n.fz = z;
          });
        }
      });

    } else {
      nodes.forEach((n: any) => {
        delete n.fx;
        delete n.fy;
        delete n.fz;
      });
    }

    nodes.forEach((n: any) => {
      if (typeof n.fx === 'number') {
        n.x = n.fx;
        n.y = n.fy;
        n.z = n.fz;
      }
    });
    graphRef.current.d3ReheatSimulation?.();

    // Re-centrar la cámara a la nueva estructura
    const timer = setTimeout(() => {
      if (graphRef.current && graphRef.current.zoomToFit) {
        graphRef.current.zoomToFit(750, 55);
      }
    }, 350);

    return () => clearTimeout(timer);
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

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    const q = searchQuery.trim().toLowerCase();
    graph.scene().traverse((obj: THREE.Object3D) => {
      const data = obj.userData?.nodeData as GraphNode | undefined;
      if (!data) return;
      const match = !q || data.name.toLowerCase().includes(q);
      obj.traverse((child: THREE.Object3D) => {
        const material = (child as THREE.Sprite).material;
        if (material && 'opacity' in material) material.opacity = match ? 1 : 0.15;
      });
    });
  }, [searchQuery]);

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
    const graph = graphRef.current;
    if (!graph) return;
    const composer = graph.postProcessingComposer?.();
    if (composer?.render) composer.render();
    else graph.renderer().render(graph.scene(), graph.camera());
    const link = document.createElement('a');
    link.download = 'nodos-grafo-3d.png';
    link.href = graph.renderer().domElement.toDataURL('image/png');
    link.click();
  };

  const currentGraph = graphData;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: '#070b16', color: '#e6ebf5', fontFamily: 'var(--font-sans)', position: 'relative', overflow: 'hidden' }}>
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

        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#7c88a8', flex: 1 }}>
          {selectedNode ? `seleccionado: ${selectedNode.name}` : `total: ${currentGraph.nodes.length} nodos`}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <select
            value={layoutMode}
            onChange={(e) => setLayoutMode(e.target.value as any)}
            style={{ background: 'rgba(26, 34, 64, 0.85)', border: '1px solid rgba(255, 255, 255, 0.16)', color: '#c6cfe4', borderRadius: 6, padding: '5px 8px', fontSize: 11.5, fontFamily: 'var(--font-mono)', cursor: 'pointer', outline: 'none' }}
          >
            <option value="force">🌐 3D Orgánico</option>
            <option value="radial">🎯 3D Concéntrico</option>
            <option value="dag">🌳 3D Jerárquico</option>
            <option value="spiral">🔮 3D Hélice</option>
            <option value="pyramid">🔺 3D Pirámide</option>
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
        fontFamily: 'var(--font-mono)', color: '#7c88a8',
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
                <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#3f9484', background: 'rgba(63, 148, 132, 0.18)', padding: '2px 7px', borderRadius: 4, width: 'fit-content', border: '1px solid rgba(63, 148, 132, 0.3)' }}>
                  {selectedNode.depth === 0 ? 'Raíz' : `Nivel ${selectedNode.depth}`}
                </span>
              </div>
            </div>
            <button onClick={() => setSelectedNode(null)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#7c88a8', fontSize: 14, cursor: 'pointer', padding: '4px 8px', borderRadius: 6 }}>✕</button>
          </div>

          {/* Ruta interactiva */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#94a3b8', background: 'rgba(7, 11, 22, 0.6)', padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255, 255, 255, 0.06)' }}>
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
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: '#7c88a8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Sub-nodos (Hijos)</div>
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
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: '#7c88a8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Wikilinks [[ ]]</div>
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
        <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: 'rgba(13, 19, 38, 0.95)', border: '1px solid #3f9484', color: '#fff', padding: '8px 18px', borderRadius: 8, fontSize: 12, fontFamily: 'var(--font-mono)', zIndex: 10000 }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
}
