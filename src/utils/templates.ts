import type { ExportData, NodeData } from '../types';
import { newId, resetIdCounter } from './id';

export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
  defaultLayout: 'force' | 'radial' | 'dag' | 'spiral';
  getData: () => ExportData;
}

/** Helper factory reutilizable para construir plantillas */
function createTemplateBuilder() {
  const nodes: Record<string, NodeData> = {};
  const rootIds: string[] = [];

  function addRoot(title: string, content: string, icon?: string, color?: string): string {
    const id = newId();
    nodes[id] = { id, title, parentId: null, children: [], content, icon, color };
    rootIds.push(id);
    return id;
  }

  function addChild(parentId: string, title: string, content: string, icon?: string, color?: string): string {
    const id = newId();
    nodes[id] = { id, title, parentId, children: [], content, icon, color };
    if (nodes[parentId]) {
      nodes[parentId].children.push(id);
    }
    return id;
  }

  return { nodes, rootIds, addRoot, addChild };
}

/* =========================================================================
   1. PLANTILLA: ARQUITECTURA DE SOFTWARE Y DEVOPS 💻 (Layout: Jerárquico)
   ========================================================================= */
export function getSoftwareArchTemplate(): ExportData {
  resetIdCounter(100);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const rootArch = addRoot('Arquitectura del Sistema',
    '<p>Visión general de la infraestructura y microservicios de la plataforma.</p>' +
    '<p>Ver también [[ADRs (Decisiones)]] y la especificación de la [[API Gateway]].</p>', '⚙️', '#1e40af');

  const backend = addChild(rootArch, 'Servicios Backend',
    '<p>Servicios de backend estructurados en microservicios eficientes.</p>' +
    '<ul><li>[[Autenticación & JWT]]</li><li>[[API Gateway]]</li><li>[[Base de Datos PostgreSQL]]</li></ul>', '🖥️');

  addChild(backend, 'Autenticación & JWT',
    '<p>Gestión de sesiones basada en tokens JWT con rotación de refresh tokens.</p>' +
    '<p>Protegido con [[Sanitización de Datos]] y rate-limiting en la [[API Gateway]].</p>', '🔑');

  addChild(backend, 'API Gateway',
    '<p>Punto de entrada único. Maneja routing, balanceo de carga y seguridad.</p>' +
    '<p>Conectado a [[Servicios Backend]] y monitoreado por [[Monitoreo & Sentry]].</p>', '🌐');

  addChild(backend, 'Base de Datos PostgreSQL',
    '<p>PostgreSQL 16 con réplicas de lectura y ORM Prisma.</p>' +
    '<p>Diseño justificado en [[ADR-002: Base de datos relacional]].</p>', '🗄️');

  const frontend = addChild(rootArch, 'Frontend & UI',
    '<p>Interfaces de usuario web y móviles optimizadas.</p>', '💻');

  addChild(frontend, 'Sistema de Diseño',
    '<p>Tokens de diseño (colores, sombras, tipografía) y componentes reutilizables.</p>', '🎨');

  addChild(frontend, 'Estado Global (Zustand)',
    '<p>Gestión de estado ligero sin boilerplate para sincronización en tiempo real.</p>', '⚡');

  const adrs = addChild(rootArch, 'ADRs (Decisiones)',
    '<p>Architecture Decision Records para documentar decisiones técnicas del equipo.</p>', '📋');

  addChild(adrs, 'ADR-001: Microservicios vs Monolito',
    '<p>Decisión de iniciar con monolito modular antes de separar en microservicios.</p>', '📑');

  addChild(adrs, 'ADR-002: Base de datos relacional',
    '<p>Elección de PostgreSQL sobre MongoDB por integridad de transacciones financieras.</p>', '📑');

  const devops = addChild(rootArch, 'DevOps & Monitoreo',
    '<p>Infraestructura como código y pipelines de integración continua.</p>', '🚀');

  addChild(devops, 'Pipeline CI/CD',
    '<p>GitHub Actions para lint, test automatizados y deploy a Kubernetes.</p>', '🔄');

  addChild(devops, 'Monitoreo & Sentry',
    '<p>Alertas de errores en tiempo real y métricas de latencia APM.</p>', '👁️');

  addChild(devops, 'Sanitización de Datos',
    '<p>Validación estricta de payloads para prevenir [[Seguridad & OWASP]].</p>', '🛡️');

  addChild(devops, 'Seguridad & OWASP',
    '<p>Estándar de protección contra XSS, CSRF e inyección SQL en la [[API Gateway]].</p>', '🔒');

  return { nodes, rootIds, idCounter: 200, defaultLayout: 'dag' };
}

/* =========================================================================
   2. PLANTILLA: LANZAMIENTO DE STARTUP Y PRODUCTO 🚀 (Layout: Concéntrico)
   ========================================================================= */
export function getStartupProductTemplate(): ExportData {
  resetIdCounter(200);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const vision = addRoot('Visión y Ecosistema de Producto',
    '<p>Documentación estratégica del producto y propuesta de valor.</p>' +
    '<p>Consulte las [[Métricas Clave (OKRs)]] y la [[Estrategia de Lanzamiento]].</p>', '🎯', '#065f46');

  const mkt = addChild(vision, 'Investigación de Mercado',
    '<p>Análisis de audiencia y competidores clave.</p>', '📊');

  addChild(mkt, 'Buyer Persona',
    '<p>Profesionales que necesitan organizar ideas interconectadas de forma ágil.</p>', '👤');

  addChild(mkt, 'Análisis Competitivo',
    '<p>Comparativa de características respecto a Notion, Obsidian y Craft.</p>', '🥊');

  const roadmap = addChild(vision, 'Estrategia de Producto (Roadmap)',
    '<p>Plan de iteración y características del MVP.</p>', '🗺️');

  addChild(roadmap, 'Métricas Clave (OKRs)',
    '<p>Objetivo Q3: Alcanzar 5,000 usuarios activos semanales (WAU) con retención > 30%.</p>', '📈');

  addChild(roadmap, 'Lanzamiento MVP',
    '<p>Release inicial enfocado en edición enriquecida y [[Grafo 3D Interactivo]].</p>', '🚀');

  const mktStrategy = addChild(vision, 'Estrategia de Lanzamiento',
    '<p>Plan de adquisición multicanal.</p>', '📣');

  addChild(mktStrategy, 'Product Hunt Launch',
    '<p>Preparación de assets, video demo y soporte de la comunidad para el día del lanzamiento.</p>', '😸');

  addChild(mktStrategy, 'SEO & ASO',
    '<p>Optimización de palabras clave para adquisición orgánica en buscadores.</p>', '🔍');

  const ops = addChild(vision, 'Operaciones & Legales',
    '<p>Aspectos legales, finanzas y soporte al cliente.</p>', '⚖️');

  addChild(ops, 'Cumplimiento GDPR & Privacidad',
    '<p>Políticas de privacidad y cifrado de datos de usuario.</p>', '🔒');

  addChild(vision, 'Grafo 3D Interactivo',
    '<p>Diferenciador principal del producto para visualizar conexiones de conocimiento.</p>', '🧠');

  return { nodes, rootIds, idCounter: 300, defaultLayout: 'radial' };
}

/* =========================================================================
   3. PLANTILLA: CEREBRO DIGITAL / ZETTELKASTEN 🧠 (Layout: Orgánico)
   ========================================================================= */
export function getZettelkastenTemplate(): ExportData {
  resetIdCounter(300);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const pkm = addRoot('Cerebro Digital (Zettelkasten)',
    '<p>Índice principal de notas interconectadas y aprendizaje personal.</p>' +
    '<p>Revisar [[Notas Atómicas]] y [[Modelos Mentales]].</p>', '🧠', '#7c3aed');

  const areas = addChild(pkm, 'Áreas de Conocimiento',
    '<p>Especialidades y materias en estudio constante.</p>', '📚');

  const cs = addChild(areas, 'Ciencias de la Computación',
    '<p>Fundamentos de algoritmos, redes y estructuras de datos.</p>', '💻');

  addChild(cs, 'Principio DRY (Don\'t Repeat Yourself)',
    '<p>Filosofía de desarrollo orientada a reducir la duplicación de código. Ver [[Patrones de Diseño]].</p>', '🧩');

  addChild(cs, 'Patrones de Diseño',
    '<p>Soluciones reutilizables a problemas comunes en software (Singleton, Observer, Factory).</p>', '🏗️');

  const lecturas = addChild(pkm, 'Notas de Libros y Cursos',
    '<p>Fichas de lectura sintetizadas en español.</p>', '📖');

  addChild(lecturas, 'Resumen: Hábitos Atómicos',
    '<p>Los cambios pequeños producen resultados extraordinarios a lo largo del tiempo. Se conecta con [[Modelos Mentales]].</p>', '🌱');

  const mentals = addChild(pkm, 'Modelos Mentales',
    '<p>Marcos de pensamiento para la toma de decisiones efectivas.</p>', '🔮');

  addChild(mentals, 'Pensamiento de Primeros Principios',
    '<p>Desglosar un problema en sus verdades fundamentales más básicas y construir la solución desde allí.</p>', '⚡');

  addChild(mentals, 'Efecto Compuesto',
    '<p>El principio de que pequeñas acciones acumuladas generan impacto exponencial a largo plazo.</p>', '📈');

  return { nodes, rootIds, idCounter: 400, defaultLayout: 'force' };
}

/* =========================================================================
   4. PLANTILLA: GENÉTICA Y BIOLOGÍA MOLECULAR 🧬 (Layout: Hélice 3D)
   ========================================================================= */
export function getGeneticsTemplate(): ExportData {
  resetIdCounter(400);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const dna = addRoot('Genoma & Biología Molecular',
    '<p>Estructura y mecanismos de la genética moderna.</p>' +
    '<p>Ver [[Secuenciación ADN]] y edición genética [[CRISPR-Cas9]].</p>', '🧬', '#0284c7');

  const bases = addChild(dna, 'Bases Nitrogenadas',
    '<p>Apareamiento de bases complementarias: Adenina-Timina, Citocina-Guanina.</p>', '🔬');

  addChild(bases, 'Transcripción ARN',
    '<p>Proceso de síntesis de ARN mensajero a partir del molde de ADN.</p>', '🧪');

  addChild(bases, 'Traducción Proteica',
    '<p>Los ribosomas leen el ARNm y sintetizan cadenas de aminoácidos.</p>', '⚙️');

  const crispr = addChild(dna, 'CRISPR-Cas9',
    '<p>Herramienta revolucionaria de edición genética dirigida por ARN guía.</p>', '✂️');

  addChild(crispr, 'Terapia Génica',
    '<p>Corrección de mutaciones patogénicas directamente en el genoma humano.</p>', '💉');

  addChild(dna, 'Secuenciación ADN',
    '<p>Tecnologías NGS (Next Generation Sequencing) para la lectura genómica masiva.</p>', '💻');

  return { nodes, rootIds, idCounter: 500, defaultLayout: 'spiral' };
}

/* =========================================================================
   5. PLANTILLA: GAME DESIGN DOCUMENT (GDD) 🎮 (Layout: Concéntrico)
   ========================================================================= */
export function getGameDevTemplate(): ExportData {
  resetIdCounter(500);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const gdd = addRoot('Game Design Document (GDD)',
    '<p>Documento de diseño maestro para el videojuego "CyberQuest".</p>' +
    '<p>Consulte [[Lore & Universo]] y las [[Mecánicas de Juego]].</p>', '🎮', '#d97706');

  const mechs = addChild(gdd, 'Mecánicas de Juego',
    '<p>Sistemas interactivos y bucle principal de jugabilidad.</p>', '🕹️');

  addChild(mechs, 'Sistema de Combate',
    '<p>Combate en tiempo real con combos, esquivas y habilidades de hacker.</p>', '⚔️');

  addChild(mechs, 'Árbol de Habilidades',
    '<p>Progreso del jugador en 3 ramas: Sigilo, Combate y Hacking.</p>', '🌳');

  const lore = addChild(gdd, 'Lore & Universo',
    '<p>Historia, facciones y narrativa del mundo cyberpunk.</p>', '📜');

  addChild(lore, 'La Ciudad Neón',
    '<p>Escenario principal: una metrópolis futurista dividida en 4 distritos.</p>', '🏙️');

  const art = addChild(gdd, 'Arte & Audio',
    '<p>Dirección artística, banda sonora Synthwave y efectos sonoros 3D.</p>', '🎨');

  addChild(art, 'Banda Sonora Synthwave',
    '<p>Música dinámica que cambia de intensidad durante los combates.</p>', '🎵');

  return { nodes, rootIds, idCounter: 600, defaultLayout: 'radial' };
}

/* =========================================================================
   6. PLANTILLA: CIBERSEGURIDAD Y PENTESTING ⚡ (Layout: Jerárquico)
   ========================================================================= */
export function getCyberSecTemplate(): ExportData {
  resetIdCounter(600);
  const { nodes, rootIds, addRoot, addChild } = createTemplateBuilder();

  const pentest = addRoot('Plan de Pentesting & Seguridad',
    '<p>Metodología de auditoría de ciberseguridad ofensiva y defensiva.</p>' +
    '<p>Ver [[Reconocimiento & OSINT]] y la matriz [[Vulnerabilidades OWASP]].</p>', '⚡', '#dc2626');

  const recon = addChild(pentest, 'Reconocimiento & OSINT',
    '<p>Fase 1: Recolección pasiva y activa de información del objetivo.</p>', '🔍');

  addChild(recon, 'Escaneo Nmap',
    '<p>Detección de puertos abiertos, servicios y versiones de S.O.</p>', '📡');

  addChild(recon, 'Enumeración Web',
    '<p>Búsqueda de subdominios y rutas ocultas con Gobuster.</p>', '🌐');

  const vulns = addChild(pentest, 'Vulnerabilidades OWASP',
    '<p>Fase 2: Identificación y análisis de vulnerabilidades top en aplicaciones web.</p>', '🛡️');

  addChild(vulns, 'SQL Injection (SQLi)',
    '<p>Extracción no autorizada de datos mediante parámetros sin sanitizar.</p>', '💉');

  addChild(vulns, 'Cross-Site Scripting (XSS)',
    '<p>Inyección de scripts maliciosos en la sesión del cliente.</p>', '⚠️');

  const hardening = addChild(pentest, 'Hardening & Remediación',
    '<p>Fase 3: Aplicación de parches y fortalecimiento de infraestructura.</p>', '🔒');

  addChild(hardening, 'Políticas de Firewall',
    '<p>Configuración estricta de reglas IPTables y WAF (Web Application Firewall).</p>', '🧱');

  return { nodes, rootIds, idCounter: 700, defaultLayout: 'dag' };
}

export const PRESET_TEMPLATES: TemplateInfo[] = [
  {
    id: 'software-arch',
    name: 'Arquitectura de Software',
    description: 'Servicios, APIs, Base de Datos, DevOps y Decisiones ADR.',
    icon: '💻',
    defaultLayout: 'dag',
    getData: getSoftwareArchTemplate
  },
  {
    id: 'startup-launch',
    name: 'Lanzamiento de Startup',
    description: 'Visión, Roadmap de Producto, Marketing, OKRs y Legales.',
    icon: '🚀',
    defaultLayout: 'radial',
    getData: getStartupProductTemplate
  },
  {
    id: 'zettelkasten-pkm',
    name: 'Cerebro Digital (Zettelkasten)',
    description: 'Gestión de conocimiento personal, notas atómicas y modelos mentales.',
    icon: '🧠',
    defaultLayout: 'force',
    getData: getZettelkastenTemplate
  },
  {
    id: 'genetics-dna',
    name: 'Genética & Biología Molecular',
    description: 'Secuenciación de ADN, CRISPR-Cas9 y proteómica helicoidal.',
    icon: '🧬',
    defaultLayout: 'spiral',
    getData: getGeneticsTemplate
  },
  {
    id: 'gdd-gamedev',
    name: 'Game Design Document (GDD)',
    description: 'Mecánicas de juego, Lore, Arte & Audio y Motor de Juego.',
    icon: '🎮',
    defaultLayout: 'radial',
    getData: getGameDevTemplate
  },
  {
    id: 'cybersecurity-pentest',
    name: 'Ciberseguridad & Pentesting',
    description: 'Auditoría de seguridad, OSINT, OWASP Top 10 y Hardening.',
    icon: '⚡',
    defaultLayout: 'dag',
    getData: getCyberSecTemplate
  }
];
