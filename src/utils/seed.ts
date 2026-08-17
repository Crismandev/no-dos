import type { NodeData } from '../types';
import { newId, resetIdCounter, getIdCounter } from './id';

export function seedData(): { nodes: Record<string, NodeData>; rootIds: string[]; idCounter: number } {
  resetIdCounter(1);
  const nodes: Record<string, NodeData> = {};
  const rootIds: string[] = [];

  function addRoot(title: string, content: string, icon?: string, color?: string): string {
    const id = newId();
    nodes[id] = { id, title, parentId: null, children: [], content, icon, color };
    rootIds.push(id);
    return id;
  }

  function addChild(parentId: string, title: string, content: string, icon?: string): string {
    const id = newId();
    nodes[id] = { id, title, parentId, children: [], content, icon };
    nodes[parentId].children.push(id);
    return id;
  }

  /* ---- Proyecto de ejemplo: lanzamiento de una app móvil ---- */

  const vision = addRoot('Visión general del proyecto',
    '<p>Documentación del lanzamiento de <b>Rutas</b>, una app móvil de planificación de viajes.</p>'+
    '<p>Este documento sirve como fuente única de verdad para el equipo.</p>', '🎯', '#1e40af');

  const objetivos = addChild(vision, 'Objetivos del lanzamiento',
    '<ul><li>Llegar a 10k usuarios en el primer mes</li><li>Rating ≥ 4.5 en App Store / Play Store</li><li>Retención día 30 > 25%</li></ul>', '🎯');

  addChild(objetivos, 'Métricas clave',
    '<p>Seguimiento semanal en <a href="https://mixpanel.com" target="_blank">Mixpanel</a>.</p>'+
    '<ul><li>DAU / MAU ratio</li><li>Tiempo medio de sesión</li><li>Conversión trial → pago</li></ul>', '📊');

  const equipo = addRoot('Equipo y roles',
    '<p>Equipo multidisciplinar de 8 personas.</p>', '👥', '#065f46');

  const techLead = addChild(equipo, 'Tech Lead — Carlos',
    '<p>Arquitectura, revisiones de código, decisiones técnicas.</p>', '💻');
  addChild(techLead, 'Stack móvil', '<p>React Native + Expo + TypeScript</p>', '📱');
  addChild(techLead, 'Stack backend', '<p>Node.js + Fastify + PostgreSQL + Prisma</p>', '🖥️');

  const diseño = addChild(equipo, 'Diseño — Ana',
    '<p>Sistema de diseño, prototipos en Figma, research de usuario.</p>', '🎨');
  addChild(diseño, 'Design tokens', '<p>Colores, tipografía, espaciado, sombras — sincronizados con código via Style Dictionary.</p>', '🎨');

  const marketing = addRoot('Marketing y crecimiento',
    '<p>Estrategia de adquisición y retención.</p>', '📈', '#9f1239');
  addChild(marketing, 'Lanzamiento', '<p>Press kit, Product Hunt, newsletter, influencers micro.</p>', '🚀');
  addChild(marketing, 'ASO', '<p>Optimización de tienda: keywords, screenshots, video preview.</p>', '🔍');
  addChild(marketing, 'Referidos', '<p>Programa "invita a un amigo" → 1 mes gratis para ambos.</p>', '🤝');

  const tech = addRoot('Arquitectura técnica',
    '<p>Decisiones clave y [[ADR]]s.</p>', '⚙️', '#7c3aed');

  const adrs = addChild(tech, 'ADRs (Architecture Decision Records)',
    '<p>Registros de decisiones arquitectónicas importantes.</p>', '📋');
  addChild(adrs, 'ADR-001: Estado global con Zustand', '<p>Por simplicidad y DX. Evita Redux boilerplate.</p>');
  addChild(adrs, 'ADR-002: Backend en Fastify', '<p>Performance, schema validation nativo, TypeScript first.</p>');
  addChild(adrs, 'ADR-003: Base de datos PostgreSQL', '<p>Datos relacionales, migraciones con Prisma, pooling con PgBouncer.</p>');

  const api = addChild(tech, 'API pública',
    '<p>REST + OpenAPI 3.1. Generación de cliente TypeScript con Orval.</p>', '🔌');
  addChild(api, 'Autenticación', '<p>JWT + refresh tokens rotativos. HttpOnly cookies.</p>');
  addChild(api, 'Rate limiting', '<p>Token bucket por IP + user. 100 req/min base.</p>');

  const mobile = addChild(tech, 'App móvil',
    '<p>Expo managed workflow. EAS Build para releases.</p>', '📱');
  addChild(mobile, 'Navegación', '<p>Expo Router (file-based). Deep linking nativo.</p>');
  addChild(mobile, 'Estado local', '<p>Zustand + MMKV para persistencia rápida.</p>');
  addChild(mobile, 'Offline-first', '<p>WatermelonDB + sync engine personalizado.</p>');

  const ops = addRoot('Operaciones y DevOps',
    '<p>CI/CD, monitoring, incident response.</p>', '🚀', '#d97706');

  const ci = addChild(ops, 'CI/CD',
    '<p>GitHub Actions → EAS Build → TestFlight / Play Console internal.</p>', '🔄');
  addChild(ci, 'Pipeline móvil', '<ol><li>Lint + typecheck</li><li>Unit tests (Jest + React Native Testing Library)</li><li>E2E (Detox en CI)</li><li>Build preview</li><li>Deploy a store internal</li></ol>');
  addChild(ci, 'Pipeline backend', '<ol><li>Lint + typecheck</li><li>Unit + integration tests</li><li>Migraciones Prisma (staging)</li><li>Deploy a Railway / Fly.io</li></ol>');

  const monitoring = addChild(ops, 'Observabilidad',
    '<p>Sentry (errores), Grafana + Loki (logs), UptimeRobot (uptime).</p>', '👁️');
  addChild(monitoring, 'Alertas críticas', '<p>PagerDuty → Slack → SMS. SLA 15 min ack.</p>');

  const legal = addRoot('Legal y cumplimiento',
    '<p>Privacidad, términos, stores compliance.</p>', '⚖️', '#0891b2');
  addChild(legal, 'Privacidad', '<p>GDPR + CCPA. Data Processing Addendum con proveedores.</p>', '🔒');
  addChild(legal, 'Términos de uso', '<p>Redactados por abogado tech. Revisión trimestral.</p>', '📄');
  addChild(legal, 'App Store guidelines', '<p>Revisión de Human Interface Guidelines / Material Design antes de cada release.</p>', '📱');

  // newId() ya avanzó el contador global hasta el siguiente id libre
  return { nodes, rootIds, idCounter: getIdCounter() };
}