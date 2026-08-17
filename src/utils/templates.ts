import type { ExportData, NodeData } from '../types';
import { newId, resetIdCounter } from './id';

export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
  getData: () => ExportData;
}

/* =========================================================================
   1. PLANTILLA: ARQUITECTURA DE SOFTWARE Y DEVOPS 💻
   ========================================================================= */
export function getSoftwareArchTemplate(): ExportData {
  resetIdCounter(100);
  const nodes: Record<string, NodeData> = {};
  const rootIds: string[] = [];

  const addNode = (title: string, content: string, parentId: string | null = null): string => {
    const id = newId();
    nodes[id] = { id, title, parentId, children: [], content };
    if (parentId && nodes[parentId]) {
      nodes[parentId].children.push(id);
    } else {
      rootIds.push(id);
    }
    return id;
  };

  const rootArch = addNode('Arquitectura del Sistema', 
    '<p>Visión general de la infraestructura y servicios de la plataforma.</p>'+
    '<p>Ver también [[ADRs (Decisiones)]] y la especificación de la [[API Gateway]].</p>');

  const backend = addNode('Servicios Backend', 
    '<p>Servicios de backend estructurados en microservicios.</p>'+
    '<ul><li>[[Autenticación & JWT]]</li><li>[[API Gateway]]</li><li>[[Base de Datos PostgreSQL]]</li></ul>', rootArch);

  addNode('Autenticación & JWT', 
    '<p>Gestión de sesiones basada en tokens JWT con rotación de refresh tokens.</p>'+
    '<p>Protegido con [[Sanitización de Datos]] y rate-limiting en la [[API Gateway]].</p>', backend);

  addNode('API Gateway', 
    '<p>Punto de entrada único. Maneja routing, balanceo de carga y seguridad.</p>'+
    '<p>Conectado a [[Servicios Backend]] y monitoreado por [[Monitoreo & Sentry]].</p>', backend);

  addNode('Base de Datos PostgreSQL', 
    '<p>PostgreSQL 16 con réplicas de lectura y ORM Prisma.</p>'+
    '<p>Diseño justificado en [[ADR-002: Base de datos relacional]].</p>', backend);

  const frontend = addNode('Frontend & UI', 
    '<p>Interfaces de usuario web y móviles.</p>', rootArch);

  addNode('Sistema de Diseño', 
    '<p>Tokens de diseño (colores, sombras, tipografía) y componentes reutilizables.</p>', frontend);

  addNode('Estado Global (Zustand)', 
    '<p>Gestión de estado ligero sin boilerplate para sincronización en tiempo real.</p>', frontend);

  const adrs = addNode('ADRs (Decisiones)', 
    '<p>Architecture Decision Records para documentar decisiones técnicas del equipo.</p>', rootArch);

  addNode('ADR-001: Microservicios vs Monolito', 
    '<p>Decisión de iniciar con monolito modular antes de separar en microservicios.</p>', adrs);

  addNode('ADR-002: Base de datos relacional', 
    '<p>Elección de PostgreSQL sobre MongoDB por integridad de transacciones financieras.</p>', adrs);

  const devops = addNode('DevOps & Monitoreo', 
    '<p>Infraestructura como código y pipelines de integración continua.</p>', rootArch);

  addNode('Pipeline CI/CD', 
    '<p>GitHub Actions para lint, test automatizados y deploy a Kubernetes.</p>', devops);

  addNode('Monitoreo & Sentry', 
    '<p>Alertas de errores en tiempo real y métricas de latencia APM.</p>', devops);

  addNode('Sanitización de Datos', 
    '<p>Validación estricta de payloads para prevenir [[Seguridad & OWASP]].</p>', devops);

  addNode('Seguridad & OWASP', 
    '<p>Estándar de protección contra XSS, CSRF e inyección SQL en la [[API Gateway]].</p>', devops);

  return { nodes, rootIds, idCounter: 200 };
}

/* =========================================================================
   2. PLANTILLA: LANZAMIENTO DE STARTUP Y PRODUCTO 🚀
   ========================================================================= */
export function getStartupProductTemplate(): ExportData {
  resetIdCounter(200);
  const nodes: Record<string, NodeData> = {};
  const rootIds: string[] = [];

  const addNode = (title: string, content: string, parentId: string | null = null): string => {
    const id = newId();
    nodes[id] = { id, title, parentId, children: [], content };
    if (parentId && nodes[parentId]) {
      nodes[parentId].children.push(id);
    } else {
      rootIds.push(id);
    }
    return id;
  };

  const vision = addNode('Visión y Ecosistema de Producto', 
    '<p>Documentación estratégica del producto y propuesta de valor.</p>'+
    '<p>Consulte las [[Métricas Clave (OKRs)]] y la [[Estrategia de Lanzamiento]].</p>');

  const mkt = addNode('Investigación de Mercado', 
    '<p>Análisis de audiencia y competidores clave.</p>', vision);

  addNode('Buyer Persona', 
    '<p>Profesionales que necesitan organizar ideas interconectadas de forma ágil.</p>', mkt);

  addNode('Análisis Competitivo', 
    '<p>Comparativa de características respecto a Notion, Obsidian y Craft.</p>', mkt);

  const roadmap = addNode('Estrategia de Producto (Roadmap)', 
    '<p>Plan de iteración y características del MVP.</p>', vision);

  addNode('Métricas Clave (OKRs)', 
    '<p>Objetivo Q3: Alcanzar 5,000 usuarios activos semanales (WAU) con retención > 30%.</p>', roadmap);

  addNode('Lanzamiento MVP', 
    '<p>Release inicial enfocado en edición enriquecida y [[Grafo 3D Interactivo]].</p>', roadmap);

  const mktStrategy = addNode('Estrategia de Lanzamiento', 
    '<p>Plan de adquisición multicanal.</p>');

  addNode('Product Hunt Launch', 
    '<p>Preparación de assets, video demo y soporte de la comunidad para el día del lanzamiento.</p>', mktStrategy);

  addNode('SEO & ASO', 
    '<p>Optimización de palabras clave para adquisición orgánica en buscadores.</p>', mktStrategy);

  const ops = addNode('Operaciones & Legales', 
    '<p>Aspectos legales, finanzas y soporte al cliente.</p>');

  addNode('Cumplimiento GDPR & Privacidad', 
    '<p>Políticas de privacidad y cifrado de datos de usuario.</p>', ops);

  addNode('Grafo 3D Interactivo', 
    '<p>Diferenciador principal del producto para visualizar conexiones de conocimiento.</p>', vision);

  return { nodes, rootIds, idCounter: 300 };
}

/* =========================================================================
   3. PLANTILLA: CEREBRO DIGITAL / ZETTELKASTEN (PKM) 🧠
   ========================================================================= */
export function getZettelkastenTemplate(): ExportData {
  resetIdCounter(300);
  const nodes: Record<string, NodeData> = {};
  const rootIds: string[] = [];

  const addNode = (title: string, content: string, parentId: string | null = null): string => {
    const id = newId();
    nodes[id] = { id, title, parentId, children: [], content };
    if (parentId && nodes[parentId]) {
      nodes[parentId].children.push(id);
    } else {
      rootIds.push(id);
    }
    return id;
  };

  const pkm = addNode('Cerebro Digital (Zettelkasten)', 
    '<p>Índice principal de notas interconectadas y aprendizaje personal.</p>'+
    '<p>Revisar [[Notas Atómicas]] y [[Modelos Mentales]].</p>');

  const areas = addNode('Áreas de Conocimiento', 
    '<p>Especialidades y materias en estudio constante.</p>', pkm);

  const cs = addNode('Ciencias de la Computación', 
    '<p>Fundamentos de algoritmos, redes y estructuras de datos.</p>', areas);

  addNode('Principio DRY (Don\'t Repeat Yourself)', 
    '<p>Filosofía de desarrollo orientada a reducir la duplicación de código. Ver [[Patrones de Diseño]].</p>', cs);

  addNode('Patrones de Diseño', 
    '<p>Soluciones reutilizables a problemas comunes en software (Singleton, Observer, Factory).</p>', cs);

  const lecturas = addNode('Notas de Libros y Cursos', 
    '<p>Fichas de lectura sintetizadas en español.</p>', pkm);

  addNode('Resumen: Hábitos Atómicos', 
    '<p>Los cambios pequeños producen resultados extraordinarios a lo largo del tiempo. Se conecta con [[Modelos Mentales]].</p>', lecturas);

  const mentals = addNode('Modelos Mentales', 
    '<p>Marcos de pensamiento para la toma de decisiones efectivas.</p>');

  addNode('Pensamiento de Primeros Principios', 
    '<p>Desglosar un problema en sus verdades fundamentales más básicas y construir la solución desde allí.</p>', mentals);

  addNode('Efecto Compuesto', 
    '<p>El principio de que pequeñas acciones acumuladas generan impacto exponencial a largo plazo.</p>', mentals);

  return { nodes, rootIds, idCounter: 400 };
}

export const PRESET_TEMPLATES: TemplateInfo[] = [
  {
    id: 'software-arch',
    name: 'Arquitectura de Software',
    description: 'Servicios, APIs, Base de Datos, DevOps y Decisiones ADR.',
    icon: '💻',
    getData: getSoftwareArchTemplate
  },
  {
    id: 'startup-launch',
    name: 'Lanzamiento de Startup',
    description: 'Visión, Roadmap de Producto, Marketing, OKRs y Legales.',
    icon: '🚀',
    getData: getStartupProductTemplate
  },
  {
    id: 'zettelkasten-pkm',
    name: 'Cerebro Digital (Zettelkasten)',
    description: 'Gestión de conocimiento personal, notas atómicas y modelos mentales.',
    icon: '🧠',
    getData: getZettelkastenTemplate
  }
];
