const schemaUrl = new URL("./flota-schema.json", window.location.href);
const STALE_MS = 60 * 60 * 1000;

const elements = {
  baseUrl: document.getElementById("base-url"),
  operation: document.getElementById("operation"),
  description: document.getElementById("operation-description"),
  form: document.getElementById("query-form"),
  fields: document.getElementById("request-fields"),
  button: document.getElementById("submit-button"),
  availability: document.getElementById("operation-availability"),
  proxyStatusList: document.getElementById("proxy-status-list"),
  schemaSummary: document.getElementById("schema-summary"),
  title: document.getElementById("results-title"),
  count: document.getElementById("result-count"),
  status: document.getElementById("status-message"),
  results: document.getElementById("results-container"),
  viewSwitch: document.getElementById("view-switch"),
  emptyView: document.getElementById("results-empty"),
  mapView: document.getElementById("map-view"),
  mapCanvas: document.getElementById("map"),
  mapFallback: document.getElementById("map-fallback"),
  mapPointsCount: document.getElementById("map-points-count"),
  mapFit: document.getElementById("map-fit"),
  tableView: document.getElementById("table-view"),
  autoRefreshControls: document.getElementById("auto-refresh-controls"),
  autoRefreshToggle: document.getElementById("auto-refresh-toggle"),
  autoRefreshInterval: document.getElementById("auto-refresh-interval"),
  autoRefreshStatus: document.getElementById("auto-refresh-status"),
  mapType: document.getElementById("map-type"),
  trajectoryPanel: document.getElementById("trajectory-panel"),
  trajectoryTitle: document.getElementById("trajectory-title"),
  trajectorySummary: document.getElementById("trajectory-summary"),
  trajectoryClear: document.getElementById("trajectory-clear"),
  trajectoryForm: document.getElementById("trajectory-form"),
  trajectoryFrom: document.getElementById("trajectory-from"),
  trajectoryTo: document.getElementById("trajectory-to"),
  trajectorySubmit: document.getElementById("trajectory-submit"),

  appShell: document.getElementById("app-shell"),
  sidebarOverlay: document.getElementById("sidebar-overlay"),
  sidebarToggle: document.getElementById("sidebar-toggle"),
  sidebarHelp: document.getElementById("sidebar-help"),
  navButtons: Array.from(document.querySelectorAll("[data-nav-view]")),
  viewPanels: Array.from(document.querySelectorAll("[data-view-panel]")),
  navLiveCount: document.getElementById("nav-live-count"),
  templatePill: document.getElementById("template-pill"),
  templateLabel: document.getElementById("template-label"),
  templateSub: document.getElementById("template-sub"),
  globalRefresh: document.getElementById("global-refresh"),
  themeToggle: document.getElementById("theme-toggle"),
  fullscreenToggle: document.getElementById("fullscreen-toggle"),
  helpOpen: document.getElementById("help-open"),
  helpModal: document.getElementById("help-modal"),
  helpClose: document.getElementById("help-close"),
  helpDone: document.getElementById("help-done"),
  consultaHelp: document.getElementById("consulta-help"),
  eventSearch: document.getElementById("event-search"),
  eventTableBody: document.getElementById("event-table-body"),
  eventCount: document.getElementById("event-count"),
  eventEmpty: document.getElementById("event-empty"),
  cadenceBody: document.getElementById("cadence-body"),
  eventsSummary: document.getElementById("events-summary"),
  eventBars: document.getElementById("event-bars"),
  eventsCadence: document.getElementById("events-cadence"),
  eventsHelp: document.getElementById("events-help"),

  indicadorSource: document.getElementById("indicador-source"),
  indicadorUpdated: document.getElementById("indicador-updated"),
  indicatorsRefresh: document.getElementById("indicators-refresh"),
  indicadoresError: document.getElementById("indicadores-error"),
  indicadoresEmpty: document.getElementById("indicadores-empty"),
  indicadoresEmptyTitle: document.getElementById("indicadores-empty-title"),
  indicadoresEmptyText: document.getElementById("indicadores-empty-text"),
  indicadoresLoad: document.getElementById("indicadores-load"),
  indicadoresGoConsulta: document.getElementById("indicadores-go-consulta"),
  indicadoresContent: document.getElementById("indicadores-content"),
  kpiTotal: document.getElementById("kpi-total"),
  kpiMoving: document.getElementById("kpi-moving"),
  kpiIdle: document.getElementById("kpi-idle"),
  barTotal: document.getElementById("bar-total"),
  barMoving: document.getElementById("bar-moving"),
  barIdle: document.getElementById("bar-idle"),
  entitiesTotalBadge: document.getElementById("entities-total-badge"),
  entitiesStaleNote: document.getElementById("entities-stale-note"),
  velocitySummary: document.getElementById("velocity-summary"),
  velocityBars: document.getElementById("velocity-bars"),
  freshnessBars: document.getElementById("freshness-bars"),
  staleTableBody: document.getElementById("stale-table-body"),
  fastList: document.getElementById("fast-list"),
  staleDownload: document.getElementById("stale-download"),
  fastDownload: document.getElementById("fast-download"),
  downloadCsv: document.getElementById("download-csv"),

  searchInput: document.getElementById("search-input"),
  quickSearch: document.getElementById("quick-search"),
  searchClear: document.getElementById("search-clear"),
  filterToggle: document.getElementById("filter-toggle"),
  filterPopover: document.getElementById("filter-popover"),
  filterToggleCount: document.getElementById("filter-toggle-count"),
  filtersReset: document.getElementById("filters-reset"),
  onlyLocated: document.getElementById("only-located"),
  filterButtons: Array.from(document.querySelectorAll(".filter-option[data-filter]")),
  countFilterAll: document.getElementById("count-filter-all"),
  countFilterMoving: document.getElementById("count-filter-moving"),
  countFilterIdle: document.getElementById("count-filter-idle"),
  countFilterStale: document.getElementById("count-filter-stale"),
  positionsRefresh: document.getElementById("positions-refresh"),
  positionsLoad: document.getElementById("positions-load"),
  positionsGoConsulta: document.getElementById("positions-go-consulta"),
  entitiesToggle: document.getElementById("entities-toggle"),
  entitiesToggleCount: document.getElementById("entities-toggle-count"),
  entitiesDrawer: document.getElementById("entities-drawer"),
  entitiesClose: document.getElementById("entities-close"),
  entitiesList: document.getElementById("entities-list"),
  entitiesDrawerSub: document.getElementById("entities-drawer-sub"),
  bottomTitle: document.getElementById("bottom-title"),
  bottomTime: document.getElementById("bottom-time"),
  bottomSummary: document.getElementById("bottom-summary"),
  bottomFit: document.getElementById("bottom-fit"),
  bottomEntities: document.getElementById("bottom-entities"),
  bottomTable: document.getElementById("bottom-table"),

  operationHint: document.getElementById("operation-hint"),
  historyHelper: document.getElementById("history-helper"),
  vehiclePicker: document.getElementById("vehiculo-quick-select"),
  queryFeedback: document.getElementById("query-feedback"),
  resetButton: document.getElementById("reset-button"),
  submitLabel: document.querySelector("#submit-button .btn-label"),
  historyPresetButtons: Array.from(document.querySelectorAll("[data-history-hours]"))
};

let catalog;
let sessionHash = "";
let activeView = "map";
let currentRows = [];
let filteredRows = [];
let currentOperation = null;
let liveRows = [];
let liveUpdatedAt = null;
let liveLoading = false;
let searchTimer = null;

const appState = {
  view: "indicadores",
  search: "",
  filter: "all",
  onlyLocated: false,
  entitiesOpen: false,
  sidebarCollapsed: false,
  theme: "light",
  liveError: "",
  lastQueryAt: null
};

const mapState = {
  map: null,
  baseLayerGroup: null,
  layer: null,
  trajectoryLayer: null,
  bounds: null,
  pointCount: 0,
  markers: new Map()
};

const MAP_TYPES = {
  standard: {
    label: "Estándar",
    layers: [
      {
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        subdomains: "abc",
        maxNativeZoom: 19,
        zIndex: 1,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
      }
    ]
  },
  satellite: {
    label: "Satélite híbrido",
    layers: [
      {
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 19,
        zIndex: 1,
        attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
      },
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 19,
        zIndex: 2
      },
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 19,
        zIndex: 3
      }
    ]
  },
  topo: {
    label: "Topográfico",
    layers: [
      {
        url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        subdomains: "abc",
        maxNativeZoom: 17,
        zIndex: 1,
        attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a> (CC-BY-SA)'
      }
    ]
  },
  dark: {
    label: "Oscuro",
    layers: [
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 16,
        zIndex: 1,
        attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
      },
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 16,
        zIndex: 2
      }
    ]
  },
  light: {
    label: "Claro",
    layers: [
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 16,
        zIndex: 1,
        attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
      },
      {
        url: "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        maxNativeZoom: 16,
        zIndex: 2
      }
    ]
  }
};

const autoState = {
  enabled: false,
  tickTimer: null,
  intervalMs: 30000,
  nextAt: 0,
  lastAtLabel: "",
  inFlight: false,
  generation: 0
};

const trajectoryState = {
  vehicleId: null,
  label: "",
  lastTimeMs: null,
  points: [],
  loading: false
};

const FIELD_LABELS = {
  hash: "Código de acceso",
  vehiculoId: "Vehículo (ID)",
  veh_id: "Vehículo (ID opcional)",
  fechaDesde: "Fecha y hora desde",
  fechaHasta: "Fecha y hora hasta",
  desde: "Fecha y hora desde",
  hasta: "Fecha y hora hasta",
  operadorId: "Operador (ID)",
  horaDesde: "Hora desde (0–23)",
  horaHasta: "Hora hasta (0–23)",
  llaveSinAsignar: "Solo llaves sin asignar",
  empresaOperador: "Incluir empresa del operador",
  dias: "Días de la semana"
};

const ENTITY_STATUS = {
  moving: { label: "Circulando", badge: "En movimiento" },
  idle: { label: "Detenido", badge: "Detenido" },
  stale: { label: "Sin reportar", badge: "Sin reportar +1 h" }
};

/* ---------- Catálogo de eventos ---------- */
/* Leyenda oficial tomada de la documentación pública del proveedor de rastreo.
   Los códigos con official:false se incluyen en la demo sin descripción publicada.
   Actualizar acá si el proveedor cambia la leyenda. */

const EVENT_CATEGORIES = {
  estado: { label: "Estado del vehículo", tone: "indigo" },
  energia: { label: "Energía", tone: "orange" },
  gps: { label: "Señal GPS", tone: "green" },
  seguridad: { label: "Seguridad vial", tone: "red" },
  fatiga: { label: "Fatiga del conductor", tone: "red" },
  adas: { label: "ADAS", tone: "indigo" },
  otro: { label: "Sin leyenda oficial", tone: "muted" }
};

const EVENT_CATALOG = [
  // Estado del vehículo y hardware
  { code: "81", label: "Detenido", category: "estado", official: true, description: "Vehículo detenido. Con el contacto apagado es el reporte periódico habitual (cada 4 min)." },
  { code: "82", label: "Inicio de detenido", category: "estado", official: true, description: "Comienza un período de detención del vehículo." },
  { code: "94", label: "Contacto Desactivado", category: "estado", official: true, description: "Se apagó el contacto del vehículo. Suele preceder al ahorro de energía." },
  { code: "B8", label: "Modo Avión", category: "estado", official: true, description: "El equipo entró en modo avión; no transmite mientras esté activo." },
  { code: "8E", label: "Cambio de Status de Hardware", category: "estado", official: true, description: "Cambió el estado de una entrada o salida del equipo (por ejemplo, una señal auxiliar)." },
  { code: "9B", label: "Alta Identificador de Conductor", category: "estado", official: true, description: "Se registró la identificación de un conductor." },
  { code: "9C", label: "Baja de Identificador de Conductor", category: "estado", official: true, description: "Se dio de baja la identificación de un conductor." },
  // Energía
  { code: "84", label: "Pérdida de energía del equipo de rastreo", category: "energia", official: true, description: "El equipo dejó de recibir alimentación. No hay reportes hasta que se energiza (evento 88)." },
  { code: "88", label: "Se energizó el equipo de rastreo", category: "energia", official: true, description: "El equipo volvió a recibir alimentación tras una pérdida de energía." },
  { code: "98", label: "Ahorro de Energía", category: "energia", official: true, description: "El equipo entra en ahorro de energía. Mientras dura, se muestra un chequeo aproximadamente cada 6 h." },
  { code: "99", label: "Ahorro de Energía", category: "energia", official: true, description: "El equipo entra en ahorro de energía. Mientras dura, se muestra un chequeo aproximadamente cada 6 h." },
  { code: "9A", label: "Ahorro de Energía", category: "energia", official: true, description: "El equipo entra en ahorro de energía. Mientras dura, se muestra un chequeo aproximadamente cada 6 h." },
  // Señal GPS
  { code: "85", label: "Pierde señal GPS", category: "gps", official: true, description: "El equipo dejó de recibir señal GPS; la posición puede ser inexacta." },
  { code: "86", label: "Movimiento sin señal GPS", category: "gps", official: true, description: "El vehículo se movió sin señal GPS; la posición es estimada." },
  // Seguridad vial
  { code: "89", label: "Botón de Pánico Activado", category: "seguridad", official: true, description: "Se activó el botón de pánico del vehículo." },
  { code: "8C", label: "Exceso Límite de Aceleración Brusca", category: "seguridad", official: true, description: "Aceleración brusca por encima del límite configurado." },
  { code: "8D", label: "Exceso Límite de Frenada Brusca", category: "seguridad", official: true, description: "Frenada brusca por encima del límite configurado." },
  { code: "AB", label: "Condición Adversa Activada", category: "seguridad", official: true, description: "Se activó el reporte de condición adversa (por ejemplo, una señal de entrada auxiliar)." },
  { code: "AC", label: "Condición Adversa Desactivada", category: "seguridad", official: true, description: "Se desactivó el reporte de condición adversa." },
  { code: "500", label: "Comunicación Satelital", category: "seguridad", official: true, description: "El reporte se transmitió por comunicación satelital." },
  // Fatiga del conductor
  { code: "H1", label: "Indicio de fatiga", category: "fatiga", official: true, description: "El sistema detectó indicios de fatiga del conductor." },
  { code: "D1", label: "Parpadeo pesado", category: "fatiga", official: true, description: "Se detectó somnolencia con parpadeo pesado." },
  { code: "D2", label: "Ojos cerrados 2 seg", category: "fatiga", official: true, description: "Ojos cerrados durante 2 segundos o más." },
  { code: "D3", label: "Sin mirar al frente", category: "fatiga", official: true, description: "El conductor no mira al frente." },
  { code: "D4", label: "Rostro No Detectado", category: "fatiga", official: true, description: "La cámara no detecta el rostro del conductor." },
  { code: "D5", label: "Fumando", category: "fatiga", official: true, description: "Se detectó al conductor fumando." },
  { code: "D6", label: "Usando teléfono", category: "fatiga", official: true, description: "Se detectó al conductor usando el teléfono." },
  { code: "D7", label: "Bostezando", category: "fatiga", official: true, description: "Se detectó al conductor bostezando." },
  // ADAS
  { code: "C0", label: "Inicio distancia de riesgo", category: "adas", official: true, description: "El vehículo entró en la distancia de riesgo con el vehículo de adelante." },
  { code: "C1", label: "Fin distancia de riesgo", category: "adas", official: true, description: "El vehículo salió de la distancia de riesgo." },
  { code: "C2", label: "Alerta peligro colisión frontal", category: "adas", official: true, description: "Alerta de peligro de colisión frontal." },
  { code: "C3", label: "Inicio peatón en zona de peligro", category: "adas", official: true, description: "Un peatón entró en la zona de peligro." },
  { code: "C4", label: "Fin peatón en zona de peligro", category: "adas", official: true, description: "El peatón salió de la zona de peligro." },
  { code: "C5", label: "Alerta peligro de colisión peatón", category: "adas", official: true, description: "Alerta de peligro de colisión con un peatón." },
  { code: "C6", label: "Alerta de proximidad paragolpes", category: "adas", official: true, description: "Alerta de proximidad con el paragolpes." },
  { code: "C7", label: "Alerta salida de carril derecho", category: "adas", official: true, description: "El vehículo se aproxima al carril derecho." },
  { code: "C8", label: "Alerta salida de carril izquierdo", category: "adas", official: true, description: "El vehículo se aproxima al carril izquierdo." },
  // Códigos de la demo sin leyenda pública
  { code: "92", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo. En la simulación se usa cada ~3 s con el vehículo en movimiento." },
  { code: "80", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "83", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "93", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "90", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "8B", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "9D", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "A8", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "A9", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "AA", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "B2", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "B5", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "B6", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "B7", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "BA", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "BC", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "BE", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "BF", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "E3", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "E7", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "FD", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "FE", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." },
  { code: "FF", label: "Sin descripción oficial", category: "otro", official: false, description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo." }
];
const EVENT_INDEX = new Map(EVENT_CATALOG.map((entry) => [entry.code, entry]));

const EVENT_CADENCE = [
  { estado: "En movimiento", eventos: "92", cadencia: "≈ 3 s" },
  { estado: "Detenido, contacto apagado", eventos: "81", cadencia: "4 min" },
  { estado: "Ralentí (motor encendido)", eventos: "81", cadencia: "4 min · algunos equipos 1 min" },
  { estado: "Ahorro de energía", eventos: "9A · 98 · 99", cadencia: "≈ 6 h" },
  { estado: "Sin alimentación", eventos: "84", cadencia: "Sin reportes hasta 88" }
];

function normalizeEventCode(value) {
  if (value === null || value === undefined) return "";
  const code = String(value).trim().toUpperCase();
  return !code || code === "0" ? "" : code;
}

function eventInfo(value) {
  const code = normalizeEventCode(value);
  if (!code) return null;
  const entry = EVENT_INDEX.get(code);
  if (entry) return { code, ...entry };
  return {
    code,
    label: "Sin descripción oficial",
    category: "otro",
    official: false,
    description: "Código incluido en la demo. No figura en la leyenda pública del proveedor de rastreo."
  };
}

function eventSummary(value) {
  const info = eventInfo(value);
  return info ? `${info.code} · ${info.label}` : "Sin evento";
}

function eventCsvLabel(value) {
  const info = eventInfo(value);
  if (!info) return "";
  return info.official ? info.label : "Sin descripción oficial";
}

function eventSearchText(value) {
  const info = eventInfo(value);
  return info ? `${info.code} ${info.label} ${info.description}` : "";
}

function appendText(parent, tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  parent.appendChild(node);
  return node;
}

function fieldLabel(name) {
  return FIELD_LABELS[name] || name;
}

function selectedOperation() {
  return catalog.operations.find((operation) => operation.id === elements.operation.value);
}

function operationStatus(operation) {
  return catalog.demoApi.operations[operation.id];
}

/* ---------- Operaciones y formulario ---------- */

function renderOperations() {
  for (const operation of catalog.operations) {
    const option = document.createElement("option");
    option.value = operation.id;
    const status = operationStatus(operation);
    option.textContent = `${operation.label} · ${status.label}`;
    elements.operation.appendChild(option);
  }
  elements.operation.value = catalog.demoApi.defaultOperation;
  renderProxyStatusList();
  renderForm();
}

function renderProxyStatusList() {
  elements.proxyStatusList.replaceChildren();
  for (const operation of catalog.operations) {
    const status = operationStatus(operation);
    const item = document.createElement("li");
    item.classList.toggle("is-available", Boolean(status.available));
    appendText(item, "strong", operation.label);
    appendText(item, "span", status.label, "proxy-state");
    appendText(item, "div", status.summary);
    elements.proxyStatusList.appendChild(item);
  }
}

function renderOperationAvailability(operation, status) {
  elements.availability.replaceChildren();
  elements.availability.dataset.kind = status.available ? "success" : "warning";
  appendText(elements.availability, "span", status.available ? "✓" : "!", "status-icon");
  appendText(elements.availability, "p", status.message);
  elements.button.disabled = !status.available;
}

function createField(field, proxyStatus) {
  const wrapper = document.createElement("div");
  wrapper.className = "request-field";

  if (field.type === "object" && field.schema === "Dias") {
    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = fieldLabel(field.name);
    fieldset.appendChild(legend);

    for (const [name, property] of Object.entries(catalog.schemas.Dias.properties)) {
      const label = document.createElement("label");
      label.className = "day-option";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = `${field.name}.${name}`;
      checkbox.dataset.group = field.name;
      label.append(checkbox, document.createTextNode(name));
      label.title = property.description;
      fieldset.appendChild(label);
    }

    wrapper.appendChild(fieldset);
    return wrapper;
  }

  const label = document.createElement("label");
  label.htmlFor = `field-${field.name}`;
  label.textContent = fieldLabel(field.name);
  wrapper.appendChild(label);

  let input;
  const managedByProxy = (proxyStatus.managedFields || []).includes(field.name);
  if (managedByProxy) {
    input = document.createElement("input");
    input.id = `field-${field.name}`;
    input.name = field.name;
    input.type = "password";
    input.disabled = true;
    input.placeholder = "Configurado en la demo";
    input.autocomplete = "off";
  } else if (field.type === "boolean") {
    const select = document.createElement("select");
    select.id = `field-${field.name}`;
    select.name = field.name;
    select.innerHTML = '<option value="">Sin filtro</option><option value="true">Sí</option><option value="false">No</option>';
    input = select;
  } else {
    input = document.createElement("input");
    input.id = `field-${field.name}`;
    input.name = field.name;
    input.type = field.secret ? "password" : field.format === "date-time" ? "datetime-local" : "text";
    input.autocomplete = field.secret ? "off" : "on";
    if (field.type === "integer") input.inputMode = "numeric";
    if (field.required) input.required = true;
    if (field.format === "date-time") input.step = "1";
    if (field.secret) {
      input.spellcheck = false;
      if (field.name === "hash") input.value = sessionHash;
    }
    if (field.name === "vehiculoId") input.placeholder = "Ej.: 1001";
  }
  wrapper.appendChild(input);
  if (managedByProxy) {
    appendText(wrapper, "small", "La demo no solicita hash ni credenciales.");
  } else if (field.description) {
    appendText(wrapper, "small", field.description);
  }
  return wrapper;
}

function renderSchemaSummary(operation) {
  elements.schemaSummary.replaceChildren();
  const request = operation.requestSchema ? catalog.schemas[operation.requestSchema] : null;
  const response = catalog.schemas[operation.responseSchema];

  if (request) {
    appendText(elements.schemaSummary, "strong", `Entrada · ${operation.requestSchema}`);
    appendSchemaList(elements.schemaSummary, request.properties);
  } else {
    appendText(elements.schemaSummary, "strong", `Parámetros · ${operation.id}`);
    const list = document.createElement("ul");
    list.className = "schema-list";
    for (const field of operation.fields) appendText(list, "li", `${field.name} · ${field.type}${field.required ? " · requerido" : ""}`);
    elements.schemaSummary.appendChild(list);
  }

  appendText(elements.schemaSummary, "strong", `Respuesta · ${operation.responseSchema}`);
  appendSchemaList(elements.schemaSummary, response.properties);
}

function appendSchemaList(parent, properties) {
  const list = document.createElement("ul");
  list.className = "schema-list";
  for (const [name, property] of Object.entries(properties)) {
    const item = document.createElement("li");
    const type = property.type || `objeto (${property.$ref})`;
    const description = property.description ? ` — ${property.description}` : "";
    item.textContent = `${name} · ${type}${description}`;
    list.appendChild(item);
  }
  parent.appendChild(list);
}

function populateVehiclePicker() {
  if (!elements.vehiclePicker) return;
  elements.vehiclePicker.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = liveRows.length ? "Elegir vehículo de la última posición…" : "Sin datos de última posición";
  elements.vehiclePicker.appendChild(placeholder);

  const rows = liveRows
    .filter((row) => vehicleIdOf(row) !== null)
    .slice()
    .sort((a, b) => vehicleLabel(a).localeCompare(vehicleLabel(b), "es", { numeric: true }));
  for (const row of rows) {
    const option = document.createElement("option");
    option.value = String(vehicleIdOf(row));
    const operator = row.operadorNombre ? ` · ${row.operadorNombre}` : "";
    option.textContent = `${vehicleLabel(row)}${operator}`;
    elements.vehiclePicker.appendChild(option);
  }
  elements.vehiclePicker.disabled = rows.length === 0;
}

function renderForm() {
  const operation = selectedOperation();
  if (!operation) return;
  const proxyStatus = operationStatus(operation);

  elements.fields.replaceChildren();
  for (const field of operation.fields) elements.fields.appendChild(createField(field, proxyStatus));
  const hashField = elements.fields.querySelector('[name="hash"]');
  if (hashField) {
    hashField.addEventListener("input", () => {
      sessionHash = hashField.value;
    });
  }
  const vehicleField = document.getElementById("field-vehiculoId");
  if (vehicleField) {
    vehicleField.addEventListener("input", () => {
      if (elements.vehiclePicker) elements.vehiclePicker.value = "";
    });
  }

  elements.description.textContent = `${operation.method} · ${operation.requestSchema ? `entrada ${operation.requestSchema}` : "filtros de consulta"} · respuesta ${operation.responseSchema}`;
  elements.title.textContent = operation.label;
  renderOperationAvailability(operation, proxyStatus);
  renderSchemaSummary(operation);
  renderOperationHint(operation, proxyStatus);
  populateVehiclePicker();
}

function renderOperationHint(operation, proxyStatus) {
  const isHistory = operation.id === "ConsultaPosiciones";
  elements.historyHelper.hidden = !isHistory;
  if (!proxyStatus.available) {
    elements.operationHint.textContent = `Esta operación no está incluida en la demo. Elegí Última posición o Posiciones para consultar.`;
    elements.operationHint.hidden = false;
    return;
  }
  if (operation.id === "UltimaPosicion") {
    elements.operationHint.textContent = "No requiere filtros: consulta la última posición simulada de todas las entidades de la flota de ejemplo.";
  } else if (isHistory) {
    elements.operationHint.textContent = "Consultá el histórico AVL de un vehículo para un rango de hasta 48 horas. Usá los atajos para completar fechas y vehículo.";
  } else {
    elements.operationHint.textContent = "Completá los filtros y consultá para ver los datos de la demo.";
  }
  elements.operationHint.hidden = false;
}

function showQueryFeedback(message, kind = "info") {
  if (!elements.queryFeedback) return;
  if (!message) {
    elements.queryFeedback.hidden = true;
    elements.queryFeedback.textContent = "";
    delete elements.queryFeedback.dataset.kind;
    return;
  }
  elements.queryFeedback.hidden = false;
  elements.queryFeedback.dataset.kind = kind;
  elements.queryFeedback.textContent = message;
}

/* ---------- Fechas / trayectoria (hora local de la flota, sin zona) ---------- */

function pad2(value) {
  return String(value).padStart(2, "0");
}

function parseFleetDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).trim();
  let match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] || 0));
  }
  match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    return Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]), Number(match[4]), Number(match[5]), Number(match[6] || 0));
  }
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : ms;
}

function formatInputValue(wallMs) {
  const d = new Date(wallMs);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}

function normalizeInputValue(value) {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return `${text}:00`;
  return text.slice(0, 19);
}

function nowWallClockMs() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
}

function wallClock(ms, withSeconds = false, withDate = false) {
  const d = new Date(ms);
  const time = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}${withSeconds ? ":" + pad2(d.getUTCSeconds()) : ""}`;
  return withDate ? `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)} ${time}` : time;
}

function formatDuration(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return "< 1 min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} h ${rest} min` : `${rest} min`;
}

function formatNumber(value) {
  return new Intl.NumberFormat("es-AR").format(Number(value) || 0);
}

function formatFullDateTime(date) {
  if (!date) return "—";
  const d = new Date(date);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function formatClock(date) {
  if (!date) return "--:--";
  const d = new Date(date);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatAge(ms) {
  if (ms === null || ms === undefined) return "Sin fecha";
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 1) return "hace < 1 min";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest > 0 ? `hace ${hours} h ${rest} min` : `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours > 0 ? `hace ${days} d ${restHours} h` : `hace ${days} d`;
}

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/* ---------- Clasificación y métricas de flota ---------- */

function rowAgeMs(row) {
  if (!row || typeof row !== "object") return null;
  const ms = parseFleetDate(row.fechaHora || row.dtFechaHora);
  if (ms === null) return null;
  return Math.max(0, nowWallClockMs() - ms);
}

function isStaleRow(row) {
  const age = rowAgeMs(row);
  return age !== null && age > STALE_MS;
}

function isMovingRow(row) {
  return Number(row && row.velocidad) > 0;
}

function entityStatus(row) {
  if (isMovingRow(row)) return "moving";
  if (isStaleRow(row)) return "stale";
  return "idle";
}

const SPEED_BUCKETS = [
  { label: "1–20 km/h", min: 1, max: 20 },
  { label: "21–40 km/h", min: 21, max: 40 },
  { label: "41–60 km/h", min: 41, max: 60 },
  { label: "61–80 km/h", min: 61, max: 80 },
  { label: "+80 km/h", min: 81, max: Infinity }
];

function eventDistribution(rows, limit = 8) {
  const counts = new Map();
  for (const row of rows) {
    const info = eventInfo(row && row.evento);
    if (!info) continue;
    const current = counts.get(info.code);
    if (current) {
      current.count += 1;
    } else {
      counts.set(info.code, {
        code: info.code,
        label: info.official ? info.label : "Sin leyenda",
        count: 1,
        official: info.official,
        description: info.description
      });
    }
  }
  const all = Array.from(counts.values()).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  return { total: all.length, items: all.slice(0, limit), all };
}

function renderEventCadence() {
  if (elements.cadenceBody) {
    elements.cadenceBody.replaceChildren();
    for (const item of EVENT_CADENCE) {
      const tr = document.createElement("tr");
      appendText(tr, "td", item.estado);
      const eventTd = document.createElement("td");
      appendText(eventTd, "code", item.eventos);
      tr.appendChild(eventTd);
      appendText(tr, "td", item.cadencia);
      elements.cadenceBody.appendChild(tr);
    }
  }
  if (elements.eventsCadence) {
    elements.eventsCadence.replaceChildren();
    for (const item of EVENT_CADENCE) {
      const li = document.createElement("li");
      appendText(li, "strong", item.cadencia);
      appendText(li, "span", `${item.estado} · ${item.eventos}`);
      elements.eventsCadence.appendChild(li);
    }
  }
}

function renderEventCatalog(query = "") {
  if (!elements.eventTableBody) return;
  elements.eventTableBody.replaceChildren();
  const tokens = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  const matches = EVENT_CATALOG.filter((entry) => {
    if (tokens.length === 0) return true;
    const category = EVENT_CATEGORIES[entry.category] || EVENT_CATEGORIES.otro;
    const haystack = `${entry.code} ${entry.label} ${entry.description} ${category.label}`.toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
  for (const entry of matches) {
    const tr = document.createElement("tr");
    const codeTd = document.createElement("td");
    appendText(codeTd, "span", entry.code, `event-code${entry.official ? "" : " is-unofficial"}`);
    tr.appendChild(codeTd);
    const meaningTd = document.createElement("td");
    appendText(meaningTd, "strong", entry.label, "event-meaning");
    appendText(meaningTd, "p", entry.description, "event-desc");
    tr.appendChild(meaningTd);
    const category = EVENT_CATEGORIES[entry.category] || EVENT_CATEGORIES.otro;
    const categoryTd = document.createElement("td");
    appendText(categoryTd, "span", category.label, `event-cat tone-${category.tone}`);
    tr.appendChild(categoryTd);
    elements.eventTableBody.appendChild(tr);
  }
  if (elements.eventCount) {
    elements.eventCount.textContent = `${formatNumber(matches.length)} de ${formatNumber(EVENT_CATALOG.length)} códigos`;
  }
  if (elements.eventEmpty) elements.eventEmpty.hidden = matches.length > 0;
}

function computeFleetStats(rows) {
  const total = rows.length;
  const movingRows = rows.filter(isMovingRow);
  const movingCount = movingRows.length;
  const idleCount = total - movingCount;
  const staleCount = rows.filter(isStaleRow).length;
  const locatedCount = rows.filter(hasCoordinates).length;
  const speeds = movingRows.map((row) => Number(row.velocidad) || 0);
  const avgSpeed = speeds.length ? Math.round(speeds.reduce((sum, value) => sum + value, 0) / speeds.length) : 0;
  const maxSpeed = speeds.length ? Math.max(...speeds) : 0;

  const buckets = SPEED_BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: movingRows.filter((row) => {
      const speed = Number(row.velocidad) || 0;
      return speed >= bucket.min && speed <= bucket.max;
    }).length
  }));

  const freshness = [
    { label: "Hasta 15 min", count: 0, tone: "green" },
    { label: "15 a 60 min", count: 0, tone: "indigo" },
    { label: "Más de 1 h", count: 0, tone: "orange" },
    { label: "Sin fecha válida", count: 0, tone: "muted" }
  ];
  for (const row of rows) {
    const age = rowAgeMs(row);
    if (age === null) freshness[3].count += 1;
    else if (age <= 15 * 60000) freshness[0].count += 1;
    else if (age <= STALE_MS) freshness[1].count += 1;
    else freshness[2].count += 1;
  }

  const staleTop = rows
    .slice()
    .sort((a, b) => {
      const ageA = rowAgeMs(a);
      const ageB = rowAgeMs(b);
      return (ageB === null ? -1 : ageB) - (ageA === null ? -1 : ageA);
    })
    .slice(0, 8);

  const fastest = movingRows
    .slice()
    .sort((a, b) => (Number(b.velocidad) || 0) - (Number(a.velocidad) || 0))
    .slice(0, 6);

  return {
    total,
    movingCount,
    idleCount,
    staleCount,
    locatedCount,
    avgSpeed,
    maxSpeed,
    buckets,
    freshness,
    staleTop,
    fastest
  };
}

/* ---------- Limpieza de vistas ---------- */

function clearTrajectory(options = {}) {
  if (mapState.trajectoryLayer) mapState.trajectoryLayer.clearLayers();
  trajectoryState.points = [];
  trajectoryState.vehicleId = null;
  trajectoryState.label = "";
  trajectoryState.lastTimeMs = null;
  trajectoryState.loading = false;
  elements.trajectoryPanel.hidden = true;
  elements.trajectoryTitle.textContent = "Trayectoria";
  elements.trajectorySummary.textContent = "";
  delete elements.trajectorySummary.dataset.kind;
  elements.trajectorySubmit.disabled = false;
  elements.trajectorySubmit.textContent = "Ver trayectoria";
  if (options.refit && mapState.map) {
    mapState.map.invalidateSize();
    fitMapToMarkers();
  }
}

function clearResultViews() {
  currentRows = [];
  filteredRows = [];
  currentOperation = null;
  stopAutoRefresh();
  elements.autoRefreshToggle.checked = false;
  elements.autoRefreshControls.hidden = true;
  clearTrajectory();
  if (mapState.layer) mapState.layer.clearLayers();
  if (mapState.map) mapState.map.closePopup();
  mapState.markers.clear();
  mapState.bounds = null;
  mapState.pointCount = 0;
  elements.tableView.replaceChildren();
  elements.viewSwitch.hidden = true;
  elements.mapView.hidden = true;
  elements.tableView.hidden = true;
  elements.emptyView.hidden = false;
  appState.search = "";
  appState.filter = "all";
  appState.onlyLocated = false;
  if (elements.onlyLocated) elements.onlyLocated.checked = false;
  syncSearchInputs();
  updateFilterUi();
  setEntitiesDrawer(false);
  renderEntitiesDrawer();
  updateToolbarState();
  updatePositionsChrome();
  updateTopbarContext();
}

function clearResults(message, kind = "info") {
  elements.count.textContent = "—";
  setStatus(message, kind);
  clearResultViews();
}

function setStatus(message, kind = "info") {
  elements.status.dataset.kind = kind;
  elements.status.replaceChildren();
  const icon = kind === "error" || kind === "warning" ? "!" : kind === "success" ? "✓" : "i";
  appendText(elements.status, "span", icon, "status-icon");
  appendText(elements.status, "p", message);
}

/* ---------- Consulta ---------- */

function collectValues(operation) {
  const values = {};
  const formData = new FormData(elements.form);
  const managedFields = new Set(operationStatus(operation).managedFields || []);

  for (const field of operation.fields) {
    if (managedFields.has(field.name)) continue;
    if (field.type === "object" && field.schema === "Dias") {
      values[field.name] = Object.fromEntries(
        Object.keys(catalog.schemas.Dias.properties).map((day) => [day, formData.has(`${field.name}.${day}`)])
      );
      continue;
    }
    const value = formData.get(field.name);
    if (value === null || value === "") continue;
    if (field.type === "integer") {
      const number = Number(value);
      if (!Number.isInteger(number)) throw new Error(`${fieldLabel(field.name)} debe ser un número entero.`);
      values[field.name] = number;
    } else if (field.type === "boolean") {
      values[field.name] = value === "true";
    } else if (field.format === "date-time") {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error(`${fieldLabel(field.name)} debe ser una fecha válida.`);
      values[field.name] = date.toISOString();
    } else {
      values[field.name] = value;
    }
  }

  return values;
}

function validateQuery(operation, values) {
  const managedFields = new Set(operationStatus(operation).managedFields || []);
  for (const field of operation.fields) {
    if (managedFields.has(field.name)) continue;
    if (field.required && (values[field.name] === undefined || values[field.name] === "")) {
      throw new Error(`El campo ${fieldLabel(field.name)} es obligatorio.`);
    }
  }

  const from = values.fechaDesde;
  const to = values.fechaHasta;
  if (operation.id === "ConsultaPosiciones" && from && to) {
    const elapsed = new Date(to).getTime() - new Date(from).getTime();
    if (elapsed < 0) throw new Error("La fecha hasta debe ser posterior a la fecha desde.");
    if (elapsed > 2 * 24 * 60 * 60 * 1000) throw new Error("El rango de posiciones no puede superar dos días.");
  }

  if (operation.id === "FranjaHoraria") {
    for (const key of ["horaDesde", "horaHasta"]) {
      if (values[key] < 0 || values[key] > 23) throw new Error(`${fieldLabel(key)} debe estar entre 0 y 23.`);
    }
  }
}

function buildRequest(operation, values) {
  const proxyStatus = operationStatus(operation);
  if (!proxyStatus.available || !proxyStatus.path || !proxyStatus.method) {
    throw new Error(proxyStatus.message);
  }
  const base = elements.baseUrl.value.trim().replace(/\/+$/, "");
  if (!base) throw new Error("Ingresá la base de la API simulada.");
  let url;
  try {
    url = new URL(`${base}${proxyStatus.path}`);
  } catch {
    throw new Error("La base de la API debe ser una URL válida.");
  }

  const options = { method: proxyStatus.method, headers: { Accept: "application/json" }, cache: "no-store" };
  if (proxyStatus.method === "GET") {
    for (const [key, value] of Object.entries(values)) {
      if (typeof value !== "object") url.searchParams.set(key, String(value));
    }
  } else {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(values);
  }

  return { url, options };
}

function normalizeRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of ["vehiculos", "puntos", "data", "items", "results"]) {
      if (Array.isArray(payload[key])) return payload[key];
    }
  }
  throw new Error("La respuesta no tiene el formato esperado: se esperaba un arreglo JSON.");
}

function displayValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
}

function hasCoordinates(row) {
  if (!row || typeof row !== "object") return null;
  const rawLat = row.latitud;
  const rawLon = row.longitud;
  if (rawLat === null || rawLat === undefined || rawLat === "" || rawLon === null || rawLon === undefined || rawLon === "") {
    return null;
  }
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  if (lat === 0 && lon === 0) return null;
  return { lat, lon };
}

function vehicleIdOf(row) {
  if (!row || typeof row !== "object") return null;
  const raw = row.vehiculoId !== undefined && row.vehiculoId !== null ? row.vehiculoId : row.vehiculoID;
  if (raw === undefined || raw === null || raw === "") return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function formatDateTime(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replace("T", " ").replace(/\.\d+Z?$/, "").replace(/Z$/, "");
}

function vehicleLabel(row) {
  const name = row.vehiculo || row.patente;
  const id = vehicleIdOf(row);
  if (name && id !== null) return `${name} · #${id}`;
  if (name) return String(name);
  if (id !== null) return `Vehículo #${id}`;
  return "Vehículo";
}

function entityTitle(row) {
  return String(row.vehiculo || row.patente || (vehicleIdOf(row) !== null ? `Vehículo #${vehicleIdOf(row)}` : "Vehículo"));
}

function entityOperator(row) {
  return String(row.operadorNombre || row.operador || "Sin conductor asignado");
}

/* ---------- Mapa ---------- */

function applyMapType(typeKey) {
  const key = Object.prototype.hasOwnProperty.call(MAP_TYPES, typeKey) ? typeKey : "standard";
  const definition = MAP_TYPES[key];
  elements.mapType.value = key;
  if (!mapState.map || !mapState.baseLayerGroup) return;
  mapState.baseLayerGroup.clearLayers();
  for (const spec of definition.layers) {
    L.tileLayer(spec.url, {
      attribution: spec.attribution || definition.layers[0].attribution || "",
      maxZoom: 20,
      maxNativeZoom: spec.maxNativeZoom || 19,
      subdomains: spec.subdomains || "abc",
      zIndex: spec.zIndex || 1
    }).addTo(mapState.baseLayerGroup);
  }
}

function initMap() {
  if (mapState.map) return mapState.map;
  if (typeof L === "undefined") return null;
  const map = L.map(elements.mapCanvas, { zoomControl: false, preferCanvas: true });
  L.control.zoom({ position: "bottomright" }).addTo(map);
  const pane = map.createPane("trajectoryPane");
  pane.style.zIndex = 390;
  map.setView([-32.95, -60.65], 12);
  mapState.map = map;
  mapState.baseLayerGroup = L.layerGroup().addTo(map);
  mapState.layer = L.layerGroup().addTo(map);
  mapState.trajectoryLayer = L.layerGroup().addTo(map);
  applyMapType(elements.mapType.value);
  return map;
}

function fitMapToMarkers() {
  if (!mapState.map || !mapState.bounds || !mapState.bounds.isValid()) return;
  if (mapState.pointCount === 1) {
    mapState.map.setView(mapState.bounds.getCenter(), 15);
  } else {
    mapState.map.fitBounds(mapState.bounds, { padding: [40, 40], maxZoom: 15 });
  }
}

function createTrajectoryPointPopup(point, title) {
  const root = document.createElement("div");
  root.className = "mt-popup";
  appendText(root, "strong", title, "mt-popup-title");
  const details = [
    ["Fecha y hora", formatDateTime(point.fechaHora || point.dtFechaHora)],
    ["Velocidad", point.velocidad !== null && point.velocidad !== undefined ? `${point.velocidad} km/h` : ""],
    ["Coordenadas", `${point.lat.toFixed(6)}, ${point.lon.toFixed(6)}`]
  ];
  const list = document.createElement("dl");
  for (const [label, value] of details) {
    if (value === null || value === undefined || value === "") continue;
    appendText(list, "dt", label);
    appendText(list, "dd", String(value));
  }
  root.appendChild(list);
  appendPopupEvent(root, point.evento);
  return root;
}

function appendPopupEvent(parent, value) {
  const info = eventInfo(value);
  if (!info) return;
  const box = document.createElement("div");
  box.className = "mt-popup-event";
  const head = document.createElement("div");
  head.className = "mt-popup-event-head";
  appendText(head, "span", info.code, `event-code${info.official ? "" : " is-unofficial"}`);
  appendText(head, "strong", info.label);
  box.appendChild(head);
  appendText(box, "p", info.description);
  parent.appendChild(box);
}

function createPopupContent(row, coords) {
  const root = document.createElement("div");
  root.className = "mt-popup";
  appendText(root, "strong", vehicleLabel(row), "mt-popup-title");
  const status = entityStatus(row);
  appendText(root, "span", ENTITY_STATUS[status].badge, `mt-popup-status is-${status}`);

  const age = rowAgeMs(row);
  const details = [
    ["Último reporte", age === null ? "" : `${formatAge(age)} · ${formatDateTime(row.fechaHora)}`],
    ["Velocidad", row.velocidad !== null && row.velocidad !== undefined ? `${row.velocidad} km/h` : "—"],
    ["Conductor", row.operadorNombre || row.operador],
    ["Coordenadas", `${coords.lat.toFixed(6)}, ${coords.lon.toFixed(6)}`]
  ];

  const list = document.createElement("dl");
  for (const [label, value] of details) {
    if (value === null || value === undefined || value === "" || value === "—") continue;
    appendText(list, "dt", label);
    appendText(list, "dd", String(value));
  }
  root.appendChild(list);
  appendPopupEvent(root, row.evento);

  if (vehicleIdOf(row) !== null) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-link-button trajectory-open-button";
    button.textContent = "Ver trayectoria";
    button.addEventListener("click", () => {
      if (mapState.map) mapState.map.closePopup();
      openTrajectoryForRow(row);
    });
    root.appendChild(button);
  }
  return root;
}

function renderMap(rows, options = {}) {
  mapState.markers.clear();
  mapState.bounds = null;
  mapState.pointCount = 0;

  const map = initMap();
  if (!map || !mapState.layer) {
    elements.mapFallback.hidden = false;
    elements.mapFallback.textContent = "No se pudo cargar la librería del mapa. Los resultados están disponibles en la vista de tabla.";
    elements.mapPointsCount.textContent = "";
    return false;
  }
  elements.mapFallback.hidden = true;
  mapState.layer.clearLayers();

  const bounds = L.latLngBounds([]);
  let skipped = 0;
  const colors = { moving: "#22c55e", idle: "#f59e0b", stale: "#ef4444" };
  rows.forEach((row, index) => {
    const coords = hasCoordinates(row);
    if (!coords) {
      skipped += 1;
      return;
    }
    const status = entityStatus(row);
    const moving = status === "moving";
    const marker = L.circleMarker([coords.lat, coords.lon], {
      radius: moving ? 7 : 6,
      weight: 2,
      color: "#ffffff",
      fillColor: colors[status],
      fillOpacity: 0.95,
      zIndexOffset: moving ? 200 : 0
    });
    const label = vehicleLabel(row);
    marker.bindTooltip(label, { direction: "top", offset: [0, -6], opacity: 0.95 });
    marker.bindPopup(createPopupContent(row, coords), { minWidth: 225 });
    marker.addTo(mapState.layer);
    mapState.markers.set(index, { marker, coords });
    bounds.extend([coords.lat, coords.lon]);
    mapState.pointCount += 1;
  });
  mapState.bounds = bounds;
  elements.mapPointsCount.textContent = mapState.pointCount === 0
    ? "Sin coordenadas válidas para mostrar en el mapa."
    : `${mapState.pointCount} de ${rows.length} con coordenadas válidas${skipped ? ` · ${skipped} sin ubicación` : ""}`;
  if (options.fit !== false) fitMapToMarkers();
  return mapState.pointCount > 0;
}

/* ---------- Trayectoria ---------- */

function setTrajectorySummary(text, kind) {
  elements.trajectorySummary.textContent = text;
  if (kind) elements.trajectorySummary.dataset.kind = kind;
  else delete elements.trajectorySummary.dataset.kind;
}

function openTrajectoryForRow(row) {
  const id = vehicleIdOf(row);
  if (id === null) return;
  if (appState.view !== "posiciones") setAppView("posiciones", { fit: false });
  const lastMs = parseFleetDate(row.fechaHora || row.dtFechaHora);
  if (mapState.map) mapState.map.closePopup();
  trajectoryState.vehicleId = id;
  trajectoryState.label = vehicleLabel(row);
  trajectoryState.lastTimeMs = lastMs !== null ? lastMs : nowWallClockMs();
  trajectoryState.points = [];
  if (mapState.trajectoryLayer) mapState.trajectoryLayer.clearLayers();

  elements.trajectoryTitle.textContent = `Trayectoria · ${trajectoryState.label}`;
  elements.trajectoryPanel.hidden = false;
  elements.trajectoryFrom.value = formatInputValue(trajectoryState.lastTimeMs - 24 * 60 * 60 * 1000);
  elements.trajectoryTo.value = formatInputValue(trajectoryState.lastTimeMs);
  setActiveView("map", { fit: false, allowEmptyMap: true });
  loadTrajectory();
}

async function loadTrajectory(event) {
  if (event && typeof event.preventDefault === "function") event.preventDefault();
  if (trajectoryState.loading || trajectoryState.vehicleId === null) return;

  const from = normalizeInputValue(elements.trajectoryFrom.value);
  const to = normalizeInputValue(elements.trajectoryTo.value);
  const fromMs = parseFleetDate(from);
  const toMs = parseFleetDate(to);
  if (!from || !to || fromMs === null || toMs === null) {
    setTrajectorySummary("Completá un rango de fechas válido.", "error");
    return;
  }
  if (toMs < fromMs) {
    setTrajectorySummary("La fecha hasta debe ser posterior a la fecha desde.", "error");
    return;
  }
  if (toMs - fromMs > 48 * 60 * 60 * 1000) {
    setTrajectorySummary("El rango máximo de trayectoria es de 48 horas (2 días).", "error");
    return;
  }

  const base = elements.baseUrl.value.trim().replace(/\/+$/, "");
  if (!base) {
    setTrajectorySummary("Ingresá la base de la API simulada.", "error");
    return;
  }

  trajectoryState.loading = true;
  elements.trajectorySubmit.disabled = true;
  elements.trajectorySubmit.textContent = "Buscando…";
  setTrajectorySummary(`Consultando posiciones de ${trajectoryState.label}…`);

  try {
    const response = await fetch(`${base}/posiciones`, {
      method: "POST",
      cache: "no-store",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ vehiculoId: trajectoryState.vehicleId, fechaDesde: from, fechaHasta: to })
    });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`La API simulada respondió HTTP ${response.status}.${text ? ` ${text.slice(0, 400)}` : ""}`);
    }
    let payload;
    try {
      payload = text ? JSON.parse(text) : { puntos: [] };
    } catch {
      throw new Error("La respuesta de trayectoria no es JSON válido.");
    }
    const rawPoints = Array.isArray(payload) ? payload : Array.isArray(payload.puntos) ? payload.puntos : null;
    if (!rawPoints) throw new Error("La respuesta de trayectoria no tiene el formato esperado.");

    const points = [];
    for (const item of rawPoints) {
      const coords = hasCoordinates(item);
      const ts = parseFleetDate(item.dtFechaHora || item.fechaHora);
      if (!coords || ts === null) continue;
      points.push({ ...item, lat: coords.lat, lon: coords.lon, ts });
    }
    points.sort((a, b) => a.ts - b.ts);

    if (mapState.trajectoryLayer) mapState.trajectoryLayer.clearLayers();
    trajectoryState.points = points;

    if (points.length === 0) {
      setTrajectorySummary(`Sin posiciones para ${trajectoryState.label} entre ${wallClock(fromMs, false, true)} y ${wallClock(toMs, false, true)}. Probá con otro rango.`, "error");
      return;
    }

    const layer = mapState.trajectoryLayer;
    const latlngs = points.map((point) => [point.lat, point.lon]);
    if (layer && mapState.map) {
      L.polyline(latlngs, { pane: "trajectoryPane", color: "#ffffff", weight: 8, opacity: 0.9, lineJoin: "round", lineCap: "round" }).addTo(layer);
      L.polyline(latlngs, { pane: "trajectoryPane", color: "#4f46e5", weight: 4, opacity: 0.92, lineJoin: "round", lineCap: "round" }).addTo(layer);
      if (points.length <= 1200) {
        for (const point of points) {
          L.circleMarker([point.lat, point.lon], { pane: "trajectoryPane", radius: 2.3, weight: 0, fillColor: "#4f46e5", fillOpacity: 0.45 }).addTo(layer);
        }
      }
      const first = points[0];
      const last = points[points.length - 1];
      const startMarker = L.circleMarker([first.lat, first.lon], { radius: 8, weight: 3, color: "#ffffff", fillColor: "#22c55e", fillOpacity: 1 }).addTo(layer);
      startMarker.bindTooltip(`Inicio · ${wallClock(first.ts, true, true)}`, { direction: "top", offset: [0, -8] });
      startMarker.bindPopup(createTrajectoryPointPopup(first, `Inicio · ${trajectoryState.label}`), { minWidth: 200 });
      const endMarker = L.circleMarker([last.lat, last.lon], { radius: 8, weight: 3, color: "#ffffff", fillColor: "#f97316", fillOpacity: 1 }).addTo(layer);
      endMarker.bindTooltip(`Último punto · ${wallClock(last.ts, true, true)}`, { direction: "top", offset: [0, -8] });
      endMarker.bindPopup(createTrajectoryPointPopup(last, `Último punto · ${trajectoryState.label}`), { minWidth: 200 });

      let distanceKm = 0;
      for (let i = 1; i < latlngs.length; i += 1) distanceKm += haversineKm(latlngs[i - 1], latlngs[i]);
      const distanceText = distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`;
      const duration = formatDuration(last.ts - first.ts);
      setTrajectorySummary(
        `${points.length} punto${points.length === 1 ? "" : "s"} · ${distanceText} · ${wallClock(first.ts, false, true)} → ${wallClock(last.ts, false, true)} (${duration})`,
        "ok"
      );

      mapState.map.invalidateSize();
      if (points.length === 1) mapState.map.setView(latlngs[0], 15);
      else mapState.map.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40], maxZoom: 15 });
    }
  } catch (error) {
    setTrajectorySummary(error instanceof TypeError ? `No se pudo conectar con ${base} para consultar la trayectoria.` : error.message, "error");
  } finally {
    trajectoryState.loading = false;
    elements.trajectorySubmit.disabled = false;
    elements.trajectorySubmit.textContent = "Ver trayectoria";
  }
}

/* ---------- Tabla ---------- */

function appendEventTableCell(tr, value) {
  const info = eventInfo(value);
  const td = document.createElement("td");
  td.className = "event-cell";
  if (!info) {
    td.classList.add("is-empty");
    td.textContent = "—";
    tr.appendChild(td);
    return;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "event-chip";
  button.title = `${info.code} · ${info.label}\n${info.description}\nClic para ver el catálogo de eventos.`;
  appendText(button, "span", info.code, `event-code${info.official ? "" : " is-unofficial"}`);
  appendText(button, "span", info.label, "event-label");
  button.addEventListener("click", () => showEventInHelp(info.code));
  td.appendChild(button);
  tr.appendChild(td);
}

function renderTable(operation, rows) {
  const properties = catalog.schemas[operation.responseSchema].properties;
  const table = document.createElement("table");
  table.className = "results-table";
  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const fieldNames = Object.keys(properties);
  const showActions = rows.some((row) => hasCoordinates(row) || vehicleIdOf(row) !== null);

  for (const name of fieldNames) {
    const cell = appendText(headerRow, "th", name);
    cell.title = name === "evento"
      ? "Código de evento de rastreo. El significado se muestra junto al código; clic en un código para ver el catálogo."
      : properties[name].description || name;
  }
  if (showActions) appendText(headerRow, "th", "Acciones");
  head.appendChild(headerRow);
  table.appendChild(head);

  const body = document.createElement("tbody");
  rows.forEach((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new Error("La respuesta contiene un registro con formato inválido.");
    }
    const tr = document.createElement("tr");
    for (const name of fieldNames) {
      if (name === "evento") {
        appendEventTableCell(tr, row[name]);
        continue;
      }
      const value = displayValue(row[name]);
      const td = appendText(tr, "td", value);
      if (value === "-") td.className = "is-empty";
    }
    if (showActions) {
      const td = document.createElement("td");
      td.className = "map-action-cell";
      const actions = document.createElement("div");
      actions.className = "table-actions";
      if (hasCoordinates(row)) {
        const mapButton = document.createElement("button");
        mapButton.type = "button";
        mapButton.className = "map-link-button";
        mapButton.textContent = "Ver en mapa";
        mapButton.title = `Centrar ${vehicleLabel(row)} en el mapa`;
        mapButton.addEventListener("click", () => focusVehicleOnMap(index));
        actions.appendChild(mapButton);
      }
      if (vehicleIdOf(row) !== null) {
        const trajectoryButton = document.createElement("button");
        trajectoryButton.type = "button";
        trajectoryButton.className = "map-link-button";
        trajectoryButton.textContent = "Trayectoria";
        trajectoryButton.title = `Ver trayectoria de ${vehicleLabel(row)}`;
        trajectoryButton.addEventListener("click", () => openTrajectoryForRow(row));
        actions.appendChild(trajectoryButton);
      }
      if (actions.childElementCount > 0) {
        td.appendChild(actions);
      } else {
        td.classList.add("is-empty");
        td.textContent = "—";
      }
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
  table.appendChild(body);

  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  wrap.appendChild(table);
  if (rows.length === 0) {
    appendText(wrap, "p", currentRows.length ? "Sin entidades para la búsqueda o los filtros actuales." : "Sin registros para mostrar.", "table-empty-note");
  }
  elements.tableView.replaceChildren(wrap);
}

/* ---------- Vistas de resultado ---------- */

function setActiveView(view, options = {}) {
  const mapAvailable = mapState.pointCount > 0 || trajectoryState.vehicleId !== null || options.allowEmptyMap;
  if (view === "map" && !mapAvailable && !options.force) view = "table";
  activeView = view;
  elements.emptyView.hidden = true;
  elements.mapView.hidden = view !== "map";
  elements.tableView.hidden = view !== "table";

  for (const button of elements.viewSwitch.querySelectorAll(".view-tab")) {
    const selected = button.dataset.view === view;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
    button.disabled = button.dataset.view === "map" && !mapAvailable && !options.force;
  }

  if (view === "map" && mapState.map) {
    requestAnimationFrame(() => {
      mapState.map.invalidateSize();
      if (options.fit !== false) fitMapToMarkers();
    });
  }
}

function focusVehicleOnMap(index) {
  const entry = mapState.markers.get(index);
  if (!entry) return;
  setActiveView("map", { fit: false });
  requestAnimationFrame(() => {
    if (!mapState.map) return;
    mapState.map.invalidateSize();
    mapState.map.setView([entry.coords.lat, entry.coords.lon], Math.max(mapState.map.getZoom(), 15));
    entry.marker.openPopup();
  });
}

/* ---------- Búsqueda, filtros y render de resultados ---------- */

function matchesSearch(row, query) {
  const tokens = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    row.vehiculo,
    row.patente,
    row.vehiculoId,
    row.operadorNombre,
    row.operador,
    eventSearchText(row.evento),
    row.cpuID,
    row.anexoNombre
  ].filter((value) => value !== null && value !== undefined).join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function getFilteredRows() {
  return currentRows.filter((row) => {
    if (!row || typeof row !== "object") return false;
    if (appState.onlyLocated && !hasCoordinates(row)) return false;
    if (appState.filter === "moving" && !isMovingRow(row)) return false;
    if (appState.filter === "idle" && isMovingRow(row)) return false;
    if (appState.filter === "stale" && !isStaleRow(row)) return false;
    return matchesSearch(row, appState.search);
  });
}

function syncSearchInputs(source) {
  if (elements.searchInput && source !== "top") elements.searchInput.value = appState.search;
  if (elements.quickSearch && source !== "bottom") elements.quickSearch.value = appState.search;
  if (elements.searchClear) elements.searchClear.hidden = !appState.search;
}

function scheduleSearch(value, source) {
  appState.search = value;
  syncSearchInputs(source);
  if (!currentOperation) {
    updateToolbarState();
    return;
  }
  if (searchTimer) clearTimeout(searchTimer);
  applyFilters({ fit: false });
  searchTimer = setTimeout(() => {
    searchTimer = null;
    if (appState.view === "posiciones" && activeView === "map" && mapState.map && filteredRows.length > 0) {
      mapState.map.invalidateSize();
      fitMapToMarkers();
    }
  }, 280);
}

function updateFilterCounts() {
  const total = currentRows.length;
  const moving = currentRows.filter(isMovingRow).length;
  const stale = currentRows.filter(isStaleRow).length;
  elements.countFilterAll.textContent = String(total);
  elements.countFilterMoving.textContent = String(moving);
  elements.countFilterIdle.textContent = String(total - moving);
  elements.countFilterStale.textContent = String(stale);
}

function updateFilterUi() {
  let activeCount = 0;
  if (appState.filter !== "all") activeCount += 1;
  if (appState.onlyLocated) activeCount += 1;
  for (const button of elements.filterButtons) {
    const active = button.dataset.filter === appState.filter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  if (elements.onlyLocated) elements.onlyLocated.checked = appState.onlyLocated;
  elements.filterToggleCount.hidden = activeCount === 0;
  elements.filterToggleCount.textContent = String(activeCount);
  elements.filterToggle.classList.toggle("is-active", activeCount > 0);
}

function setFilter(filter) {
  if (!["all", "moving", "idle", "stale"].includes(filter)) return;
  appState.filter = filter;
  updateFilterUi();
  if (currentOperation) applyFilters({ fit: true });
}

function resetFilters() {
  appState.search = "";
  appState.filter = "all";
  appState.onlyLocated = false;
  syncSearchInputs();
  updateFilterUi();
  toggleFilterPopover(false);
  if (currentOperation) applyFilters({ fit: true });
  else updateToolbarState();
}

function buildResultsStatus(rows, hasMapPoints, options) {
  const total = currentRows.length;
  const shown = rows.length;
  const timeLabel = new Date().toLocaleTimeString("es-AR", { hour12: false });
  if (shown === 0 && total > 0) {
    return { kind: "warning", text: `Ninguna entidad coincide con la búsqueda o los filtros actuales (${total} en total).` };
  }
  if (options.filterUpdate) {
    const filteredText = shown === total ? `${shown} entidades` : `${shown} de ${total} entidades`;
    return { kind: "info", text: `Mostrando ${filteredText}${hasMapPoints ? `; ${mapState.pointCount} con ubicación en el mapa` : ""}.` };
  }
  const prefix = options.liveSource === "initial"
    ? "Últimas posiciones cargadas"
    : options.silent
      ? `Posiciones actualizadas (${timeLabel})`
      : "Consulta completada";
  const filtered = shown !== total;
  const countPhrase = filtered
    ? `${shown} de ${total} registros visibles`
    : `${shown} registro${shown === 1 ? "" : "s"} recibido${shown === 1 ? "" : "s"}`;
  return {
    kind: "success",
    text: `${prefix}. ${countPhrase} de la API simulada${hasMapPoints ? `; ${mapState.pointCount} con ubicación en el mapa` : ""}.`
  };
}

function renderFilteredResults(options = {}) {
  if (!currentOperation) return;
  const rows = getFilteredRows();
  filteredRows = rows;

  renderTable(currentOperation, rows);
  const hasMapPoints = renderMap(rows, { fit: options.fit !== false });
  elements.viewSwitch.hidden = false;
  elements.count.textContent = rows.length === currentRows.length ? String(rows.length) : `${rows.length} / ${currentRows.length}`;

  if (!options.preserveStatus) {
    const status = buildResultsStatus(rows, hasMapPoints, options);
    setStatus(status.text, status.kind);
  }

  elements.emptyView.hidden = true;
  if (options.preserveView) {
    const keepMapForFilter = Boolean(options.filterUpdate) && trajectoryState.vehicleId === null;
    let target = activeView;
    if (target === "map" && !hasMapPoints && trajectoryState.vehicleId === null && !keepMapForFilter) target = "table";
    setActiveView(target, { fit: options.fit !== false, force: keepMapForFilter && target === "map" });
  } else {
    setActiveView(hasMapPoints ? "map" : "table", { fit: options.fit !== false });
  }

  renderEntitiesDrawer();
  updatePositionsChrome();
  updateFilterCounts();
  updateFilterUi();
  updateToolbarState();
}

function applyFilters(options = {}) {
  if (!currentOperation) return;
  renderFilteredResults({
    fit: options.fit === true,
    preserveView: true,
    silent: true,
    filterUpdate: true,
    preserveStatus: false
  });
}

function renderRows(operation, rows, options = {}) {
  currentOperation = operation;
  currentRows = rows;
  if (operation.id === "UltimaPosicion") {
    liveRows = rows.slice();
    liveUpdatedAt = new Date();
    appState.liveError = "";
    populateVehiclePicker();
  }
  if (!options.preserveFilters) {
    appState.search = "";
    appState.filter = "all";
    appState.onlyLocated = false;
    if (elements.onlyLocated) elements.onlyLocated.checked = false;
    syncSearchInputs();
  }
  renderFilteredResults({
    fit: options.fit !== false,
    preserveView: Boolean(options.preserveView),
    silent: Boolean(options.silent),
    liveSource: options.liveSource
  });
  updateAutoRefreshControls();
  renderIndicators();
  updateTopbarContext();
}

/* ---------- Indicadores ---------- */

function renderBarList(container, items, emptyText) {
  container.replaceChildren();
  if (items.length === 0) {
    appendText(container, "p", emptyText || "Sin datos para mostrar.", "bar-empty");
    return;
  }
  const max = Math.max(1, ...items.map((item) => item.count));
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "bar-row";
    if (item.title) row.title = item.title;
    appendText(row, "span", item.label, "bar-row-label");
    const track = document.createElement("div");
    track.className = "bar-row-track";
    const fill = document.createElement("span");
    fill.className = `bar-fill ${item.tone || "indigo"}`;
    fill.style.width = `${item.count > 0 ? Math.max(3, Math.round((item.count / max) * 100)) : 0}%`;
    track.appendChild(fill);
    row.appendChild(track);
    appendText(row, "span", formatNumber(item.count), "bar-row-value");
    container.appendChild(row);
  }
}

function renderStaleTable(rows) {
  elements.staleTableBody.replaceChildren();
  if (rows.length === 0) {
    const tr = document.createElement("tr");
    const td = appendText(tr, "td", "Sin entidades para mostrar.", "mini-table-empty");
    td.colSpan = 5;
    elements.staleTableBody.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const tr = document.createElement("tr");
    const status = entityStatus(row);
    const id = vehicleIdOf(row);
    const age = rowAgeMs(row);

    const entityTd = document.createElement("td");
    const cell = document.createElement("div");
    cell.className = "entity-cell";
    appendText(cell, "span", "", `status-dot ${status}`);
    const copy = document.createElement("div");
    appendText(copy, "strong", entityTitle(row));
    const evt = eventInfo(row.evento);
    const eventText = evt ? (evt.official ? `${evt.code} ${evt.label}` : `${evt.code} sin leyenda`) : "";
    const meta = [id !== null ? `#${id}` : "", eventText].filter(Boolean).join(" · ");
    const metaNode = appendText(copy, "small", meta || "Sin evento");
    if (evt) metaNode.title = evt.description;
    cell.appendChild(copy);
    entityTd.appendChild(cell);
    tr.appendChild(entityTd);

    appendText(tr, "td", entityOperator(row));

    const signalTd = document.createElement("td");
    signalTd.className = "signal-cell";
    appendText(signalTd, "strong", age === null ? "Sin fecha" : formatAge(age));
    appendText(signalTd, "small", formatDateTime(row.fechaHora));
    tr.appendChild(signalTd);

    const badgeTd = document.createElement("td");
    appendText(badgeTd, "span", ENTITY_STATUS[status].badge, `badge ${status}`);
    tr.appendChild(badgeTd);

    const actionTd = document.createElement("td");
    actionTd.className = "cell-action";
    if (id !== null) {
      const button = appendText(actionTd, "button", "Ver", "row-action");
      button.type = "button";
      button.dataset.vehicleId = String(id);
      button.title = `Ver ${entityTitle(row)} en el mapa`;
    } else {
      appendText(actionTd, "span", "—");
    }
    tr.appendChild(actionTd);
    elements.staleTableBody.appendChild(tr);
  }
}

function renderFastList(rows) {
  elements.fastList.replaceChildren();
  if (rows.length === 0) {
    appendText(elements.fastList, "li", "No hay entidades circulando en este momento.", "rank-empty");
    return;
  }
  rows.forEach((row, index) => {
    const item = document.createElement("li");
    item.className = "rank-item";
    appendText(item, "span", String(index + 1), "rank-num");
    const main = document.createElement("div");
    main.className = "rank-main";
    appendText(main, "strong", entityTitle(row));
    appendText(main, "small", entityOperator(row));
    item.appendChild(main);
    const speed = document.createElement("span");
    speed.className = "rank-speed";
    speed.append(document.createTextNode(`${formatNumber(row.velocidad)} `));
    appendText(speed, "small", "km/h");
    item.appendChild(speed);
    const id = vehicleIdOf(row);
    if (id !== null) {
      const button = appendText(item, "button", "Ver", "row-action");
      button.type = "button";
      button.dataset.vehicleId = String(id);
      button.title = `Ver ${entityTitle(row)} en el mapa`;
    }
    elements.fastList.appendChild(item);
  });
}

function setBarWidth(element, percentage) {
  const value = Math.max(0, Math.min(100, Number(percentage) || 0));
  element.style.width = `${value}%`;
}

function updateLiveLoadingUi() {
  const busy = liveLoading;
  for (const button of [elements.globalRefresh, elements.indicatorsRefresh, elements.positionsRefresh, elements.indicadoresLoad]) {
    if (button) button.classList.toggle("is-spinning", busy);
  }
  if (elements.indicadoresLoad) {
    elements.indicadoresLoad.disabled = busy || !hasLiveOperation();
  }
  if (elements.indicatorsRefresh) elements.indicatorsRefresh.disabled = busy || !hasLiveOperation();
}

function renderIndicators() {
  const hasData = liveRows.length > 0;
  elements.indicadorUpdated.textContent = `Última actualización: ${liveUpdatedAt ? formatFullDateTime(liveUpdatedAt) : "—"}`;
  elements.indicadorSource.textContent = hasData
    ? `Datos simulados · Última posición (${formatNumber(liveRows.length)} entidades)`
    : "Datos simulados · Última posición";

  elements.navLiveCount.hidden = liveRows.length === 0;
  elements.navLiveCount.textContent = formatNumber(liveRows.length);

  elements.indicadoresEmpty.hidden = hasData;
  elements.indicadoresContent.hidden = !hasData;
  elements.indicadoresError.hidden = !(hasData && appState.liveError);

  if (!hasData) {
    if (elements.staleDownload) elements.staleDownload.disabled = true;
    if (elements.fastDownload) elements.fastDownload.disabled = true;
    elements.indicadoresEmpty.classList.toggle("is-loading", liveLoading);
    if (liveLoading) {
      elements.indicadoresEmptyTitle.textContent = "Cargando últimas posiciones…";
      elements.indicadoresEmptyText.textContent = "Consultando la API simulada de la flota.";
    } else {
      elements.indicadoresEmptyTitle.textContent = "Sin datos de flota todavía";
      elements.indicadoresEmptyText.textContent = appState.liveError || "Cargá la última posición de la flota de ejemplo para completar los indicadores.";
    }
    updateLiveLoadingUi();
    return;
  }

  if (appState.liveError) elements.indicadoresError.textContent = appState.liveError;
  const stats = computeFleetStats(liveRows);
  const total = stats.total;

  elements.entitiesTotalBadge.textContent = formatNumber(total);
  elements.kpiTotal.textContent = formatNumber(total);
  elements.kpiMoving.textContent = formatNumber(stats.movingCount);
  elements.kpiIdle.textContent = formatNumber(stats.idleCount);
  setBarWidth(elements.barTotal, total > 0 ? 100 : 0);
  setBarWidth(elements.barMoving, total > 0 ? (stats.movingCount / total) * 100 : 0);
  setBarWidth(elements.barIdle, total > 0 ? (stats.idleCount / total) * 100 : 0);

  elements.entitiesStaleNote.classList.toggle("is-ok", stats.staleCount === 0);
  elements.entitiesStaleNote.textContent = stats.staleCount > 0
    ? `${formatNumber(stats.staleCount)} entidad${stats.staleCount === 1 ? "" : "es"} lleva${stats.staleCount === 1 ? "" : "n"} más de 1 h sin reportar.`
    : "Todas las entidades reportaron en la última hora.";

  elements.velocitySummary.textContent = stats.movingCount > 0
    ? `Promedio ${formatNumber(stats.avgSpeed)} km/h · Máx. ${formatNumber(stats.maxSpeed)} km/h`
    : "Sin vehículos en circulación";
  renderBarList(
    elements.velocityBars,
    stats.movingCount > 0 ? stats.buckets.map((bucket) => ({ ...bucket, tone: "green" })) : [],
    "No hay entidades circulando en este momento."
  );
  renderBarList(elements.freshnessBars, stats.freshness);

  const events = eventDistribution(liveRows);
  if (elements.eventsSummary) {
    elements.eventsSummary.textContent = events.total
      ? `${formatNumber(liveRows.length)} entidades · ${formatNumber(events.total)} código${events.total === 1 ? "" : "s"} de evento en el último reporte`
      : "Sin eventos para mostrar";
  }
  if (elements.eventBars) {
    renderBarList(
      elements.eventBars,
      events.items.map((item) => ({
        label: `${item.code} · ${item.label}`,
        count: item.count,
        tone: item.official ? "indigo" : "muted",
        title: `${item.code} · ${item.label}\n${item.description}`
      })),
      "Sin eventos para mostrar."
    );
  }
  renderEventCadence();

  renderStaleTable(stats.staleTop);
  renderFastList(stats.fastest);
  if (elements.staleDownload) elements.staleDownload.disabled = stats.staleTop.length === 0;
  if (elements.fastDownload) elements.fastDownload.disabled = stats.fastest.length === 0;
  updateLiveLoadingUi();
}

function showFatalError(message) {
  appState.liveError = message;
  elements.indicadoresEmpty.hidden = false;
  elements.indicadoresContent.hidden = true;
  elements.indicadoresEmptyTitle.textContent = "No se pudo cargar la aplicación";
  elements.indicadoresEmptyText.textContent = message;
  elements.indicadoresLoad.disabled = true;
  elements.indicadoresLoad.hidden = true;
  setStatus(message, "error");
  showQueryFeedback(message, "error");
}

/* ---------- Drawer de entidades y foco en mapa ---------- */

function focusRowInCurrentResults(row) {
  const idx = filteredRows.indexOf(row);
  if (idx === -1) return;
  setActiveView("map", { fit: false });
  requestAnimationFrame(() => {
    if (mapState.map) mapState.map.invalidateSize();
    requestAnimationFrame(() => focusVehicleOnMap(idx));
  });
  if (isMobileLayout()) setEntitiesDrawer(false);
}

function openTrajectoryFromDrawer(row) {
  openTrajectoryForRow(row);
  if (window.innerWidth <= 1000) setEntitiesDrawer(false);
}

function renderEntitiesDrawer() {
  const rows = filteredRows;
  elements.entitiesToggleCount.textContent = String(rows.length);
  elements.entitiesToggleCount.hidden = currentRows.length === 0;
  elements.entitiesDrawerSub.textContent = currentRows.length
    ? `${formatNumber(rows.length)} de ${formatNumber(currentRows.length)} vehículos`
    : "0 vehículos";
  elements.entitiesList.replaceChildren();

  if (rows.length === 0) {
    appendText(
      elements.entitiesList,
      "p",
      currentRows.length ? "No hay entidades para mostrar con la búsqueda o los filtros actuales." : "Cargá últimas posiciones para listar las entidades de la flota.",
      "drawer-empty"
    );
    return;
  }

  const priority = { moving: 0, idle: 1, stale: 2 };
  const sorted = rows.slice().sort((a, b) => {
    const diff = priority[entityStatus(a)] - priority[entityStatus(b)];
    if (diff !== 0) return diff;
    const speedDiff = (Number(b.velocidad) || 0) - (Number(a.velocidad) || 0);
    if (speedDiff !== 0) return speedDiff;
    return entityTitle(a).localeCompare(entityTitle(b), "es", { numeric: true });
  });
  const limit = 300;
  for (const row of sorted.slice(0, limit)) {
    const status = entityStatus(row);
    const id = vehicleIdOf(row);
    const age = rowAgeMs(row);
    const item = document.createElement("div");
    item.className = "entity-item";

    const main = document.createElement("button");
    main.type = "button";
    main.className = "entity-item-main";
    main.title = `Ubicar ${entityTitle(row)} en el mapa · ${eventSummary(row.evento)}`;
    main.addEventListener("click", () => focusRowInCurrentResults(row));
    appendText(main, "span", "", `entity-item-dot ${status}`);
    const text = document.createElement("span");
    text.className = "entity-item-text";
    appendText(text, "strong", entityTitle(row));
    appendText(text, "small", `${entityOperator(row)}${id !== null ? ` · #${id}` : ""}`);
    const evt = eventInfo(row.evento);
    if (evt) {
      const eventLine = appendText(text, "small", `${evt.code} · ${evt.label}`, `entity-item-event${evt.official ? "" : " is-unofficial"}`);
      eventLine.title = evt.description;
    }
    main.appendChild(text);
    const meta = document.createElement("span");
    meta.className = "entity-item-meta";
    appendText(meta, "strong", Number(row.velocidad) > 0 ? `${formatNumber(row.velocidad)} km/h` : ENTITY_STATUS[status].label);
    appendText(meta, "small", age === null ? "Sin fecha" : formatAge(age));
    main.appendChild(meta);
    item.appendChild(main);

    if (id !== null) {
      const routeButton = document.createElement("button");
      routeButton.type = "button";
      routeButton.className = "entity-item-route";
      routeButton.title = `Ver trayectoria de ${entityTitle(row)}`;
      routeButton.setAttribute("aria-label", `Ver trayectoria de ${entityTitle(row)}`);
      routeButton.innerHTML = '<svg class="icon"><use href="#i-route"></use></svg>';
      routeButton.addEventListener("click", () => openTrajectoryFromDrawer(row));
      item.appendChild(routeButton);
    }
    elements.entitiesList.appendChild(item);
  }
  if (sorted.length > limit) {
    appendText(elements.entitiesList, "p", `Mostrando ${limit} de ${formatNumber(sorted.length)} entidades. Usá la búsqueda para acotar la lista.`, "drawer-more");
  }
}

function setEntitiesDrawer(open) {
  appState.entitiesOpen = Boolean(open);
  if (!elements.entitiesDrawer) return;
  elements.entitiesDrawer.classList.toggle("is-open", appState.entitiesOpen);
  elements.entitiesDrawer.setAttribute("aria-hidden", String(!appState.entitiesOpen));
  elements.entitiesToggle.setAttribute("aria-pressed", String(appState.entitiesOpen));
  if (appState.entitiesOpen) renderEntitiesDrawer();
}

function toggleEntitiesDrawer() {
  setEntitiesDrawer(!appState.entitiesOpen);
}

function liveOperation() {
  if (!catalog) return null;
  return catalog.operations.find((operation) => operation.id === "UltimaPosicion") || null;
}

function hasLiveOperation() {
  const operation = liveOperation();
  return Boolean(operation && operationStatus(operation).available);
}

function focusEntityOnMap(vehicleId) {
  const id = Number(vehicleId);
  if (!Number.isInteger(id) || id <= 0) return;
  let idx = filteredRows.findIndex((row) => vehicleIdOf(row) === id);

  if (idx === -1 && currentOperation && currentOperation.id !== "UltimaPosicion" && liveRows.length > 0) {
    const operation = liveOperation();
    if (operation) {
      currentOperation = operation;
      currentRows = liveRows.slice();
      appState.search = "";
      appState.filter = "all";
      appState.onlyLocated = false;
      syncSearchInputs();
      updateFilterUi();
      renderFilteredResults({ fit: false, preserveView: false, silent: true, preserveStatus: true });
      updateAutoRefreshControls();
      idx = filteredRows.findIndex((row) => vehicleIdOf(row) === id);
    }
  }

  if (idx === -1 && currentRows.length > 0) {
    appState.search = "";
    appState.filter = "all";
    appState.onlyLocated = false;
    syncSearchInputs();
    updateFilterUi();
    toggleFilterPopover(false);
    renderFilteredResults({ fit: false, preserveView: true, silent: true, preserveStatus: true, filterUpdate: true });
    idx = filteredRows.findIndex((row) => vehicleIdOf(row) === id);
  }
  if (idx === -1) return;

  setAppView("posiciones", { fit: false });
  requestAnimationFrame(() => {
    if (mapState.map) mapState.map.invalidateSize();
    requestAnimationFrame(() => focusVehicleOnMap(idx));
  });
}

/* ---------- Barra de posiciones, topbar y navegación ---------- */

function updatePositionsChrome() {
  const isLive = !currentOperation || currentOperation.id === "UltimaPosicion";
  elements.title.textContent = currentOperation
    ? currentOperation.id === "UltimaPosicion" ? "Últimas posiciones" : currentOperation.label
    : "Resultados";
  elements.bottomTitle.textContent = isLive ? "Últimas Posiciones" : currentOperation.label;
  const stamp = isLive ? liveUpdatedAt : appState.lastQueryAt || liveUpdatedAt;
  elements.bottomTime.textContent = formatClock(stamp);

  const total = currentRows.length;
  const shown = filteredRows.length;
  const moving = filteredRows.filter(isMovingRow).length;
  let summary;
  if (total === 0) summary = "Sin datos cargados";
  else if (shown !== total) summary = `${formatNumber(shown)} de ${formatNumber(total)} entidades · ${formatNumber(moving)} circulando`;
  else summary = `${formatNumber(total)} entidades · ${formatNumber(moving)} circulando`;
  elements.bottomSummary.textContent = summary;
}

function updateTopbarContext() {
  if (!elements.templateLabel) return;
  if (currentOperation) {
    const isLive = currentOperation.id === "UltimaPosicion";
    elements.templateLabel.textContent = isLive ? "Última posición · toda la flota" : currentOperation.label;
    const pieces = ["Datos simulados", `${formatNumber(currentRows.length)} registro${currentRows.length === 1 ? "" : "s"}`];
    if (isLive && liveUpdatedAt) pieces.push(formatClock(liveUpdatedAt));
    elements.templateSub.textContent = pieces.join(" · ");
  } else {
    elements.templateLabel.textContent = "Flota demo · PulsoFlota";
    elements.templateSub.textContent = "Datos simulados en el navegador";
  }
}

function updateToolbarState() {
  const hasResults = currentRows.length > 0;
  const canLocate = hasResults || trajectoryState.vehicleId !== null;
  const liveAvailable = hasLiveOperation();
  if (elements.searchInput) elements.searchInput.disabled = !hasResults;
  if (elements.quickSearch) elements.quickSearch.disabled = !hasResults;
  if (elements.searchClear) elements.searchClear.hidden = !appState.search;
  if (elements.filterToggle) elements.filterToggle.disabled = !hasResults;
  if (elements.entitiesToggle) elements.entitiesToggle.disabled = !hasResults;
  if (elements.mapFit) elements.mapFit.disabled = !canLocate;
  if (elements.bottomFit) elements.bottomFit.disabled = !canLocate;
  if (elements.bottomTable) elements.bottomTable.disabled = !hasResults;
  if (elements.positionsRefresh) elements.positionsRefresh.disabled = liveLoading || !liveAvailable;
  if (elements.globalRefresh) elements.globalRefresh.disabled = liveLoading || !liveAvailable;
  if (elements.indicatorsRefresh) elements.indicatorsRefresh.disabled = liveLoading || !liveAvailable;
  if (elements.downloadCsv) elements.downloadCsv.disabled = !currentOperation || filteredRows.length === 0;
  if (elements.entitiesToggleCount) {
    elements.entitiesToggleCount.textContent = String(filteredRows.length);
    elements.entitiesToggleCount.hidden = !hasResults;
  }
}

const VIEW_TITLES = {
  indicadores: "Indicadores",
  posiciones: "Últimas posiciones",
  consulta: "Consulta de posiciones"
};

function setAppView(view, options = {}) {
  if (!Object.prototype.hasOwnProperty.call(VIEW_TITLES, view)) return;
  appState.view = view;
  for (const button of elements.navButtons) {
    const active = button.dataset.navView === view;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const panel of elements.viewPanels) {
    panel.hidden = panel.dataset.viewPanel !== view;
  }
  document.body.dataset.view = view;
  document.title = `${VIEW_TITLES[view]} · PulsoFlota (demo)`;
  if (view !== "posiciones") setEntitiesDrawer(false);

  if (view === "indicadores") renderIndicators();
  if (view === "posiciones") {
    requestAnimationFrame(() => {
      if (mapState.map) {
        mapState.map.invalidateSize();
        if (activeView === "map" && options.fit !== false && currentRows.length > 0) fitMapToMarkers();
      }
      updatePositionsChrome();
    });
  }
  if (isMobileLayout()) closeMobileSidebar();
}

/* ---------- Tema, sidebar, modal y popover ---------- */

function applyTheme(theme) {
  const value = theme === "dark" ? "dark" : "light";
  appState.theme = value;
  document.documentElement.dataset.theme = value;
  const use = elements.themeToggle.querySelector("use");
  if (use) use.setAttribute("href", value === "dark" ? "#i-sun" : "#i-moon");
  const label = value === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  elements.themeToggle.title = `${label} (T)`;
  elements.themeToggle.setAttribute("aria-label", label);
  try {
    localStorage.setItem("pulsoflota.theme", value);
  } catch {}
}

function toggleTheme() {
  applyTheme(appState.theme === "dark" ? "light" : "dark");
}

function updateFullscreenButton() {
  const active = Boolean(document.fullscreenElement);
  const use = elements.fullscreenToggle.querySelector("use");
  if (use) use.setAttribute("href", active ? "#i-fullscreen-exit" : "#i-fullscreen");
  const label = active ? "Salir de pantalla completa" : "Pantalla completa";
  elements.fullscreenToggle.title = label;
  elements.fullscreenToggle.setAttribute("aria-label", label);
  setTimeout(() => {
    if (mapState.map) mapState.map.invalidateSize();
  }, 120);
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

function isMobileLayout() {
  return window.matchMedia("(max-width: 900px)").matches;
}

function closeMobileSidebar() {
  elements.appShell.classList.remove("is-mobile-open");
}

function toggleSidebar() {
  if (isMobileLayout()) {
    elements.appShell.classList.toggle("is-mobile-open");
    return;
  }
  const collapsed = !elements.appShell.classList.contains("is-collapsed");
  elements.appShell.classList.toggle("is-collapsed", collapsed);
  appState.sidebarCollapsed = collapsed;
  try {
    localStorage.setItem("pulsoflota.sidebarCollapsed", collapsed ? "1" : "0");
  } catch {}
  setTimeout(() => {
    if (mapState.map) mapState.map.invalidateSize();
  }, 260);
}

function toggleFilterPopover(open) {
  const shouldOpen = open === undefined ? elements.filterPopover.hidden : Boolean(open);
  elements.filterPopover.hidden = !shouldOpen;
  elements.filterToggle.setAttribute("aria-expanded", String(shouldOpen));
}

let lastFocusedBeforeHelp = null;

function openHelp(trigger) {
  lastFocusedBeforeHelp = document.activeElement;
  elements.helpModal.hidden = false;
  if (elements.eventSearch) {
    const code = typeof trigger === "string" ? trigger : "";
    elements.eventSearch.value = code;
    renderEventCatalog(code);
    renderEventCadence();
  }
  elements.helpClose.focus();
}

function showEventInHelp(code) {
  openHelp(typeof code === "string" ? code : "");
  if (elements.eventSearch) elements.eventSearch.focus();
}

function closeHelp() {
  elements.helpModal.hidden = true;
  if (lastFocusedBeforeHelp && typeof lastFocusedBeforeHelp.focus === "function") {
    lastFocusedBeforeHelp.focus();
  }
  lastFocusedBeforeHelp = null;
}

/* ---------- Actualización automática ---------- */

function isLiveOperation(operation = currentOperation) {
  return Boolean(operation && operation.id === "UltimaPosicion");
}

function updateAutoRefreshStatus() {
  const node = elements.autoRefreshStatus;
  if (!node) return;
  node.classList.remove("is-active", "is-busy");
  if (!autoState.enabled) {
    node.textContent = "Manual";
    return;
  }
  if (autoState.inFlight || liveLoading) {
    node.classList.add("is-busy");
    node.textContent = "Actualizando…";
    return;
  }
  const remaining = Math.max(0, Math.ceil((autoState.nextAt - Date.now()) / 1000));
  node.classList.add("is-active");
  node.textContent = `En ${remaining} s`;
}

function updateAutoRefreshControls() {
  const live = isLiveOperation();
  if (!live && autoState.enabled) stopAutoRefresh({ silent: true });
  if (elements.autoRefreshControls) elements.autoRefreshControls.hidden = !live;
  if (elements.autoRefreshToggle) elements.autoRefreshToggle.checked = live && autoState.enabled;
  updateAutoRefreshStatus();
}

function stopAutoRefresh(options = {}) {
  autoState.enabled = false;
  autoState.generation += 1;
  autoState.inFlight = false;
  autoState.nextAt = 0;
  if (autoState.tickTimer) {
    clearInterval(autoState.tickTimer);
    autoState.tickTimer = null;
  }
  if (elements.autoRefreshToggle) elements.autoRefreshToggle.checked = false;
  if (!options.silent) updateAutoRefreshStatus();
}

function startAutoRefresh() {
  if (!isLiveOperation()) return;
  const interval = Number(elements.autoRefreshInterval.value);
  autoState.intervalMs = Number.isFinite(interval) && interval > 0 ? interval : 30000;
  autoState.enabled = true;
  autoState.generation += 1;
  autoState.inFlight = false;
  autoState.nextAt = Date.now() + autoState.intervalMs;
  if (autoState.tickTimer) clearInterval(autoState.tickTimer);
  autoState.tickTimer = setInterval(autoRefreshTick, 1000);
  if (elements.autoRefreshToggle) elements.autoRefreshToggle.checked = true;
  updateAutoRefreshStatus();
}

function autoRefreshTick() {
  if (!autoState.enabled) return;
  if (!isLiveOperation()) {
    stopAutoRefresh({ silent: true });
    updateAutoRefreshControls();
    return;
  }
  if (Date.now() >= autoState.nextAt && !autoState.inFlight && !liveLoading) {
    runAutoRefresh();
  } else {
    updateAutoRefreshStatus();
  }
}

async function runAutoRefresh() {
  if (!autoState.enabled || autoState.inFlight || liveLoading) return;
  autoState.inFlight = true;
  updateAutoRefreshStatus();
  try {
    await refreshLivePositions({
      source: "auto",
      fit: false,
      preserveView: true,
      preserveFilters: true,
      navigate: false
    });
  } finally {
    autoState.inFlight = false;
    if (autoState.enabled) autoState.nextAt = Date.now() + autoState.intervalMs;
    updateAutoRefreshStatus();
  }
}

/* ---------- Ejecución de consultas ---------- */

async function executeQuery(operation, options = {}) {
  if (!operation || !catalog) return false;
  const silent = Boolean(options.silent);
  const isLive = operation.id === "UltimaPosicion";
  if (!silent) showQueryFeedback("");

  let url;
  let fetchOptions;
  try {
    const values = collectValues(operation);
    validateQuery(operation, values);
    ({ url, options: fetchOptions } = buildRequest(operation, values));
  } catch (error) {
    if (isLive) {
      appState.liveError = error.message;
      renderIndicators();
    }
    if (!silent) {
      showQueryFeedback(error.message, "error");
      setStatus(error.message, "error");
    }
    if (isLive) {
      liveLoading = false;
      updateLiveLoadingUi();
      updateToolbarState();
      updateAutoRefreshControls();
    }
    return false;
  }

  if (!silent) {
    elements.button.disabled = true;
    elements.button.classList.add("is-spinning");
    if (elements.submitLabel) elements.submitLabel.textContent = "Consultando…";
    showQueryFeedback(`Consultando ${operation.label} en la API simulada…`, "info");
  }

  try {
    const response = await fetch(url, fetchOptions);
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`La API simulada respondió HTTP ${response.status}.${text ? ` ${text.slice(0, 400)}` : ""}`);
    }
    let payload;
    if (!text) {
      payload = [];
    } else {
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error("La respuesta de la API simulada no es JSON válido.");
      }
    }
    const rows = normalizeRows(payload);
    for (const row of rows) {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        throw new Error("La respuesta contiene un registro con formato inválido.");
      }
    }

    appState.lastQueryAt = new Date();
    if (isLive) {
      liveUpdatedAt = appState.lastQueryAt;
      appState.liveError = "";
    }
    renderRows(operation, rows, {
      fit: options.fit !== false,
      preserveView: Boolean(options.preserveView),
      preserveFilters: Boolean(options.preserveFilters || silent),
      silent,
      liveSource: options.liveSource
    });
    if (!silent) showQueryFeedback("");
    if (!silent && options.navigate !== false) {
      setAppView("posiciones", { fit: false });
      requestAnimationFrame(() => {
        if (!mapState.map) return;
        mapState.map.invalidateSize();
        if (activeView === "map" && options.fit !== false) fitMapToMarkers();
      });
    }
    return true;
  } catch (error) {
    const message = error instanceof TypeError
      ? `No se pudo conectar con ${url.origin}. En esta demo las respuestas se generan en el navegador.`
      : error.message;
    if (isLive) {
      appState.liveError = message;
      setStatus(`No se pudieron actualizar las últimas posiciones: ${message}`, "error");
    } else if (!silent) {
      showQueryFeedback(message, "error");
      setStatus(message, "error");
    }
    return false;
  } finally {
    if (!silent) {
      elements.button.classList.remove("is-spinning");
      const op = selectedOperation();
      elements.button.disabled = !op || !operationStatus(op).available;
      if (elements.submitLabel) elements.submitLabel.textContent = "Consultar datos";
    }
    if (isLive) {
      liveLoading = false;
      updateLiveLoadingUi();
      renderIndicators();
      updateToolbarState();
      updateAutoRefreshControls();
    }
  }
}

async function refreshLivePositions(options = {}) {
  if (liveLoading) return false;
  const operation = liveOperation();
  if (!operation) return false;
  const proxyStatus = operationStatus(operation);
  if (!proxyStatus.available) {
    appState.liveError = proxyStatus.message;
    renderIndicators();
    updateToolbarState();
    return false;
  }

  const hadLive = isLiveOperation() && currentRows.length > 0;
  liveLoading = true;
  appState.liveError = "";
  updateLiveLoadingUi();
  updateToolbarState();
  renderIndicators();
  if (isLiveOperation()) setStatus("Actualizando últimas posiciones de la flota de ejemplo…", "info");

  try {
    return await executeQuery(operation, {
      silent: true,
      navigate: options.navigate === true,
      fit: options.fit !== undefined ? options.fit : !hadLive,
      preserveView: Boolean(options.preserveView || hadLive),
      preserveFilters: Boolean(options.preserveFilters || hadLive),
      liveSource: options.source || "manual"
    });
  } finally {
    liveLoading = false;
    updateLiveLoadingUi();
    renderIndicators();
    updateToolbarState();
    updateAutoRefreshControls();
  }
}

async function submitQuery(event) {
  if (event && typeof event.preventDefault === "function") event.preventDefault();
  const operation = selectedOperation();
  if (!operation) return;
  showQueryFeedback("");

  if (operation.id === "UltimaPosicion") {
    if (liveLoading) return;
    showQueryFeedback("Consultando última posición de la flota de ejemplo…", "info");
    const ok = await refreshLivePositions({ source: "form", fit: true, navigate: false, preserveView: false, preserveFilters: false });
    if (ok) {
      showQueryFeedback("");
      setAppView("posiciones", { fit: false });
      requestAnimationFrame(() => {
        if (!mapState.map) return;
        mapState.map.invalidateSize();
        if (activeView === "map" && mapState.pointCount > 0) fitMapToMarkers();
      });
    } else {
      showQueryFeedback(appState.liveError || "No se pudo consultar la última posición.", "error");
    }
    return;
  }

  await executeQuery(operation, { navigate: true, fit: true });
}

/* ---------- Exportación CSV ---------- */

function exportTimestamp(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
}

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(filename, headers, rows) {
  const lines = [headers, ...rows].map((line) => line.map(csvCell).join(";"));
  const blob = new Blob(["\ufeff" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function exportFilteredTable() {
  if (!currentOperation || filteredRows.length === 0) return;
  const responseSchema = catalog && catalog.schemas ? catalog.schemas[currentOperation.responseSchema] : null;
  const columns = responseSchema && responseSchema.properties
    ? Object.keys(responseSchema.properties)
    : Object.keys(filteredRows[0]);
  const hasStatus = filteredRows.some((row) => row && (row.velocidad !== undefined || row.fechaHora !== undefined));
  const hasEvent = columns.includes("evento");
  const headers = columns.slice();
  if (hasStatus) headers.push("Estado", "Antigüedad del reporte");
  if (hasEvent) headers.push("Evento (significado)");

  const rows = filteredRows.map((row) => {
    const line = columns.map((name) => {
      const value = row[name];
      if (value === null || value === undefined) return "";
      return typeof value === "object" ? JSON.stringify(value) : value;
    });
    if (hasStatus) {
      const age = rowAgeMs(row);
      line.push(ENTITY_STATUS[entityStatus(row)].label, age === null ? "" : formatAge(age).replace(/^hace /, ""));
    }
    if (hasEvent) line.push(eventCsvLabel(row.evento));
    return line;
  });

  const slug = currentOperation.id === "UltimaPosicion" ? "ultimas-posiciones" : currentOperation.id;
  const filename = `pulsoflota-${slug}-${exportTimestamp()}.csv`;
  downloadCsv(filename, headers, rows);
  const shown = filteredRows.length;
  const total = currentRows.length;
  setStatus(`Tabla filtrada descargada: ${filename} (${formatNumber(shown)}${shown !== total ? ` de ${formatNumber(total)}` : ""} filas).`, "success");
}

function exportStaleTable() {
  if (liveRows.length === 0) return;
  const stats = computeFleetStats(liveRows);
  const headers = ["Entidad", "ID", "Conductor", "Evento", "Evento (significado)", "Última señal", "Antigüedad", "Estado"];
  const rows = stats.staleTop.map((row) => {
    const age = rowAgeMs(row);
    return [
      entityTitle(row),
      vehicleIdOf(row) === null ? "" : vehicleIdOf(row),
      row.operadorNombre || row.operador || "",
      row.evento || "",
      eventCsvLabel(row.evento),
      formatDateTime(row.fechaHora),
      age === null ? "" : formatAge(age).replace(/^hace /, ""),
      ENTITY_STATUS[entityStatus(row)].label
    ];
  });
  downloadCsv(`pulsoflota-sin-reportar-${exportTimestamp()}.csv`, headers, rows);
}

function exportFastList() {
  if (liveRows.length === 0) return;
  const stats = computeFleetStats(liveRows);
  const headers = ["#", "Entidad", "ID", "Conductor", "Velocidad (km/h)", "Última señal"];
  const rows = stats.fastest.map((row, index) => [
    index + 1,
    entityTitle(row),
    vehicleIdOf(row) === null ? "" : vehicleIdOf(row),
    row.operadorNombre || row.operador || "",
    Number(row.velocidad) || 0,
    formatDateTime(row.fechaHora)
  ]);
  downloadCsv(`pulsoflota-mayor-velocidad-${exportTimestamp()}.csv`, headers, rows);
}

/* ---------- Utilidades de UI ---------- */

function fitCurrentMap() {
  if (!mapState.map) return;
  mapState.map.invalidateSize();
  if (activeView === "map" && trajectoryState.points.length > 0) {
    const latlngs = trajectoryState.points.map((point) => [point.lat, point.lon]);
    if (latlngs.length === 1) mapState.map.setView(latlngs[0], 15);
    else mapState.map.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40], maxZoom: 15 });
    return;
  }
  fitMapToMarkers();
}

function applyHistoryPreset(hours) {
  const toMs = nowWallClockMs();
  const fromMs = toMs - hours * 60 * 60 * 1000;
  const fromInput = document.getElementById("field-fechaDesde");
  const toInput = document.getElementById("field-fechaHasta");
  if (fromInput) fromInput.value = formatInputValue(fromMs);
  if (toInput) toInput.value = formatInputValue(toMs);
  showQueryFeedback(`Rango rápido aplicado: últimas ${hours} horas.`, "info");
}

function selectQuickVehicle() {
  const value = elements.vehiclePicker.value;
  const vehicleInput = document.getElementById("field-vehiculoId");
  if (vehicleInput) {
    vehicleInput.value = value;
    vehicleInput.dispatchEvent(new Event("input", { bubbles: true }));
  }
  showQueryFeedback("");
}

function resetQueryForm() {
  const operation = selectedOperation();
  if (!operation) return;
  for (const field of operation.fields) {
    if (field.type === "object" && field.schema === "Dias") {
      for (const checkbox of elements.fields.querySelectorAll(`input[data-group="${field.name}"]`)) checkbox.checked = false;
      continue;
    }
    const input = document.getElementById(`field-${field.name}`);
    if (!input || input.disabled) continue;
    input.value = "";
  }
  if (elements.vehiclePicker) elements.vehiclePicker.value = "";
  showQueryFeedback("");
}

function closeTopLayer() {
  if (!elements.helpModal.hidden) {
    closeHelp();
    return true;
  }
  if (!elements.filterPopover.hidden) {
    toggleFilterPopover(false);
    return true;
  }
  if (appState.entitiesOpen) {
    setEntitiesDrawer(false);
    return true;
  }
  if (elements.appShell.classList.contains("is-mobile-open")) {
    closeMobileSidebar();
    return true;
  }
  return false;
}

function isTypingTarget(target) {
  if (!target || !(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function handleGlobalKeydown(event) {
  if (event.key === "Escape") {
    if (closeTopLayer()) event.preventDefault();
    return;
  }
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTypingTarget(event.target)) return;

  const key = event.key.toLowerCase();
  if (key === "r") {
    event.preventDefault();
    if (!liveLoading && hasLiveOperation()) refreshLivePositions({ source: "manual", fit: false, preserveView: true, preserveFilters: true, navigate: false });
  } else if (key === "/") {
    event.preventDefault();
    if (appState.view !== "posiciones") setAppView("posiciones", { fit: false });
    requestAnimationFrame(() => {
      const target = elements.searchInput && !elements.searchInput.disabled ? elements.searchInput : elements.quickSearch;
      if (target && !target.disabled) {
        target.focus();
        target.select();
      }
    });
  } else if (key === "t") {
    event.preventDefault();
    toggleTheme();
  }
}

/* ---------- Eventos ---------- */

function manualRefresh() {
  if (liveLoading) return;
  refreshLivePositions({ source: "manual", fit: false, preserveView: true, preserveFilters: true, navigate: false });
}

function bindEvents() {
  for (const button of elements.navButtons) {
    button.addEventListener("click", () => setAppView(button.dataset.navView));
  }
  elements.sidebarToggle.addEventListener("click", toggleSidebar);
  elements.sidebarOverlay.addEventListener("click", closeMobileSidebar);
  elements.sidebarHelp.addEventListener("click", openHelp);
  elements.helpOpen.addEventListener("click", openHelp);
  elements.consultaHelp.addEventListener("click", openHelp);
  elements.helpClose.addEventListener("click", closeHelp);
  elements.helpDone.addEventListener("click", closeHelp);
  elements.helpModal.addEventListener("click", (event) => {
    if (event.target === elements.helpModal) closeHelp();
  });
  if (elements.eventSearch) {
    elements.eventSearch.addEventListener("input", () => renderEventCatalog(elements.eventSearch.value));
  }
  if (elements.eventsHelp) {
    elements.eventsHelp.addEventListener("click", () => {
      openHelp();
      if (elements.eventSearch) elements.eventSearch.focus();
    });
  }
  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.fullscreenToggle.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", updateFullscreenButton);
  elements.templatePill.addEventListener("click", () => setAppView("consulta"));

  for (const button of [elements.globalRefresh, elements.indicatorsRefresh, elements.positionsRefresh]) {
    if (button) button.addEventListener("click", manualRefresh);
  }
  elements.indicadoresLoad.addEventListener("click", () => refreshLivePositions({ source: "manual", fit: true, navigate: false }));
  elements.positionsLoad.addEventListener("click", () => refreshLivePositions({ source: "manual", fit: true, navigate: false }));
  elements.indicadoresGoConsulta.addEventListener("click", () => setAppView("consulta"));
  elements.positionsGoConsulta.addEventListener("click", () => setAppView("consulta"));

  elements.operation.addEventListener("change", () => {
    showQueryFeedback("");
    renderForm();
  });
  elements.form.addEventListener("submit", submitQuery);
  elements.resetButton.addEventListener("click", resetQueryForm);
  for (const button of elements.historyPresetButtons) {
    button.addEventListener("click", () => applyHistoryPreset(Number(button.dataset.historyHours) || 24));
  }
  if (elements.vehiclePicker) elements.vehiclePicker.addEventListener("change", selectQuickVehicle);

  elements.searchInput.addEventListener("input", () => scheduleSearch(elements.searchInput.value, "top"));
  elements.quickSearch.addEventListener("input", () => scheduleSearch(elements.quickSearch.value, "bottom"));
  elements.searchClear.addEventListener("click", () => {
    scheduleSearch("", "button");
    elements.searchInput.focus();
  });
  elements.filterToggle.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFilterPopover();
  });
  elements.filterPopover.addEventListener("click", (event) => event.stopPropagation());
  for (const button of elements.filterButtons) {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  }
  elements.onlyLocated.addEventListener("change", () => {
    appState.onlyLocated = elements.onlyLocated.checked;
    updateFilterUi();
    if (currentOperation) applyFilters({ fit: true });
    else updateToolbarState();
  });
  elements.filtersReset.addEventListener("click", resetFilters);
  document.addEventListener("click", () => {
    if (!elements.filterPopover.hidden) toggleFilterPopover(false);
  });

  elements.mapFit.addEventListener("click", fitCurrentMap);
  elements.bottomFit.addEventListener("click", fitCurrentMap);
  if (elements.downloadCsv) elements.downloadCsv.addEventListener("click", exportFilteredTable);
  if (elements.staleDownload) elements.staleDownload.addEventListener("click", exportStaleTable);
  if (elements.fastDownload) elements.fastDownload.addEventListener("click", exportFastList);
  elements.entitiesToggle.addEventListener("click", toggleEntitiesDrawer);
  elements.bottomEntities.addEventListener("click", toggleEntitiesDrawer);
  elements.entitiesClose.addEventListener("click", () => setEntitiesDrawer(false));
  elements.bottomTable.addEventListener("click", () => {
    if (currentRows.length === 0) return;
    const target = activeView === "map" ? "table" : "map";
    if (target === "map" && mapState.pointCount === 0 && trajectoryState.vehicleId === null) return;
    setActiveView(target, { fit: false });
  });
  elements.viewSwitch.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button || button.disabled) return;
    setActiveView(button.dataset.view, { fit: false });
  });

  for (const container of [elements.staleTableBody, elements.fastList]) {
    container.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-vehicle-id]");
      if (button) focusEntityOnMap(button.dataset.vehicleId);
    });
  }

  elements.mapType.addEventListener("change", () => {
    const value = Object.prototype.hasOwnProperty.call(MAP_TYPES, elements.mapType.value) ? elements.mapType.value : "standard";
    applyMapType(value);
    try {
      localStorage.setItem("pulsoflota.mapType", value);
    } catch {}
  });

  elements.autoRefreshToggle.addEventListener("change", () => {
    if (elements.autoRefreshToggle.checked) startAutoRefresh();
    else {
      stopAutoRefresh();
      updateAutoRefreshStatus();
    }
  });
  elements.autoRefreshInterval.addEventListener("change", () => {
    const interval = Number(elements.autoRefreshInterval.value);
    autoState.intervalMs = Number.isFinite(interval) && interval > 0 ? interval : 30000;
    if (autoState.enabled) autoState.nextAt = Date.now() + autoState.intervalMs;
    updateAutoRefreshStatus();
  });

  elements.trajectoryForm.addEventListener("submit", loadTrajectory);
  elements.trajectoryClear.addEventListener("click", () => clearTrajectory({ refit: true }));
  for (const button of elements.trajectoryPanel.querySelectorAll(".trajectory-presets button[data-hours]")) {
    button.addEventListener("click", () => {
      const hours = Number(button.dataset.hours) || 24;
      const endMs = trajectoryState.lastTimeMs !== null ? trajectoryState.lastTimeMs : nowWallClockMs();
      elements.trajectoryFrom.value = formatInputValue(endMs - hours * 60 * 60 * 1000);
      elements.trajectoryTo.value = formatInputValue(endMs);
      loadTrajectory();
    });
  }

  window.addEventListener("resize", () => {
    if (mapState.map) mapState.map.invalidateSize();
  });
  document.addEventListener("keydown", handleGlobalKeydown);
}

/* ---------- Inicialización ---------- */

async function initialize() {
  try {
    const storedTheme = localStorage.getItem("pulsoflota.theme");
    applyTheme(storedTheme === "dark" ? "dark" : "light");
    if (localStorage.getItem("pulsoflota.sidebarCollapsed") === "1") {
      elements.appShell.classList.add("is-collapsed");
      appState.sidebarCollapsed = true;
    }
    const storedMapType = localStorage.getItem("pulsoflota.mapType");
    if (storedMapType && Object.prototype.hasOwnProperty.call(MAP_TYPES, storedMapType)) elements.mapType.value = storedMapType;
  } catch {
    applyTheme("light");
  }
  updateFullscreenButton();
  setStatus("Consultá última posición para ver los datos de la flota.", "info");
  bindEvents();

  try {
    const response = await fetch(schemaUrl, { cache: "no-store" });
    if (!response.ok) throw new Error(`No se pudo cargar el esquema de operaciones (HTTP ${response.status}).`);
    catalog = await response.json();
  } catch (error) {
    showFatalError(error instanceof TypeError ? "No se pudo cargar el esquema de la demo." : error.message);
    return;
  }

  renderOperations();
  updateToolbarState();
  updateTopbarContext();
  updateFilterUi();
  updateAutoRefreshControls();
  setAppView("indicadores");

  if (hasLiveOperation()) {
    refreshLivePositions({ source: "initial", navigate: false });
  } else {
    const operation = liveOperation();
    appState.liveError = operation ? operationStatus(operation).message : "No se encontró la operación Última posición.";
    renderIndicators();
  }
}

initialize();




