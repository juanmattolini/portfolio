/* Cochera · demo estática de reserva de vehículos de la empresa.
   Sin dependencias, sin red: todo el estado vive en localStorage. */
(function () {
  'use strict';

  const STORAGE_KEY = 'cochera.demo.v2';
  const THEME_KEY = 'cochera.theme';
  const VERSION = 2;
  const CLOCK_MINUTES = 9 * 60 + 40;
  const OPEN_MIN = 8 * 60;
  const CLOSE_MIN = 19 * 60;
  const MAX_AUTO_MIN = 4 * 60;
  const PICKUP_EARLY_MIN = 15;
  const AGENDA_FROM = 7 * 60;
  const AGENDA_TO = 21 * 60;
  const AGENDA_SPAN = AGENDA_TO - AGENDA_FROM;
  const AGENDA_HOURS = AGENDA_SPAN / 60;
  const MAX_ADVANCE_DAYS = 14;
  const SLOT_STEP = 30;
  const DEFAULT_START = 13 * 60;
  const DEFAULT_END = 15 * 60;
  const VIEWS = ['resumen', 'reservar', 'agenda', 'vehiculos', 'reservas', 'aprobaciones'];
  const BLOCKING = new Set(['pendiente', 'confirmada', 'en_uso']);
  const HISTORY_STATES = new Set(['finalizada', 'cancelada', 'rechazada', 'no_retirada', 'vencida']);

  /* ---------- Utilidades de fecha y texto ---------- */

  const DAY_NAMES = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const DAY_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MONTH_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  const pad2 = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const realToday = () => isoOf(new Date());
  function parseISO(iso) {
    const p = String(iso).split('-').map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }
  function addDays(iso, n) {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return isoOf(d);
  }
  function dayDiff(iso, base) {
    return Math.round((parseISO(iso) - parseISO(base)) / 86400000);
  }
  function fmtDate(iso) {
    const d = parseISO(iso);
    return `${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
  }
  function fmtDateLong(iso) {
    const d = parseISO(iso);
    return `${DAY_LONG[d.getDay()]} ${d.getDate()} de ${MONTH_LONG[d.getMonth()]}`;
  }
  function fmtDateShort(iso) {
    const d = parseISO(iso);
    return `${pad2(d.getDate())} ${MONTH_SHORT[d.getMonth()]}`;
  }
  function fmtDateNum(iso) {
    const d = parseISO(iso);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  function relDay(iso, today) {
    const diff = dayDiff(iso, today);
    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Mañana';
    if (diff === -1) return 'Ayer';
    return fmtDate(iso);
  }
  function toMin(hhmm) {
    const p = String(hhmm).split(':').map(Number);
    return p[0] * 60 + (p[1] || 0);
  }
  function fromMin(mins) {
    return `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;
  }
  function fmtDur(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return `${h} h ${m} min`;
    if (h) return `${h} h`;
    return `${m} min`;
  }
  function fmtKm(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function stampISO(dateISO, minutes) {
    return `${dateISO}T${fromMin(minutes)}`;
  }
  function fmtStamp(stamp, today) {
    if (!stamp) return '—';
    const date = stamp.slice(0, 10);
    const time = stamp.slice(11, 16);
    const diff = dayDiff(date, today);
    const day = diff === 0 ? 'Hoy' : diff === 1 ? 'Mañana' : diff === -1 ? 'Ayer' : fmtDate(date);
    return `${day} ${time}`;
  }
  function fmtStampFull(stamp, today) {
    if (!stamp) return '—';
    return `${fmtDate(stamp.slice(0, 10))} ${stamp.slice(11, 16)}`;
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const icon = (name, cls) => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#${name}"></use></svg>`;

  /* ---------- Datos base (ficticios) ---------- */

  const USERS = [
    { id: 'u1', name: 'Mariana Ocampo', area: 'Administración de flota', role: 'admin', tone: 'indigo' },
    { id: 'u2', name: 'Tomás Rivarola', area: 'Comercial', role: 'empleado', tone: 'teal' },
    { id: 'u3', name: 'Camila Sosa', area: 'Operaciones', role: 'empleado', tone: 'pink' },
    { id: 'u4', name: 'Nicolás Aguirre', area: 'Logística', role: 'empleado', tone: 'orange' },
    { id: 'u5', name: 'Julieta Maldonado', area: 'Marketing', role: 'empleado', tone: 'green' },
    { id: 'u6', name: 'Federico Ibarra', area: 'Dirección', role: 'empleado', tone: 'red' },
  ];

  const CATEGORY_META = {
    'Hatchback': { icon: 'i-car', tone: 'teal' },
    'Sedán': { icon: 'i-car', tone: 'indigo' },
    'SUV': { icon: 'i-car', tone: 'green' },
    'Pick-up': { icon: 'i-truck', tone: 'orange' },
    'Utilitario': { icon: 'i-truck', tone: 'pink' },
    'Van': { icon: 'i-van', tone: 'slate' },
  };
  const CATEGORIES = ['Hatchback', 'Sedán', 'SUV', 'Pick-up', 'Utilitario', 'Van'];

  const VEHICLE_SEED = [
    { id: 'v1', name: 'Toyota Etios', kind: 'Hatchback', category: 'Hatchback', plate: 'LV 482 KT', year: 2022, fuel: 'Nafta', seats: 5, odometer: 48320, special: false },
    { id: 'v2', name: 'Chevrolet Onix', kind: 'Sedán', category: 'Sedán', plate: 'AB 731 QM', year: 2023, fuel: 'Nafta', seats: 5, odometer: 31450, special: false },
    { id: 'v3', name: 'Toyota Corolla', kind: 'Sedán híbrido', category: 'Sedán', plate: 'CD 219 RT', year: 2023, fuel: 'Híbrido', seats: 5, odometer: 27950, special: false },
    { id: 'v4', name: 'Volkswagen Taos', kind: 'SUV', category: 'SUV', plate: 'EF 904 PL', year: 2023, fuel: 'Nafta', seats: 5, odometer: 19240, special: false },
    { id: 'v5', name: 'Toyota SW4', kind: 'SUV 7 plazas', category: 'SUV', plate: 'GH 357 XZ', year: 2022, fuel: 'Diésel', seats: 7, odometer: 64870, special: false },
    { id: 'v6', name: 'Ford Ranger', kind: 'Pick-up', category: 'Pick-up', plate: 'JK 610 NB', year: 2022, fuel: 'Diésel', seats: 5, odometer: 58110, special: true },
    { id: 'v7', name: 'Volkswagen Amarok', kind: 'Pick-up', category: 'Pick-up', plate: 'LM 845 VC', year: 2023, fuel: 'Diésel', seats: 5, odometer: 58210, special: true, serviceOffset: 1, serviceTime: '17:00', serviceNote: 'Service de 60.000 km' },
    { id: 'v8', name: 'Renault Kangoo', kind: 'Utilitario', category: 'Utilitario', plate: 'NP 273 HD', year: 2022, fuel: 'Nafta', seats: 2, odometer: 41790, special: true },
    { id: 'v9', name: 'Mercedes-Benz Sprinter', kind: 'Van 9 plazas', category: 'Van', plate: 'QR 156 YF', year: 2021, fuel: 'Diésel', seats: 9, odometer: 88450, special: true },
    { id: 'v10', name: 'Fiat Cronos', kind: 'Sedán', category: 'Sedán', plate: 'ST 728 GJ', year: 2023, fuel: 'Nafta', seats: 5, odometer: 12680, special: false },
  ];

  /* Reservas de ejemplo: [vehículo, persona, día relativo a hoy, inicio, fin, estado, motivo, detalle, extras].
     Están ordenadas por fecha de creación: reciben los códigos RSV-0138 a RSV-0168. */
  function buildSeedState(today) {
    const S = (d, t) => `${addDays(today, d)}T${t}`;
    const F = 'finalizada', C = 'confirmada', P = 'pendiente', E = 'en_uso', CA = 'cancelada', R = 'rechazada';
    const rejectReason = 'Para eventos fuera del horario de oficina, pedila con 48 h de anticipación. Volvé a solicitar con otro horario.';
    const rows = [
      ['v2', 'u5', -5, '14:00', '16:30', CA, 'Trámite administrativo', 'Trámite en el centro', { created: S(-7, '09:30'), cancelledBy: 'u5', cancelledAt: S(-6, '08:15') }],
      ['v7', 'u4', -5, '08:00', '15:00', F, 'Traslado de materiales', 'Retiro de materiales en proveedor', { created: S(-6, '11:05'), approvedBy: 'u1', approvedAt: S(-6, '11:30'), kmStart: 57810, kmEnd: 58210, pickedAt: '08:04', returnedAt: '14:52' }],
      ['v4', 'u2', -5, '09:00', '12:00', F, 'Visita a cliente', 'Cliente en Funes', { created: S(-6, '14:20'), kmStart: 19180, kmEnd: 19240, pickedAt: '08:58', returnedAt: '11:55' }],
      ['v10', 'u6', 1, '17:00', '19:00', C, 'Reunión externa', 'Cámara de comercio', { created: S(-2, '09:10') }],
      ['v3', 'u5', 2, '14:00', '17:00', C, 'Reunión externa', 'Agencia de medios', { created: S(-2, '09:50') }],
      ['v9', 'u5', 1, '15:00', '20:00', R, 'Reunión externa', 'Evento de fin de año con clientes', { created: S(-2, '10:15'), rejectedBy: 'u1', rejectedAt: S(-1, '09:05'), rejectReason: rejectReason }],
      ['v4', 'u6', -1, '16:00', '18:00', CA, 'Reunión externa', 'Estudio jurídico', { created: S(-2, '10:40'), cancelledBy: 'u6', cancelledAt: S(-2, '16:20') }],
      ['v10', 'u3', -1, '14:00', '16:00', F, 'Trámite administrativo', 'Trámite en el centro', { created: S(-2, '12:00'), kmStart: 12640, kmEnd: 12680, pickedAt: '13:57', returnedAt: '15:52' }],
      ['v1', 'u2', -1, '09:00', '11:30', F, 'Visita a cliente', 'Cliente en el centro', { created: S(-2, '12:35'), kmStart: 48270, kmEnd: 48320, pickedAt: '08:55', returnedAt: '11:22' }],
      ['v8', 'u4', -1, '10:00', '12:00', F, 'Traslado de materiales', 'Entrega de insumos en sucursal', { created: S(-2, '15:10'), approvedBy: 'u1', approvedAt: S(-2, '15:40'), kmStart: 41660, kmEnd: 41790, pickedAt: '09:58', returnedAt: '11:48' }],
      ['v10', 'u5', 0, '08:00', '09:00', C, 'Trámite administrativo', 'Trámite en el banco', { created: S(-2, '15:30') }],
      ['v5', 'u1', 0, '08:00', '09:20', F, 'Traslado de equipo', 'Reunión de dirección en planta', { created: S(-2, '16:10'), kmStart: 64840, kmEnd: 64870, pickedAt: '08:03', returnedAt: '09:18' }],
      ['v6', 'u2', -1, '08:30', '11:00', F, 'Visita a cliente', 'Obra en Roldán', { created: S(-2, '17:15'), approvedBy: 'u1', approvedAt: S(-2, '17:30'), kmStart: 58060, kmEnd: 58110, pickedAt: '08:26', returnedAt: '10:50' }],
      ['v3', 'u1', 0, '08:30', '12:30', E, 'Visita a cliente', 'Planta industrial en Alvear', { created: S(-2, '17:42'), kmStart: 27950, pickedAt: '08:32' }],
      ['v3', 'u1', 1, '14:00', '18:00', C, 'Visita a cliente', 'Planta industrial en Alvear', { created: S(-2, '18:10') }],
      ['v9', 'u5', 1, '08:00', '11:00', P, 'Traslado de equipo', 'Evento regional en Santa Fe', { created: S(-1, '08:20') }],
      ['v1', 'u3', 0, '09:00', '11:00', C, 'Entrega o retiro de documentos', 'Cliente en el centro', { created: S(-1, '08:45') }],
      ['v4', 'u5', 1, '10:00', '13:00', C, 'Reunión externa', 'Agencia de publicidad', { created: S(-1, '09:30') }],
      ['v2', 'u2', 1, '09:00', '11:00', C, 'Visita a cliente', 'Cliente en Funes', { created: S(-1, '09:55') }],
      ['v4', 'u5', 0, '10:30', '12:00', C, 'Reunión externa', 'Estudio contable', { created: S(-1, '10:30') }],
      ['v5', 'u2', 2, '10:00', '16:00', P, 'Reunión externa', 'Visita a proveedor en Córdoba', { created: S(-1, '11:10') }],
      ['v2', 'u3', 0, '15:00', '17:30', C, 'Visita a cliente', 'Cliente en Granadero Baigorria', { created: S(-1, '11:45') }],
      ['v10', 'u2', 0, '13:00', '15:00', C, 'Visita a cliente', 'Cliente en San Lorenzo', { created: S(-1, '12:10') }],
      ['v4', 'u2', 2, '09:00', '12:00', C, 'Visita a cliente', 'Cliente en Cañada de Gómez', { created: S(-1, '12:40') }],
      ['v5', 'u6', 0, '10:00', '16:00', P, 'Reunión externa', 'Visita a proveedor en Córdoba', { created: S(-1, '15:05') }],
      ['v8', 'u4', 1, '08:00', '10:00', C, 'Traslado de materiales', 'Entrega de insumos en sucursal', { created: S(-1, '15:45'), approvedBy: 'u1', approvedAt: S(-1, '16:00') }],
      ['v6', 'u4', 1, '09:00', '12:00', C, 'Traslado de materiales', 'Retiro de materiales en proveedor', { created: S(-1, '17:05'), approvedBy: 'u1', approvedAt: S(-1, '17:20') }],
      ['v1', 'u6', 0, '17:00', '19:00', C, 'Reunión externa', 'Cámara de comercio', { created: S(-1, '17:35') }],
      ['v9', 'u5', 0, '16:00', '18:00', P, 'Traslado de equipo', 'Producción de contenido en estudio', { created: S(-1, '18:05') }],
      ['v8', 'u4', 0, '14:00', '17:00', P, 'Traslado de materiales', 'Entrega de insumos en sucursal', { created: S(-1, '18:20') }],
      ['v6', 'u4', 0, '11:00', '13:00', P, 'Traslado de materiales', 'Retiro de materiales en proveedor', { created: S(0, '08:10') }],
    ];
    const bookings = rows.map((r, i) => Object.assign({
      code: 'RSV-' + String(138 + i).padStart(4, '0'),
      vehicleId: r[0], userId: r[1], date: addDays(today, r[2]), start: r[3], end: r[4],
      status: r[5], reason: r[6], detail: r[7],
    }, r[8]));
    const vehicles = VEHICLE_SEED.map((v) => {
      const copy = Object.assign({}, v);
      if (v.serviceOffset != null) {
        copy.serviceUntil = `${addDays(today, v.serviceOffset)}T${v.serviceTime}`;
        copy.serviceNote = v.serviceNote;
      }
      return copy;
    });
    const audit = [
      { at: S(-6, '11:30'), action: 'aprobada', code: 'RSV-0139', by: 'u1' },
      { at: S(-2, '15:40'), action: 'aprobada', code: 'RSV-0147', by: 'u1' },
      { at: S(-2, '17:30'), action: 'aprobada', code: 'RSV-0150', by: 'u1' },
      { at: S(-1, '09:05'), action: 'rechazada', code: 'RSV-0143', by: 'u1', reason: rejectReason },
      { at: S(-1, '16:00'), action: 'aprobada', code: 'RSV-0163', by: 'u1' },
      { at: S(-1, '17:20'), action: 'aprobada', code: 'RSV-0164', by: 'u1' },
    ];
    return {
      version: VERSION,
      seedDate: today,
      clockDate: today,
      clockMinutes: CLOCK_MINUTES,
      currentUserId: 'u1',
      nextCode: 169,
      vehicles: vehicles,
      bookings: bookings,
      audit: audit,
    };
  }

  function readStored() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const today = realToday();
      if (!parsed || parsed.version !== VERSION || parsed.seedDate !== today || parsed.clockDate !== today) return null;
      if (!Array.isArray(parsed.vehicles) || !Array.isArray(parsed.bookings) || !Array.isArray(parsed.audit)) return null;
      if (!parsed.vehicles.length || typeof parsed.clockMinutes !== 'number' || typeof parsed.nextCode !== 'number') return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) {}
  }

  let state = readStored();
  if (!state) {
    state = buildSeedState(realToday());
    persist();
  }

  /* ---------- Estado de interfaz (no persistente) ---------- */

  const ui = {
    view: 'resumen',
    drawer: null,            // { type: 'booking'|'vehicle', code|id }
    dialog: null,            // { name, ctx }
    agendaDate: null,
    agendaCategory: 'Todas',
    vehCategory: 'Todas',
    vehState: 'todos',
    vehSearch: '',
    reservasTab: 'proximas',
    reservasSearch: '',
    resForm: null,
    toastSeq: 0,
  };

  /* ---------- Consultas de dominio ---------- */

  const userById = (id) => USERS.find((u) => u.id === id) || USERS[0];
  const vehicleById = (id) => state.vehicles.find((v) => v.id === id) || null;
  const bookingByCode = (code) => state.bookings.find((b) => b.code === code) || null;
  const currentUser = () => userById(state.currentUserId);
  const isAdmin = () => currentUser().role === 'admin';
  const nowMin = () => state.clockMinutes;
  const todayStr = () => state.clockDate;
  const nowStamp = () => stampISO(state.clockDate, state.clockMinutes);
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('');
  const catMeta = (category) => CATEGORY_META[category] || { icon: 'i-car', tone: 'slate' };
  const catIcon = (vehicle) => `<span class="tile sm ${catMeta(vehicle.category).tone}">${icon(catMeta(vehicle.category).icon)}</span>`;
  const avatar = (user, cls) => `<span class="avatar tone-${user.tone}${cls ? ' ' + cls : ''}">${esc(initials(user.name))}</span>`;
  const byId = (id) => document.getElementById(id);
  const firstName = (user) => user.name.split(/\s+/)[0];
  const shortName = (user) => { const p = user.name.split(/\s+/); return `${p[0]} ${p[p.length - 1].charAt(0)}.`; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function derivedState(b) {
    const today = todayStr();
    const now = nowMin();
    const s = toMin(b.start);
    const e = toMin(b.end);
    const cmp = b.date < today ? -1 : b.date > today ? 1 : 0;
    if (b.status === 'pendiente') {
      if (cmp < 0 || (cmp === 0 && now >= e)) return 'vencida';
      return 'pendiente';
    }
    if (b.status === 'confirmada') {
      if (cmp < 0) return 'no_retirada';
      if (cmp === 0) {
        if (now >= e) return 'no_retirada';
        if (now >= s - PICKUP_EARLY_MIN) return 'para_retirar';
      }
      return 'confirmada';
    }
    return b.status;
  }

  const STATE_META = {
    pendiente: { label: 'Pendiente', full: 'Pendiente de aprobación', tone: 'orange', agenda: 'orange' },
    confirmada: { label: 'Confirmada', full: 'Confirmada', tone: 'indigo', agenda: 'indigo' },
    para_retirar: { label: 'Para retirar', full: 'Para retirar', tone: 'teal', agenda: 'teal' },
    en_uso: { label: 'En uso', full: 'En uso', tone: 'green', agenda: 'green' },
    finalizada: { label: 'Finalizada', full: 'Finalizada', tone: 'slate', agenda: 'slate' },
    no_retirada: { label: 'No retirada', full: 'No retirada', tone: 'red', agenda: 'red' },
    vencida: { label: 'Vencida', full: 'Solicitud vencida', tone: 'red', agenda: 'void' },
    cancelada: { label: 'Cancelada', full: 'Cancelada', tone: 'slate', agenda: 'void' },
    rechazada: { label: 'Rechazada', full: 'Rechazada', tone: 'red', agenda: 'void' },
  };
  function stateMeta(b) { return STATE_META[derivedState(b)] || STATE_META.cancelada; }
  function badge(b, opts) {
    const o = opts || {};
    const meta = STATE_META[o.state || derivedState(b)] || STATE_META.cancelada;
    return `<span class="badge tone-${meta.tone}${o.sm ? ' sm' : ''}">${esc(o.long ? meta.full : meta.label)}</span>`;
  }

  function hasServiceConflict(v, date, startMin) {
    if (!v.serviceUntil) return false;
    return v.serviceUntil > stampISO(date, startMin);
  }
  function serviceLabel(v) {
    if (!v.serviceUntil) return '';
    return `En service hasta ${fmtStamp(v.serviceUntil, todayStr())}`;
  }
  function serviceDetail(v) {
    if (!v.serviceUntil) return '';
    const d = v.serviceUntil.slice(0, 10);
    const t = v.serviceUntil.slice(11, 16);
    return `${v.serviceNote || 'En service'} · vuelve a estar disponible el ${fmtDate(d)} a las ${t}.`;
  }

  /* Disponibilidad de un vehículo para un día y franja. */
  function slotInfo(v, date, startMin, endMin) {
    if (hasServiceConflict(v, date, startMin)) {
      return { ok: false, kind: 'service', detail: serviceDetail(v) };
    }
    for (const b of state.bookings) {
      if (b.vehicleId !== v.id || b.date !== date || !BLOCKING.has(b.status)) continue;
      if (toMin(b.start) < endMin && toMin(b.end) > startMin) {
        return { ok: false, kind: 'busy', booking: b, detail: `Coincide con la reserva ${b.code} (${b.start}–${b.end}).` };
      }
    }
    return { ok: true, kind: 'free' };
  }

  function userConflict(userId, date, startMin, endMin) {
    return state.bookings.find((b) => b.userId === userId && b.date === date && BLOCKING.has(b.status)
      && toMin(b.start) < endMin && toMin(b.end) > startMin) || null;
  }

  function approvalReasons(v, startMin, endMin) {
    const reasons = [];
    const dur = endMin - startMin;
    if (v.special) reasons.push(`Vehículo especial: ${v.kind}`);
    if (dur > MAX_AUTO_MIN) reasons.push(`Duración: ${fmtDur(dur)} (máximo 4 h sin aprobación)`);
    if (startMin < OPEN_MIN || endMin > CLOSE_MIN) reasons.push('Fuera del horario de uso (08:00 a 19:00)');
    return reasons;
  }

  function activeBookingOfVehicle(vehicleId) {
    return state.bookings.find((b) => b.vehicleId === vehicleId && b.status === 'en_uso') || null;
  }
  function vehicleNow(v) {
    const active = activeBookingOfVehicle(v.id);
    if (active) return { key: 'en_uso', label: 'En uso', tone: 'green', booking: active };
    if (v.serviceUntil && v.serviceUntil > nowStamp()) return { key: 'service', label: 'En service', tone: 'orange' };
    return { key: 'disponible', label: 'Disponible', tone: 'teal' };
  }
  function bySchedule(a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    const d = toMin(a.start) - toMin(b.start);
    if (d !== 0) return d;
    return a.code < b.code ? -1 : 1;
  }
  function upcomingOfVehicle(v, includeActive) {
    const today = todayStr();
    return state.bookings
      .filter((b) => b.vehicleId === v.id && b.date >= today && (includeActive || b.status !== 'en_uso')
        && ['pendiente', 'confirmada', 'en_uso'].includes(b.status))
      .sort(bySchedule);
  }
  function nextAfterNow(v) {
    const today = todayStr();
    const now = nowMin();
    return state.bookings
      .filter((b) => b.vehicleId === v.id && ['pendiente', 'confirmada'].includes(b.status) && derivedState(b) !== 'vencida'
        && (b.date > today || (b.date === today && toMin(b.end) > now)))
      .sort(bySchedule);
  }
  function nextUpcoming(scopeUserId) {
    const today = todayStr();
    const now = nowMin();
    return state.bookings
      .filter((b) => (!scopeUserId || b.userId === scopeUserId)
        && ['confirmada', 'para_retirar'].includes(derivedState(b))
        && (b.date > today || (b.date === today && toMin(b.start) > now)))
      .sort(bySchedule);
  }
  function pendingBookings() {
    return state.bookings.filter((b) => derivedState(b) === 'pendiente').sort(bySchedule);
  }
  function visibleBookings() {
    return isAdmin() ? state.bookings.slice() : state.bookings.filter((b) => b.userId === state.currentUserId);
  }
  function tabOf(b) {
    const st = derivedState(b);
    if (st === 'en_uso') return 'enuso';
    if (HISTORY_STATES.has(st)) return 'historial';
    return 'proximas';
  }
  function sortForTab(list, tab) {
    const arr = list.slice();
    if (tab === 'proximas' || tab === 'enuso') return arr.sort(bySchedule);
    return arr.sort((a, b) => (a.date === b.date ? toMin(b.start) - toMin(a.start) : (a.date < b.date ? 1 : -1)));
  }
  function filteredReservations() {
    const q = ui.reservasSearch.trim().toLowerCase();
    let list = visibleBookings().filter((b) => ui.reservasTab === 'todas' || tabOf(b) === ui.reservasTab);
    if (q) {
      list = list.filter((b) => {
        const v = vehicleById(b.vehicleId);
        const u = userById(b.userId);
        return [b.code, b.reason, b.detail, v && v.name, v && v.plate, u.name, u.area].join(' ').toLowerCase().includes(q);
      });
    }
    return sortForTab(list, ui.reservasTab);
  }
  function visibleOnAgendaDate() {
    return state.bookings.filter((b) => b.date === ui.agendaDate).sort(bySchedule);
  }

  /* ---------- Reglas de acciones según estado y rol ---------- */

  function canManage(b) {
    return isAdmin() || b.userId === state.currentUserId;
  }
  function actionsFor(b) {
    const st = derivedState(b);
    const admin = isAdmin();
    const own = b.userId === state.currentUserId;
    const manage = admin || own;
    return {
      approve: st === 'pendiente' && admin,
      reject: st === 'pendiente' && admin,
      checkout: (st === 'confirmada' || st === 'para_retirar') && manage,
      doReturn: st === 'en_uso' && manage,
      cancel: ['pendiente', 'confirmada', 'para_retirar', 'no_retirada', 'vencida'].includes(st) && manage,
    };
  }

  /* ---------- Shell: navegación, topbar, barra inferior ---------- */

  const NAV_ITEMS = [
    { caption: 'Operación' },
    { view: 'resumen', icon: 'i-grid', label: 'Resumen' },
    { view: 'reservar', icon: 'i-calendar-plus', label: 'Reservar' },
    { view: 'agenda', icon: 'i-calendar', label: 'Agenda' },
    { view: 'vehiculos', icon: 'i-car', label: 'Vehículos' },
    { caption: 'Gestión' },
    { view: 'reservas', icon: 'i-list', label: 'Reservas', labelEmployee: 'Mis reservas' },
    { view: 'aprobaciones', icon: 'i-calendar-check', label: 'Aprobaciones', adminOnly: true },
  ];

  function renderSidebar() {
    const nav = byId('sidebar-nav');
    if (!nav) return;
    const admin = isAdmin();
    const mine = visibleBookings();
    const upcoming = mine.filter((b) => tabOf(b) === 'proximas').length;
    const pending = admin ? pendingBookings().length : 0;
    nav.innerHTML = NAV_ITEMS.map((item) => {
      if (item.caption) return `<div class="nav-caption">${esc(item.caption)}</div>`;
      if (item.adminOnly && !admin) return '';
      const label = admin ? item.label : (item.labelEmployee || item.label);
      let pill = '';
      if (item.view === 'reservas' && upcoming) pill = `<span class="nav-pill">${upcoming}</span>`;
      if (item.view === 'aprobaciones' && pending) pill = `<span class="nav-pill is-warn">${pending}</span>`;
      const active = ui.view === item.view;
      return `<button class="nav-item${active ? ' is-active' : ''}" type="button" data-action="go" data-view="${item.view}"${active ? ' aria-current="page"' : ''}>${icon(item.icon)}<span class="nav-item-label">${esc(label)}</span>${pill}</button>`;
    }).join('');
  }

  function roleText(user) {
    return user.role === 'admin' ? 'Administración de flota' : `${user.area} · Empleado`;
  }
  function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }
  function syncThemeButton() {
    const btn = byId('theme-toggle');
    if (!btn) return;
    const dark = currentTheme() === 'dark';
    btn.innerHTML = icon(dark ? 'i-sun' : 'i-moon');
    const label = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (error) {}
    syncThemeButton();
    return next;
  }

  function renderUserPopover() {
    const pop = byId('user-popover');
    if (!pop) return;
    const cur = state.currentUserId;
    pop.innerHTML = '<div class="user-popover-head"><strong>Cambiar de usuario</strong><small>Mariana Ocampo (Administración de flota) ve todas las reservas y aprueba solicitudes. El resto ve solo las propias.</small></div>'
      + USERS.map((u) => `<button class="user-option${u.id === cur ? ' is-current' : ''}" type="button" role="menuitemradio" aria-checked="${u.id === cur}" data-action="switch-user" data-user="${u.id}">${avatar(u)}<span class="user-option-copy"><strong>${esc(u.name)}</strong><small>${esc(u.area)}</small></span><span class="role-tag${u.role === 'admin' ? ' is-admin' : ''}">${u.role === 'admin' ? 'Admin' : 'Empleado'}</span>${u.id === cur ? icon('i-check') : ''}</button>`).join('');
  }
  function setUserPopover(open) {
    const pop = byId('user-popover');
    const btn = byId('user-switcher');
    if (!pop || !btn) return;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function renderTopbar() {
    const u = currentUser();
    const av = byId('user-avatar');
    if (av) {
      av.className = `avatar tone-${u.tone}`;
      av.textContent = initials(u.name);
    }
    byId('user-name').textContent = u.name;
    byId('user-role').textContent = roleText(u);
    byId('demo-clock-time').textContent = fromMin(nowMin());
    byId('demo-clock-date').textContent = fmtDate(todayStr());
    renderUserPopover();
    syncThemeButton();
  }

  function renderBottom() {
    const u = currentUser();
    const admin = isAdmin();
    byId('bottom-time').textContent = `Hora demo ${fromMin(nowMin())}`;
    let summary;
    if (admin) {
      const free = state.vehicles.filter((v) => vehicleNow(v).key === 'disponible').length;
      summary = `Flota: ${plural(free, 'vehículo libre', 'vehículos libres')} ahora · ${plural(pendingBookings().length, 'solicitud pendiente', 'solicitudes pendientes')}`;
    } else {
      const own = visibleBookings();
      const prox = own.filter((b) => tabOf(b) === 'proximas').length;
      const pend = own.filter((b) => derivedState(b) === 'pendiente').length;
      summary = `${firstName(u)}, tenés ${plural(prox, 'reserva próxima', 'reservas próximas')} · ${plural(pend, 'pendiente', 'pendientes')}`;
    }
    byId('bottom-summary').textContent = summary;
  }

  function renderView(view) {
    if (view === 'resumen') renderResumen();
    else if (view === 'reservar') renderReservar();
    else if (view === 'agenda') renderAgenda();
    else if (view === 'vehiculos') renderVehiculos();
    else if (view === 'reservas') renderReservas();
    else if (view === 'aprobaciones') renderAprobaciones();
  }
  function refresh() {
    renderSidebar();
    renderTopbar();
    renderBottom();
    renderView(ui.view);
    if (ui.drawer) renderDrawer();
  }

  function toast(message, toneName, iconName) {
    const box = byId('toasts');
    if (!box) return;
    while (box.children.length >= 3) box.removeChild(box.firstElementChild);
    const el = document.createElement('div');
    el.className = `toast is-${toneName || 'success'}`;
    el.innerHTML = `${icon(iconName || 'i-check-circle')}<span>${esc(message)}</span>`;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => { if (el.parentNode === box) box.removeChild(el); }, 230);
    }, 4400);
  }

  /* ---------- Resumen ---------- */

  const RESUMEN_GROUPS = [
    { label: 'Pendientes', tone: 'orange', match: ['pendiente'] },
    { label: 'Confirmadas', tone: 'indigo', match: ['confirmada'] },
    { label: 'Para retirar', tone: 'teal', match: ['para_retirar'] },
    { label: 'En uso', tone: 'green', match: ['en_uso'] },
    { label: 'Finalizadas', tone: 'muted', match: ['finalizada'] },
    { label: 'Sin retirar', tone: 'red', match: ['no_retirada', 'vencida'] },
    { label: 'Canceladas o rechazadas', tone: 'muted', match: ['cancelada', 'rechazada'] },
  ];
  const OCC_BLOCKS = [[420, 540], [540, 660], [660, 780], [780, 900], [900, 1020], [1020, 1140], [1140, 1260]];

  function vehicleCounts() {
    const counts = { disponible: 0, en_uso: 0, service: 0 };
    state.vehicles.forEach((v) => { counts[vehicleNow(v).key] += 1; });
    return counts;
  }

  function barRow(label, value, max, tone, title) {
    const pct = max > 0 ? Math.round((value / max) * 100) : 0;
    return `<div class="bar-row"${title ? ` title="${esc(title)}"` : ''}><span class="bar-row-label">${esc(label)}</span><span class="bar-row-track"><span class="bar-fill ${tone}" style="width:${pct}%"></span></span><span class="bar-row-value">${esc(value)}</span></div>`;
  }

  function movRow(b) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return '';
    return `<tr><td data-label="Hora"><div class="cell-time"><strong>${b.start}–${b.end}</strong></div></td>`
      + `<td data-label="Vehículo"><div class="cell-main">${catIcon(v)}<div><strong>${esc(v.name)}</strong><small>${esc(v.plate)}</small></div></div></td>`
      + `<td data-label="Persona"><div class="cell-main">${avatar(u, 'sm')}<div><strong>${esc(u.name)}</strong></div></div></td>`
      + `<td data-label="Motivo"><div class="cell-main"><div><strong>${esc(b.reason)}</strong><small>${esc(b.detail || 'Sin detalle')}</small></div></div></td>`
      + `<td data-label="Estado">${badge(b)}</td>`
      + `<td><button class="table-action" type="button" data-action="open-booking" data-code="${b.code}" aria-label="Ver reserva ${b.code}">Ver</button></td></tr>`;
  }

  function nextItem(b, showPerson) {
    const d = parseISO(b.date);
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    const who = showPerson ? shortName(u) : (b.detail || b.reason);
    return `<li><button class="next-item" type="button" data-action="open-booking" data-code="${b.code}">`
      + `<span class="date-chip${b.date === todayStr() ? ' is-today' : ''}"><strong>${d.getDate()}</strong><small>${MONTH_SHORT[d.getMonth()]}</small></span>`
      + `<span class="next-copy"><strong>${esc(v ? v.name : 'Vehículo')} · ${b.start}–${b.end}</strong><small>${relDay(b.date, todayStr())} · ${esc(who)}</small></span>`
      + `${badge(b, { sm: true })}</button></li>`;
  }

  function policyCard(title, sub) {
    return `<section class="card" aria-label="${esc(title)}">`
      + `<header class="card-head compact"><span class="card-icon teal">${icon('i-shield')}</span><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div></header>`
      + `<div class="side-card-body"><ul class="policy-list">`
      + `<li>${icon('i-check-circle', 'ok')}<span><strong>Se confirma al instante</strong> si el vehículo es estándar (hatchback, sedán o SUV), la reserva dura 4 horas o menos y cae entre las 08:00 y las 19:00.</span></li>`
      + `<li>${icon('i-alert', 'warn')}<span><strong>Requiere aprobación</strong> si es pick-up, utilitario o van, si dura más de 4 horas o si sale del horario de uso. La revisa Administración de flota.</span></li>`
      + `<li>${icon('i-clock', 'info')}<span><strong>Una solicitud pendiente ya bloquea</strong> el vehículo y tu agenda. Se puede cancelar mientras la reserva no esté en uso.</span></li>`
      + `<li>${icon('i-gauge', 'info')}<span><strong>Al retirar y al devolver</strong> se registra el kilometraje; la diferencia queda como recorrido de la reserva.</span></li>`
      + `</ul></div></section>`;
  }

  function pendingCard(list, title, sub) {
    if (!list.length) return '';
    const today = todayStr();
    const shown = list.slice(0, 5);
    const items = shown.map((b) => {
      const v = vehicleById(b.vehicleId);
      const u = userById(b.userId);
      return `<li><button class="pending-item" type="button" data-action="open-booking" data-code="${b.code}">${avatar(u, 'sm')}`
        + `<span class="pending-copy"><strong>${esc(v ? v.name : 'Vehículo')} · ${esc(shortName(u))}</strong><small>${relDay(b.date, today)} ${b.start}–${b.end} · ${esc(b.reason)}</small></span>`
        + `<span class="pending-cta">Revisar${icon('i-arrow')}</span></button></li>`;
    }).join('');
    const more = list.length > shown.length
      ? `<button class="ghost-button" type="button" data-action="go" data-view="aprobaciones">Ver las ${list.length} solicitudes</button>`
      : `<button class="ghost-button" type="button" data-action="go" data-view="aprobaciones">Ir a Aprobaciones${icon('i-arrow')}</button>`;
    return `<section class="card" aria-labelledby="side-pending-title">`
      + `<header class="card-head compact"><span class="card-icon orange">${icon('i-clock')}</span><div><h2 id="side-pending-title">${esc(title)}</h2><p>${esc(sub)}</p></div><span class="card-head-badge is-warn">${list.length}</span></header>`
      + `<div class="side-card-body"><ul class="pending-list">${items}</ul></div>`
      + `<div class="card-foot-link">${more}</div></section>`;
  }

  function renderResumen() {
    const u = currentUser();
    const admin = isAdmin();
    const today = todayStr();
    const mine = visibleBookings();
    const pendingAll = pendingBookings();
    const ownPending = mine.filter((b) => derivedState(b) === 'pendiente').sort(bySchedule);

    byId('resumen-subtitle').textContent = admin
      ? `Resumen operativo de la flota de Grupo Litoral · ${fmtDateLong(today)}.`
      : `Hola, ${firstName(u)}. Así está la flota hoy y estas son tus reservas.`;

    const alert = byId('resumen-alert');
    if (admin && pendingAll.length) {
      alert.className = 'inline-alert is-warn';
      alert.innerHTML = `<strong>Hay ${plural(pendingAll.length, 'solicitud esperando', 'solicitudes esperando')} aprobación.</strong> Las pick-ups, utilitarios, vans, los usos de más de 4 h y los horarios fuera de 08:00–19:00 pasan por Administración de flota. <button class="link-button" type="button" data-action="go" data-view="aprobaciones">Revisar aprobaciones</button>`;
      alert.hidden = false;
    } else if (!admin && ownPending.length) {
      alert.className = 'inline-alert is-info';
      alert.innerHTML = `<strong>Tenés ${plural(ownPending.length, 'solicitud pendiente', 'solicitudes pendientes')} de aprobación.</strong> Administración de flota las revisa y te avisa; mientras tanto el vehículo y tu agenda ya están bloqueados.`;
      alert.hidden = false;
    } else {
      alert.hidden = true;
      alert.innerHTML = '';
    }

    /* KPIs */
    const vc = vehicleCounts();
    const total = state.vehicles.length || 1;
    const entRows = [
      { label: 'Disponibles', value: vc.disponible, tone: 'teal', ic: 'i-check-circle' },
      { label: 'En uso', value: vc.en_uso, tone: 'indigo', ic: 'i-key' },
      { label: 'En service', value: vc.service, tone: 'orange', ic: 'i-wrench' },
    ].map((r) => `<div class="entity-row"><span class="entity-label">${icon(r.ic)}${esc(r.label)}</span><span class="entity-bar"><span class="bar-fill ${r.tone}" style="width:${Math.round((r.value / total) * 100)}%"></span></span><strong>${r.value}</strong></div>`).join('');
    const inService = state.vehicles.filter((v) => vehicleNow(v).key === 'service');
    const entNote = inService.length
      ? `<p class="entities-note is-warn"><span><strong>${esc(inService.map((v) => v.name).join(', '))}</strong> ${inService.length === 1 ? 'está en service hasta' : 'están en service; vuelven' } ${esc(inService.map((v) => fmtStamp(v.serviceUntil, today)).join(', '))}. El resto se puede reservar.</span></p>`
      : '<p class="entities-note"><span>Toda la flota está operativa: no hay vehículos en service.</span></p>';

    const stateCounts = {};
    mine.forEach((b) => { const st = derivedState(b); stateCounts[st] = (stateCounts[st] || 0) + 1; });
    const groupCounts = RESUMEN_GROUPS.map((g) => g.match.reduce((acc, k) => acc + (stateCounts[k] || 0), 0));
    const maxGroup = Math.max(1, ...groupCounts);
    const resRows = RESUMEN_GROUPS.map((g, i) => barRow(g.label, groupCounts[i], maxGroup, g.tone, `${g.label}: ${groupCounts[i]}`)).join('');

    const covering = state.bookings.filter((b) => b.date === today && ['pendiente', 'confirmada', 'para_retirar', 'en_uso', 'finalizada'].includes(derivedState(b)));
    const occ = OCC_BLOCKS.map(([a, z]) => {
      let used = 0;
      covering.forEach((b) => {
        const s = Math.max(a, toMin(b.start));
        const e = Math.min(z, toMin(b.end));
        if (e > s) used += e - s;
      });
      const pct = Math.round((used / ((z - a) * total)) * 100);
      return { label: `${pad2(a / 60)}–${pad2(z / 60)}`, pct };
    });
    const maxPct = Math.max(10, ...occ.map((o) => o.pct));
    const occRows = occ.map((o) => barRow(o.label, `${o.pct}%`, maxPct, o.pct >= 50 ? 'orange' : o.pct >= 25 ? 'indigo' : 'teal', `Ocupación ${o.label}: ${o.pct}%`)).join('');

    byId('resumen-kpis').innerHTML = `<section class="card kpi-card" aria-label="Estado de la flota">`
      + `<header class="card-head"><span class="card-icon indigo">${icon('i-car')}</span><div><h2>Estado de la flota</h2><p>Ahora · ${fromMin(nowMin())} · ${total} vehículos</p></div></header>`
      + `<div class="entity-rows">${entRows}</div>${entNote}</section>`
      + `<section class="card kpi-card kpi-reservas" aria-label="Reservas por estado">`
      + `<header class="card-head"><span class="card-icon green">${icon('i-list')}</span><div><h2>Reservas por estado</h2><p>${admin ? `${mine.length} reservas en la flota` : 'Tus reservas'}</p></div></header>`
      + `<div class="bar-list">${resRows}</div></section>`
      + `<section class="card kpi-card kpi-ocupacion" aria-label="Ocupación de hoy">`
      + `<header class="card-head"><span class="card-icon orange">${icon('i-gauge')}</span><div><h2>Ocupación de hoy</h2><p>Franjas de 2 h · % de la flota reservado</p></div></header>`
      + `<div class="bar-list">${occRows}</div></section>`;

    /* Movimientos de hoy */
    const todayRows = mine.filter((b) => b.date === today && !['cancelada', 'rechazada'].includes(derivedState(b))).sort(bySchedule);
    byId('movimientos-sub').textContent = admin
      ? `${plural(todayRows.length, 'reserva del día', 'reservas del día')} · ordenadas por horario`
      : 'Tus reservas de hoy';
    byId('resumen-movimientos').innerHTML = todayRows.length
      ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Hora</th><th>Vehículo</th><th>Persona</th><th>Motivo</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>${todayRows.map(movRow).join('')}</tbody></table></div>`
      : `<p class="table-empty">${admin ? 'No hay reservas para hoy.' : 'No tenés reservas para hoy.'} <button class="link-button" type="button" data-action="go" data-view="reservar">Reservá un vehículo</button></p>`;

    /* Columna lateral */
    const upcoming = nextUpcoming(admin ? null : state.currentUserId).slice(0, 5);
    const side = [];
    if (admin) side.push(pendingCard(pendingAll, 'Pendientes de aprobación', 'Ordenadas por fecha y horario'));
    else side.push(pendingCard(ownPending, 'Tus solicitudes pendientes', 'Esperando aprobación de Administración de flota'));
    side.push(`<section class="card" aria-labelledby="side-next-title">`
      + `<header class="card-head compact"><span class="card-icon indigo">${icon('i-calendar')}</span><div><h2 id="side-next-title">${admin ? 'Próximas reservas' : 'Tus próximas reservas'}</h2><p>${admin ? 'Las siguientes de la flota, ya confirmadas' : 'Confirmadas que todavía no empezaron'}</p></div></header>`
      + `<div class="side-card-body">${upcoming.length ? `<ul class="next-list">${upcoming.map((b) => nextItem(b, admin)).join('')}</ul>` : `<p class="field-hint">No hay reservas confirmadas próximas. <button class="link-button" type="button" data-action="go" data-view="reservar">Crear una reserva</button></p>`}</div>`
      + `<div class="card-foot-link"><button class="ghost-button" type="button" data-action="go" data-view="reservas" data-tab="proximas">${admin ? 'Ver todas las reservas' : 'Ver mis reservas'}${icon('i-arrow')}</button></div></section>`);
    side.push(policyCard('Reglas de reserva', 'Cómo funciona Cochera en esta demo'));
    byId('resumen-side').innerHTML = side.join('');
  }

  /* ---------- Reservar ---------- */

  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const resFormDefaults = () => ({ date: todayStr(), start: fromMin(DEFAULT_START), end: fromMin(DEFAULT_END), vehicleId: '', reason: '', detail: '' });
  const snapSlot = (mins) => Math.round(mins / SLOT_STEP) * SLOT_STEP;

  function nextStartSlot() {
    let s = AGENDA_FROM;
    while (s <= 1230 && s < nowMin()) s += SLOT_STEP;
    return Math.min(s, 1230);
  }
  function clampResDate(date) {
    const today = todayStr();
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return today;
    if (date < today) return today;
    const max = addDays(today, MAX_ADVANCE_DAYS);
    if (date > max) return max;
    return date;
  }
  function sanitizeResForm(f) {
    f.date = clampResDate(f.date);
    let s = Number.isFinite(toMin(f.start)) ? snapSlot(toMin(f.start)) : DEFAULT_START;
    let e = Number.isFinite(toMin(f.end)) ? snapSlot(toMin(f.end)) : DEFAULT_END;
    s = Math.min(1230, Math.max(AGENDA_FROM, s));
    if (f.date === todayStr()) s = Math.max(s, nextStartSlot());
    if (e > AGENDA_TO) e = AGENDA_TO;
    if (e <= s) e = Math.min(s + 60, AGENDA_TO);
    if (e <= s) { s = 1200; e = 1230; }
    f.start = fromMin(s);
    f.end = fromMin(e);
    if (!f.vehicleId || !vehicleById(f.vehicleId)) f.vehicleId = '';
    return f;
  }

  function syncResControls() {
    const f = ui.resForm;
    const today = todayStr();
    const dateEl = byId('res-date');
    dateEl.min = today;
    dateEl.max = addDays(today, MAX_ADVANCE_DAYS);
    dateEl.value = f.date;
    const s = toMin(f.start);
    const e = toMin(f.end);
    const minStart = f.date === today ? nextStartSlot() : AGENDA_FROM;
    let sOpts = '';
    for (let m = AGENDA_FROM; m <= 1230; m += SLOT_STEP) {
      const val = fromMin(m);
      sOpts += `<option value="${val}"${m === s ? ' selected' : ''}${m < minStart && m !== s ? ' disabled' : ''}>${val}</option>`;
    }
    byId('res-start').innerHTML = sOpts;
    let eOpts = '';
    for (let m = AGENDA_FROM + SLOT_STEP; m <= AGENDA_TO; m += SLOT_STEP) {
      const val = fromMin(m);
      eOpts += `<option value="${val}"${m === e ? ' selected' : ''}${m <= s && m !== e ? ' disabled' : ''}>${val}</option>`;
    }
    byId('res-end').innerHTML = eOpts;
    byId('res-reason').value = f.reason;
    byId('res-detail').value = f.detail;
    const u = currentUser();
    byId('reserve-form-sub').textContent = `Reservás como ${u.name} · ${u.area}`;
  }

  function showReserveAlert(lines, toneName) {
    const el = byId('reserve-alert');
    el.className = `inline-alert${toneName ? ' is-' + toneName : ''}`;
    const head = toneName === 'warn' || toneName === 'info' ? 'Atención:' : (lines.length > 1 ? 'Revisá estos puntos:' : 'No se pudo confirmar:');
    el.innerHTML = `<strong>${head}</strong>` + (lines.length > 1 ? `<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ` ${lines[0]}`);
    el.hidden = false;
  }
  function hideReserveAlert() {
    const el = byId('reserve-alert');
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
  }

  function renderReserveSide() {
    const f = ui.resForm;
    const today = todayStr();
    const s = toMin(f.start);
    const e = toMin(f.end);
    const v = f.vehicleId ? vehicleById(f.vehicleId) : null;
    const info = v ? slotInfo(v, f.date, s, e) : null;
    let forecast = '';
    let submitLabel = 'Confirmar reserva';
    if (!v || !info || !info.ok) {
      forecast = `<div class="forecast is-neutral">${icon('i-info')}<div><strong>Elegí un vehículo</strong><p>Te decimos si la reserva se confirma al instante o si necesita aprobación de Administración de flota.</p></div></div>`;
    } else {
      const reasons = approvalReasons(v, s, e);
      if (!reasons.length) {
        forecast = `<div class="forecast is-auto">${icon('i-check-circle')}<div><strong>Se confirma al instante</strong><p>Cumple las tres condiciones: vehículo estándar, 4 horas o menos y dentro del horario de uso (08:00 a 19:00).</p></div></div>`;
      } else {
        submitLabel = 'Enviar solicitud';
        forecast = `<div class="forecast is-approval">${icon('i-shield')}<div><strong>Requiere aprobación</strong><p>Administración de flota la revisa antes de confirmar. Mientras tanto, el vehículo y tu agenda quedan bloqueados.</p><ul>${reasons.map((r) => `<li>${icon('i-alert')}<span>${esc(r)}</span></li>`).join('')}</ul></div></div>`;
      }
    }
    const u = currentUser();
    const rows = [
      ['Fecha', `${cap(relDay(f.date, today))} · ${fmtDateLong(f.date)}`],
      ['Horario', `${f.start} a ${f.end}`],
      ['Duración', fmtDur(e - s)],
      ['Solicitante', u.name],
    ];
    if (f.reason) rows.push(['Motivo', f.reason]);
    if (f.detail) rows.push(['Detalle', f.detail]);
    byId('reserve-side').innerHTML = `<section class="card" aria-label="Resumen de la reserva">`
      + `<header class="card-head compact"><span class="card-icon indigo">${icon('i-file')}</span><div><h2>Resumen de la reserva</h2><p>Se actualiza con lo que elegís</p></div></header>`
      + `<div class="summary-body"><div class="summary-vehicle">${v ? catIcon(v) : `<span class="tile sm slate">${icon('i-car')}</span>`}<div><strong>${v ? esc(v.name) : 'Sin vehículo'}</strong><small>${v ? `${esc(v.kind)} · ${esc(v.plate)}` : 'Elegí uno de la lista'}</small></div></div>`
      + `<dl class="summary-list">${rows.map(([k, val]) => `<div class="summary-row"><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>${forecast}</div></section>`
      + policyCard('Reglas de la reserva', 'Para tener en cuenta antes de confirmar');
    byId('res-submit-label').textContent = submitLabel;
  }

  function renderReservarDynamic() {
    const f = ui.resForm;
    const today = todayStr();
    const s = toMin(f.start);
    const e = toMin(f.end);
    if (f.vehicleId) {
      const picked = vehicleById(f.vehicleId);
      if (!picked || !slotInfo(picked, f.date, s, e).ok) f.vehicleId = '';
    }
    let available = 0;
    let html = '';
    state.vehicles.forEach((v) => {
      const info = slotInfo(v, f.date, s, e);
      const meta = catMeta(v.category);
      let badgeHtml = '';
      let note = '';
      if (info.ok) {
        available += 1;
        if (approvalReasons(v, s, e).length) {
          badgeHtml = '<span class="badge sm tone-orange no-dot">Con aprobación</span>';
          note = '<span class="vo-note is-warn">Requiere aprobación</span>';
        } else {
          badgeHtml = '<span class="badge sm tone-teal no-dot">Libre</span>';
          note = '<span class="vo-note">Se confirma al instante</span>';
        }
      } else if (info.kind === 'busy') {
        const bb = info.booking;
        badgeHtml = '<span class="badge sm tone-slate no-dot">Ocupado</span>';
        note = `<span class="vo-note">${bb.start}–${bb.end} · ${esc(firstName(userById(bb.userId)))}</span>`;
      } else {
        badgeHtml = '<span class="badge sm tone-orange no-dot">En service</span>';
        note = `<span class="vo-note is-warn">Hasta ${esc(fmtStamp(v.serviceUntil, today))}</span>`;
      }
      const selected = info.ok && f.vehicleId === v.id;
      html += `<button type="button" class="vehicle-option${selected ? ' is-selected' : ''}" role="radio" aria-checked="${selected}" data-action="pick-vehicle" data-id="${v.id}"${info.ok ? '' : ' disabled aria-disabled="true"'}>`
        + `<span class="tile sm ${meta.tone}">${icon(meta.icon)}</span>`
        + `<span class="vo-copy"><span class="vo-name">${esc(v.name)}</span><span class="vo-meta">${esc(v.kind)} · ${esc(v.plate)} · ${v.seats} plazas</span></span>`
        + `<span class="vo-status">${badgeHtml}${note}</span></button>`;
    });
    byId('res-vehicles').innerHTML = html;
    byId('res-avail-caption').textContent = `${cap(relDay(f.date, today))} de ${f.start} a ${f.end} · ${fmtDur(e - s)} · ${available} de ${state.vehicles.length} vehículos libres`;
    renderReserveSide();
  }

  function renderReservar() {
    if (!ui.resForm) ui.resForm = resFormDefaults();
    sanitizeResForm(ui.resForm);
    syncResControls();
    renderReservarDynamic();
  }

  /* ---------- Agenda ---------- */

  function agendaRow(b) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return '';
    return `<tr><td data-label="Hora"><div class="cell-time"><strong>${b.start}–${b.end}</strong><span class="cell-sub">${fmtDur(toMin(b.end) - toMin(b.start))}</span></div></td>`
      + `<td data-label="Vehículo"><div class="cell-main">${catIcon(v)}<div><strong>${esc(v.name)}</strong><small>${esc(v.plate)}</small></div></div></td>`
      + `<td data-label="Persona"><div class="cell-main">${avatar(u, 'sm')}<div><strong>${esc(u.name)}</strong><small>${esc(u.area)}</small></div></div></td>`
      + `<td data-label="Motivo"><div class="cell-main"><div><strong>${esc(b.reason)}</strong><small>${esc(b.detail || 'Sin detalle')}</small></div></div></td>`
      + `<td data-label="Estado">${badge(b)}</td>`
      + `<td><button class="table-action" type="button" data-action="open-booking" data-code="${b.code}" aria-label="Ver reserva ${b.code}">Ver</button></td></tr>`;
  }

  function dayLabel(date, today) {
    if (date === today) return 'Hoy';
    if (date === addDays(today, 1)) return 'Mañana';
    if (date === addDays(today, -1)) return 'Ayer';
    return relDay(date, today);
  }

  function renderAgenda() {
    const today = todayStr();
    const date = ui.agendaDate || today;
    byId('agenda-date').value = date;
    const dayTag = dayLabel(date, today);
    byId('agenda-day-label').textContent = `${cap(fmtDateLong(date))} · ${dayTag}`;

    const countByCat = {};
    state.vehicles.forEach((v) => { countByCat[v.category] = (countByCat[v.category] || 0) + 1; });
    const chip = (cat, n) => `<button class="chip${ui.agendaCategory === cat ? ' is-active' : ''}" type="button" data-action="agenda-cat" data-cat="${esc(cat)}" aria-pressed="${ui.agendaCategory === cat}">${esc(cat)} <small>${n}</small></button>`;
    byId('agenda-cats').innerHTML = chip('Todas', state.vehicles.length) + CATEGORIES.map((c) => chip(c, countByCat[c] || 0)).join('');

    const legend = [['Confirmada', 'indigo'], ['Para retirar', 'teal'], ['En uso', 'green'], ['Pendiente', 'orange'], ['Finalizada', 'slate'], ['No retirada', 'red'], ['Cancelada o rechazada', 'void'], ['En service', 'service']];
    byId('agenda-legend').innerHTML = legend.map(([l, t]) => `<span class="legend-item"><span class="legend-swatch tone-${t}"></span>${esc(l)}</span>`).join('')
      + `<span class="legend-item"><span class="legend-now"></span>Hora demo (solo hoy)</span>`;

    const now = nowMin();
    const pct = ((now - AGENDA_FROM) / AGENDA_SPAN) * 100;
    const showNow = date === today && pct >= 0 && pct <= 100;
    const vehicles = state.vehicles.filter((v) => ui.agendaCategory === 'Todas' || v.category === ui.agendaCategory);

    let grid = `<div class="agenda-canvas"><div class="agenda-grid"${showNow ? ` style="--now-pct:${pct.toFixed(3)}"` : ''}>`;
    grid += '<div class="agenda-corner">Vehículo</div><div class="agenda-hours">';
    for (let m = AGENDA_FROM; m < AGENDA_TO; m += 60) grid += `<div class="agenda-hour">${fromMin(m)}</div>`;
    if (showNow) grid += `<span class="agenda-nowtag" style="--now-pct:${pct.toFixed(3)}">${fromMin(now)}</span>`;
    grid += '</div>';

    vehicles.forEach((v) => {
      const meta = catMeta(v.category);
      const inServiceDay = v.serviceUntil && v.serviceUntil > `${date}T${fromMin(AGENDA_FROM)}`;
      const small = inServiceDay
        ? `<small class="is-warn">En service hasta ${esc(fmtStamp(v.serviceUntil, today))}</small>`
        : `<small>${esc(v.kind)} · ${esc(v.plate)}</small>`;
      grid += `<div class="agenda-label"><span class="tile sm ${meta.tone}">${icon(meta.icon)}</span><div><strong>${esc(v.name)}</strong>${small}</div></div>`;
      grid += `<div class="agenda-track" data-agenda-track data-vehicle="${v.id}" title="Clic en un espacio libre para reservar este vehículo">`;
      if (inServiceDay) {
        let svcEnd = AGENDA_TO;
        if (v.serviceUntil.slice(0, 10) === date) svcEnd = Math.min(AGENDA_TO, toMin(v.serviceUntil.slice(11, 16)));
        const width = ((svcEnd - AGENDA_FROM) / AGENDA_SPAN) * 100;
        grid += `<div class="agenda-service" style="--left:0;--width:${width.toFixed(3)}">${icon('i-wrench')}<span>${esc(serviceLabel(v))}</span></div>`;
      }
      state.bookings.filter((b) => b.vehicleId === v.id && b.date === date).sort(bySchedule).forEach((b) => {
        const cs = Math.max(toMin(b.start), AGENDA_FROM);
        const ce = Math.min(toMin(b.end), AGENDA_TO);
        if (ce <= cs) return;
        const metaB = stateMeta(b);
        const u = userById(b.userId);
        const left = ((cs - AGENDA_FROM) / AGENDA_SPAN) * 100;
        const width = ((ce - cs) / AGENDA_SPAN) * 100;
        const label = `${b.code} · ${v.name} · ${b.start} a ${b.end} · ${u.name} · ${metaB.full}`;
        grid += `<button type="button" class="agenda-block tone-${metaB.agenda}" style="--left:${left.toFixed(3)};--width:${width.toFixed(3)}" data-action="open-booking" data-code="${b.code}" title="${esc(label)}" aria-label="${esc(label)}"><span class="agenda-block-time">${b.start}–${b.end}</span><span class="agenda-block-who">${esc(shortName(u))} · ${esc(metaB.label)}</span></button>`;
      });
      if (showNow) grid += '<div class="agenda-nowline" aria-hidden="true"></div>';
      grid += '</div>';
    });
    grid += '</div></div>';
    byId('agenda-scroll').innerHTML = grid;

    const dayBookings = visibleOnAgendaDate().filter((b) => {
      const v = vehicleById(b.vehicleId);
      return v && (ui.agendaCategory === 'Todas' || v.category === ui.agendaCategory);
    });
    byId('agenda-list-sub').textContent = `${plural(dayBookings.length, 'reserva', 'reservas')} · ${cap(fmtDateLong(date))}`;
    const listEl = byId('agenda-list');
    if (!dayBookings.length) {
      listEl.innerHTML = `<div class="empty-block"><span class="card-icon indigo">${icon('i-calendar')}</span><h3>No hay reservas para este día</h3><p>La agenda está libre${ui.agendaCategory !== 'Todas' ? ` para la categoría ${esc(ui.agendaCategory)}` : ''}. Podés reservar un vehículo para esta fecha o elegir otro día.</p><button class="primary-button compact" type="button" data-action="agenda-book-day">${icon('i-calendar-plus')}<span>Reservar para este día</span></button></div>`;
    } else {
      listEl.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Hora</th><th>Vehículo</th><th>Persona</th><th>Motivo</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>${dayBookings.map(agendaRow).join('')}</tbody></table></div>`;
    }
  }

  /* ---------- Vehículos ---------- */

  const normText = (value) => String(value == null ? '' : value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function vehicleCard(v) {
    const today = todayStr();
    const now = vehicleNow(v);
    let line = '';
    if (now.key === 'en_uso') {
      const b = now.booking;
      line = `<div class="vehicle-line is-busy">${icon('i-key')}<span><strong>En uso</strong> por ${esc(userById(b.userId).name)} hasta las ${b.end} (${b.code}).</span></div>`;
    } else if (now.key === 'service') {
      line = `<div class="vehicle-line is-service">${icon('i-wrench')}<span><strong>En service.</strong> ${esc(serviceDetail(v))}</span></div>`;
    } else {
      const next = nextAfterNow(v)[0];
      if (next) {
        const label = next.date === today && toMin(next.start) <= nowMin() ? 'Ahora' : 'Próximo';
        line = `<div class="vehicle-line is-next">${icon('i-calendar')}<span><strong>${label}:</strong> ${relDay(next.date, today)} ${next.start}–${next.end} · ${esc(userById(next.userId).name)} (${next.code}).</span></div>`;
      } else {
        line = `<div class="vehicle-line">${icon('i-check-circle')}<span><strong>Sin reservas próximas.</strong> Libre para reservar cuando quieras.</span></div>`;
      }
    }
    return `<article class="card vehicle-card" data-vehicle="${v.id}">`
      + `<div class="vehicle-card-head">${catIcon(v)}<div><strong>${esc(v.name)}</strong><small>${esc(v.kind)} · ${esc(v.plate)} · ${v.year}</small></div><span class="badge tone-${now.tone}">${esc(now.label)}</span></div>`
      + `<div class="vehicle-specs"><span class="spec">${icon('i-fuel')}${esc(v.fuel)}</span><span class="spec">${icon('i-users')}${v.seats} plazas</span><span class="spec">${icon('i-gauge')}${fmtKm(v.odometer)} km</span>${v.special ? `<span class="spec">${icon('i-shield')}Requiere aprobación</span>` : ''}</div>`
      + line
      + `<div class="vehicle-card-foot"><button class="primary-button compact" type="button" data-action="book-vehicle" data-id="${v.id}">${icon('i-calendar-plus')}<span>Reservar</span></button><button class="secondary-button compact" type="button" data-action="open-vehicle" data-id="${v.id}">Ver ficha</button></div></article>`;
  }

  function vehicleFiltered() {
    const q = normText(ui.vehSearch.trim());
    return state.vehicles.filter((v) => {
      if (ui.vehCategory !== 'Todas' && v.category !== ui.vehCategory) return false;
      const key = vehicleNow(v).key;
      if (ui.vehState === 'disponible' && key !== 'disponible') return false;
      if (ui.vehState === 'en_uso' && key !== 'en_uso') return false;
      if (ui.vehState === 'service' && key !== 'service') return false;
      if (ui.vehState === 'aprobacion' && !v.special) return false;
      if (q) return normText([v.name, v.plate, v.kind, v.category, v.fuel, String(v.year)].join(' ')).includes(q);
      return true;
    });
  }

  function renderVehicleGrid() {
    const list = vehicleFiltered();
    const filtered = ui.vehCategory !== 'Todas' || ui.vehState !== 'todos' || ui.vehSearch.trim() !== '';
    byId('veh-count').textContent = !filtered
      ? `Mostrando los ${state.vehicles.length} vehículos de la flota.`
      : `Mostrando ${list.length} de ${state.vehicles.length} vehículos con los filtros aplicados.`;
    byId('veh-grid').innerHTML = list.length
      ? list.map(vehicleCard).join('')
      : `<div class="empty-block card"><span class="card-icon indigo">${icon('i-search')}</span><h3>Sin resultados</h3><p>Ningún vehículo coincide con la búsqueda o los filtros elegidos. Probá con otro nombre, patente o categoría.</p><button class="secondary-button compact" type="button" data-action="veh-clear">Limpiar filtros</button></div>`;
  }

  function renderVehiculos() {
    const countByCat = {};
    state.vehicles.forEach((v) => { countByCat[v.category] = (countByCat[v.category] || 0) + 1; });
    const chip = (cat, n) => `<button class="chip${ui.vehCategory === cat ? ' is-active' : ''}" type="button" data-action="veh-cat" data-cat="${esc(cat)}" aria-pressed="${ui.vehCategory === cat}">${esc(cat)} <small>${n}</small></button>`;
    byId('veh-cats').innerHTML = chip('Todas', state.vehicles.length) + CATEGORIES.map((c) => chip(c, countByCat[c] || 0)).join('');
    byId('veh-state').value = ui.vehState;
    byId('veh-search').value = ui.vehSearch;
    renderVehicleGrid();
  }

  /* ---------- Reservas ---------- */

  const RESERVAS_TABS = [
    { key: 'proximas', label: 'Próximas' },
    { key: 'enuso', label: 'En uso' },
    { key: 'historial', label: 'Historial' },
    { key: 'todas', label: 'Todas' },
  ];

  function reservaRow(b, showPerson) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return '';
    return `<tr data-code="${b.code}">`
      + `<td data-label="Código"><span class="cell-code">${b.code}</span></td>`
      + `<td data-label="Vehículo"><div class="cell-main">${catIcon(v)}<div><strong>${esc(v.name)}</strong><small>${esc(v.plate)}</small></div></div></td>`
      + (showPerson ? `<td data-label="Persona"><div class="cell-main">${avatar(u, 'sm')}<div><strong>${esc(u.name)}</strong><small>${esc(u.area)}</small></div></div></td>` : '')
      + `<td data-label="Fecha"><div class="cell-time"><strong>${fmtDate(b.date)}</strong><span class="cell-sub">${relDay(b.date, todayStr())}</span></div></td>`
      + `<td data-label="Horario"><div class="cell-time"><strong>${b.start}–${b.end}</strong><span class="cell-sub">${fmtDur(toMin(b.end) - toMin(b.start))}</span></div></td>`
      + `<td data-label="Motivo"><div class="cell-main"><div><strong>${esc(b.reason)}</strong><small>${esc(b.detail || 'Sin detalle')}</small></div></div></td>`
      + `<td data-label="Estado">${badge(b)}</td>`
      + `<td><button class="table-action" type="button" data-action="open-booking" data-code="${b.code}" aria-label="Ver reserva ${b.code}">Ver</button></td></tr>`;
  }

  function renderReservasList() {
    const admin = isAdmin();
    const list = filteredReservations();
    const box = byId('reservas-list');
    const q = ui.reservasSearch.trim();
    const tab = RESERVAS_TABS.find((t) => t.key === ui.reservasTab) || RESERVAS_TABS[0];
    if (!list.length) {
      if (q) {
        box.innerHTML = `<div class="empty-block"><span class="card-icon indigo">${icon('i-search')}</span><h3>Sin resultados</h3><p>Ninguna reserva coincide con “${esc(q)}” en ${esc(tab.label)}. Probá con otro código, patente, persona o motivo.</p><button class="secondary-button compact" type="button" data-action="reservas-clear">Limpiar búsqueda</button></div>`;
      } else {
        const copy = {
          proximas: 'Cuando reserves un vehículo o te aprueben una solicitud, va a aparecer acá.',
          enuso: 'No hay ningún vehículo retirado en este momento. Las reservas pasan a “En uso” cuando se registra el retiro.',
          historial: 'Las reservas finalizadas, canceladas, rechazadas o no retiradas se guardan acá.',
          todas: 'Todavía no hay reservas para mostrar.',
        };
        box.innerHTML = `<div class="empty-block"><span class="card-icon indigo">${icon('i-calendar')}</span><h3>No hay reservas en ${esc(tab.label)}</h3><p>${esc(copy[tab.key] || '')}</p><button class="primary-button compact" type="button" data-action="go" data-view="reservar">${icon('i-calendar-plus')}<span>Nueva reserva</span></button></div>`;
      }
      return;
    }
    const heads = ['Código', 'Vehículo'].concat(admin ? ['Persona'] : [], ['Fecha', 'Horario', 'Motivo', 'Estado'], ['<span class="sr-only">Acciones</span>']);
    box.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map((b) => reservaRow(b, admin)).join('')}</tbody></table></div>`;
  }

  function renderReservas() {
    const admin = isAdmin();
    const mine = visibleBookings();
    byId('reservas-title').textContent = admin ? 'Reservas' : 'Mis reservas';
    byId('reservas-subtitle').textContent = admin
      ? 'Todas las reservas de la flota: próximas, en uso e historial. Exportá lo que ves a CSV.'
      : 'Tus reservas y solicitudes: próximas, en uso e historial. Podés exportarlas a CSV.';
    byId('reservas-search').value = ui.reservasSearch;
    const counts = { proximas: 0, enuso: 0, historial: 0, todas: mine.length };
    mine.forEach((b) => { counts[tabOf(b)] += 1; });
    if (!RESERVAS_TABS.some((t) => t.key === ui.reservasTab)) ui.reservasTab = 'proximas';
    byId('reservas-tabs').innerHTML = RESERVAS_TABS.map((t) => `<button class="tab${ui.reservasTab === t.key ? ' is-active' : ''}" type="button" role="tab" aria-selected="${ui.reservasTab === t.key}" data-action="reservas-tab" data-tab="${t.key}">${esc(t.label)} <span class="tab-count">${counts[t.key]}</span></button>`).join('');
    renderReservasList();
  }

  /* ---------- Aprobaciones ---------- */

  function approvalItem(b) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return '';
    const today = todayStr();
    const reasons = approvalReasons(v, toMin(b.start), toMin(b.end));
    return `<article class="approval-item" data-code="${b.code}">`
      + `<div class="approval-head">${catIcon(v)}<div><strong>${esc(v.name)} · ${b.code}</strong><small>${esc(v.kind)} · ${esc(v.plate)} · ${esc(v.category)}</small></div></div>`
      + `<div class="approval-meta"><span>${avatar(u, 'sm')} ${esc(u.name)} · ${esc(u.area)}</span><span>${icon('i-calendar')} ${cap(fmtDateLong(b.date))} · ${dayLabel(b.date, today)}</span><span>${icon('i-clock')} ${b.start}–${b.end} (${fmtDur(toMin(b.end) - toMin(b.start))})</span></div>`
      + `<div class="approval-reasons">${reasons.map((r) => `<span class="reason-chip">${icon('i-alert')}${esc(r)}</span>`).join('')}</div>`
      + `<p class="approval-detail">${icon('i-pin')}<span><strong>${esc(b.reason)}.</strong> ${esc(b.detail || 'Sin detalle')}</span></p>`
      + `<div class="approval-actions"><button class="primary-button compact" type="button" data-action="approve" data-code="${b.code}">${icon('i-check')}<span>Aprobar</span></button>`
      + `<button class="secondary-button compact is-danger" type="button" data-action="reject" data-code="${b.code}">${icon('i-x')}<span>Rechazar</span></button>`
      + `<span class="approval-link cell-sub">Solicitada ${esc(fmtStamp(b.created, today))}</span></div></article>`;
  }

  function auditItem(a) {
    const b = bookingByCode(a.code);
    const v = b ? vehicleById(b.vehicleId) : null;
    const actor = userById(a.by);
    const today = todayStr();
    const ok = a.action === 'aprobada';
    return `<div class="audit-item"><span class="tile sm ${ok ? 'green' : 'red'}">${icon(ok ? 'i-check' : 'i-x')}</span><div class="audit-copy">`
      + `<strong>${a.code} · ${esc(v ? v.name : 'Reserva')}</strong>`
      + `<span>${ok ? 'Aprobada' : 'Rechazada'} por ${esc(actor.name)}</span>`
      + `<small>${esc(fmtStamp(a.at, today))} · ${ok ? 'La reserva quedó confirmada.' : 'Se liberó el vehículo y el horario.'}</small>`
      + `${(!ok && a.reason) ? `<em>“${esc(a.reason)}”</em>` : ''}</div></div>`;
  }

  function renderAprobaciones() {
    if (!isAdmin()) return;
    const today = todayStr();
    const pending = pendingBookings();
    const countEl = byId('approvals-count');
    countEl.textContent = String(pending.length);
    countEl.className = `card-head-badge${pending.length ? ' is-warn' : ' is-ok'}`;
    byId('approvals-pending-sub').textContent = pending.length
      ? `${plural(pending.length, 'solicitud esperando', 'solicitudes esperando')} decisión · ordenadas por fecha y horario`
      : 'No hay solicitudes esperando decisión';
    byId('approvals-list').innerHTML = pending.length
      ? pending.map(approvalItem).join('')
      : `<div class="empty-block"><span class="card-icon green">${icon('i-check-circle')}</span><h3>Todo al día</h3><p>No hay solicitudes pendientes de aprobación. Cuando alguien pida una pick-up, un utilitario, una van, más de 4 horas o un horario fuera de las 08:00–19:00, va a aparecer acá.</p><button class="secondary-button compact" type="button" data-action="go" data-view="agenda">Ver la agenda</button></div>`;
    // Más reciente primero; ante empates de hora demo (09:40), gana la última decisión registrada.
    const audit = state.audit.slice().reverse().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
    const cards = [];
    cards.push(`<section class="card" aria-label="Actividad reciente de aprobaciones"><header class="card-head compact"><span class="card-icon indigo">${icon('i-shield')}</span><div><h2>Actividad reciente</h2><p>Últimas decisiones de Administración de flota</p></div></header><div class="side-card-body">${audit.length ? `<div class="audit-list">${audit.slice(0, 6).map(auditItem).join('')}</div>` : '<p class="field-hint" style="margin-top:0">Todavía no hay decisiones registradas.</p>'}</div></section>`);
    cards.push(`<section class="card" aria-label="Cómo decidir"><header class="card-head compact"><span class="card-icon teal">${icon('i-info')}</span><div><h2>Cómo decidir</h2><p>Qué pasa con cada solicitud</p></div></header><div class="side-card-body"><ul class="policy-list">`
      + `<li>${icon('i-check-circle', 'ok')}<span><strong>Aprobar confirma la reserva:</strong> la persona puede retirar el vehículo en el horario pedido. El vehículo y su agenda ya estaban bloqueados desde que se solicitó.</span></li>`
      + `<li>${icon('i-alert', 'warn')}<span><strong>Rechazar libera el vehículo y el horario.</strong> El motivo es obligatorio y la persona lo ve en su reserva.</span></li>`
      + `<li>${icon('i-info', 'info')}<span><strong>Una decisión por vez.</strong> Si la solicitud ya no corresponde, también podés cancelarla.</span></li>`
      + `</ul></div></section>`);
    byId('approvals-side').innerHTML = cards.join('');
  }

  /* ---------- Drawer: detalle de reserva y de vehículo ---------- */

  let drawerTimer = null;
  let lastFocus = null;

  function actStamp(value, dateISO) {
    if (!value) return '—';
    if (String(value).includes('T')) return fmtStamp(value, todayStr());
    return `${dayLabel(dateISO, todayStr())} ${value}`;
  }

  function bookingNote(b, st) {
    const v = vehicleById(b.vehicleId);
    const admin = isAdmin();
    if (st === 'pendiente') {
      return `<div class="drawer-note is-warn">${icon('i-clock')}<div><strong>Esperando aprobación.</strong><p>${admin ? 'Podés aprobarla o rechazarla desde el pie de esta ficha.' : 'Administración de flota tiene que aprobar esta solicitud. El vehículo y tu agenda ya están bloqueados.'}</p></div></div>`;
    }
    if (st === 'para_retirar') {
      return `<div class="drawer-note is-teal">${icon('i-key')}<div><strong>Lista para retirar.</strong><p>El horario de retiro ya comenzó: podés llevarlo hasta las ${b.end}. Al retirar se registra el kilometraje.</p></div></div>`;
    }
    if (st === 'confirmada') {
      return `<div class="drawer-note is-info">${icon('i-calendar-check')}<div><strong>Reserva confirmada.</strong><p>Podés retirar ${esc(v.name)} el ${fmtDate(b.date)} desde las ${fromMin(toMin(b.start) - PICKUP_EARLY_MIN)} (15 minutos antes) y hasta las ${b.end}.</p></div></div>`;
    }
    if (st === 'en_uso') {
      const by = b.pickedBy && b.pickedBy !== b.userId ? ` por ${esc(userById(b.pickedBy).name)}` : '';
      return `<div class="drawer-note is-ok">${icon('i-key')}<div><strong>Vehículo en uso.</strong><p>Retirado ${actStamp(b.pickedAt, b.date)}${by} con ${fmtKm(b.kmStart)} km. Al devolverlo se registra el kilometraje final.</p></div></div>`;
    }
    if (st === 'finalizada') {
      return `<div class="drawer-note is-muted">${icon('i-flag')}<div><strong>Reserva finalizada.</strong><p>Recorrido: ${fmtKm(b.kmEnd - b.kmStart)} km. Devolución registrada ${actStamp(b.returnedAt, b.date)} con ${fmtKm(b.kmEnd)} km.</p></div></div>`;
    }
    if (st === 'no_retirada') {
      return `<div class="drawer-note is-danger">${icon('i-alert')}<div><strong>No se retiró el vehículo.</strong><p>Pasó el horario de la reserva (${b.start}–${b.end}) sin retiro registrado. Si todavía lo necesitás, reservalo de nuevo.</p></div></div>`;
    }
    if (st === 'vencida') {
      return `<div class="drawer-note is-danger">${icon('i-alert')}<div><strong>Solicitud vencida.</strong><p>Pasó el horario sin que se aprobara, así que ya no ocupa el vehículo. Podés volver a pedirla.</p></div></div>`;
    }
    if (st === 'cancelada') {
      return `<div class="drawer-note is-muted">${icon('i-rotate')}<div><strong>Reserva cancelada.</strong><p>La canceló ${esc(userById(b.cancelledBy || b.userId).name)} ${actStamp(b.cancelledAt, b.date)}. El vehículo y el horario quedaron libres.</p></div></div>`;
    }
    if (st === 'rechazada') {
      return `<div class="drawer-note is-danger">${icon('i-x')}<div><strong>Solicitud rechazada.</strong><p>La revisó ${esc(userById(b.rejectedBy || 'u1').name)} ${actStamp(b.rejectedAt, b.date)}.</p>${b.rejectReason ? `<p><strong>Motivo:</strong> ${esc(b.rejectReason)}</p>` : ''}</div></div>`;
    }
    return '';
  }

  function bookingDrawerHtml(b) {
    const today = todayStr();
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return '';
    const st = derivedState(b);
    const dur = toMin(b.end) - toMin(b.start);
    const rows = [];
    rows.push(['Persona', `<span class="person-line">${avatar(u, 'sm')}<span>${esc(u.name)}</span></span>`, esc(u.area)]);
    rows.push(['Fecha', esc(cap(fmtDateLong(b.date))), esc(dayLabel(b.date, today))]);
    rows.push(['Horario', `${b.start} a ${b.end}`, esc(fmtDur(dur))]);
    rows.push(['Motivo', esc(b.reason)]);
    if (b.detail) rows.push(['Detalle', esc(b.detail)]);
    rows.push(['Solicitada', esc(fmtStamp(b.created, today))]);
    if (b.approvedAt) rows.push(['Aprobación', esc(userById(b.approvedBy).name), esc(fmtStamp(b.approvedAt, today))]);
    if (b.rejectedAt) rows.push(['Rechazo', esc(userById(b.rejectedBy || 'u1').name), esc(fmtStamp(b.rejectedAt, today))]);
    if (b.cancelledAt) rows.push(['Cancelación', esc(userById(b.cancelledBy || b.userId).name), esc(fmtStamp(b.cancelledAt, today))]);
    if (b.kmStart != null) rows.push(['Retiro', `${fmtKm(b.kmStart)} km`, esc(actStamp(b.pickedAt, b.date))]);
    if (b.kmEnd != null) rows.push(['Devolución', `${fmtKm(b.kmEnd)} km`, `Recorrido: ${fmtKm(b.kmEnd - b.kmStart)} km · ${esc(actStamp(b.returnedAt, b.date))}`]);
    if (st === 'en_uso') rows.push(['Devolución', 'Pendiente', 'Se registra al devolver el vehículo.']);
    const detailList = `<dl class="detail-list">${rows.map(([k, val, small]) => `<div class="detail-row"><dt>${esc(k)}</dt><dd>${val}${small ? `<small>${small}</small>` : ''}</dd></div>`).join('')}</dl>`;

    const acts = actionsFor(b);
    const foot = [];
    if (acts.approve) foot.push(`<button class="primary-button" type="button" data-action="approve" data-code="${b.code}">${icon('i-check')}<span>Aprobar</span></button>`);
    if (acts.reject) foot.push(`<button class="secondary-button is-danger" type="button" data-action="reject" data-code="${b.code}">${icon('i-x')}<span>Rechazar</span></button>`);
    if (acts.checkout) foot.push(`<button class="primary-button" type="button" data-action="checkout" data-code="${b.code}">${icon('i-key')}<span>Registrar retiro</span></button>`);
    if (acts.doReturn) foot.push(`<button class="primary-button" type="button" data-action="return" data-code="${b.code}">${icon('i-flag')}<span>Registrar devolución</span></button>`);
    if (acts.cancel) foot.push(`<button class="secondary-button is-danger" type="button" data-action="cancel" data-code="${b.code}">${icon('i-rotate')}<span>Cancelar reserva</span></button>`);
    const none = !foot.length;
    const readOnly = none && !canManage(b) ? `<div class="drawer-note is-muted">${icon('i-info')}<div><strong>Solo lectura.</strong><p>Esta reserva es de otra persona: podés verla pero no modificarla.</p></div></div>` : '';
    const metaBits = [];
    if (v.special) metaBits.push('<span class="badge tone-orange no-dot">Requiere aprobación</span>');
    else metaBits.push('<span class="badge tone-slate no-dot">Estándar</span>');

    return `<div class="drawer-head"><div class="drawer-title">${catIcon(v)}<div><h2 id="drawer-title">${esc(v.name)}</h2><p>${b.code} · ${esc(v.plate)} · ${esc(v.kind)}</p><div class="drawer-badges">${badge(b, { long: true })}${metaBits.join('')}</div></div></div><button class="icon-button" type="button" data-action="close-drawer" data-drawer-focus aria-label="Cerrar detalle" title="Cerrar">${icon('i-x')}</button></div>`
      + `<div class="drawer-body">${bookingNote(b, st)}${detailList}${readOnly}</div>`
      + (none ? '' : `<footer class="drawer-foot">${foot.join('')}</footer>`);
  }

  function vehicleDrawerHtml(v) {
    const today = todayStr();
    const now = vehicleNow(v);
    let note = '';
    if (now.key === 'en_uso') {
      const b = now.booking;
      note = `<div class="drawer-note is-ok">${icon('i-key')}<div><strong>En uso ahora.</strong><p>Lo tiene ${esc(userById(b.userId).name)} hasta las ${b.end} (${b.code}).</p></div></div>`;
    } else if (now.key === 'service') {
      note = `<div class="drawer-note is-warn">${icon('i-wrench')}<div><strong>En service.</strong><p>${esc(serviceDetail(v))}</p></div></div>`;
    } else {
      const next = nextAfterNow(v)[0];
      note = `<div class="drawer-note is-ok">${icon('i-check-circle')}<div><strong>Disponible ahora.</strong><p>${next ? `Próxima reserva: ${dayLabel(next.date, today)} de ${next.start} a ${next.end}, a nombre de ${esc(userById(next.userId).name)}.` : 'No tiene reservas próximas: se puede reservar en cualquier horario libre.'}</p></div></div>`;
    }
    const rows = [
      ['Categoría', esc(v.category), ''],
      ['Patente', esc(v.plate), ''],
      ['Año', String(v.year), ''],
      ['Combustible', esc(v.fuel), ''],
      ['Plazas', String(v.seats), ''],
      ['Kilometraje', `${fmtKm(v.odometer)} km`, 'Se actualiza con cada devolución'],
      ['Aprobación', v.special ? 'Sí, obligatoria' : 'No', v.special ? 'Pick-ups, utilitarios y vans requieren aprobación de Administración de flota.' : 'Vehículo estándar: hasta 4 h dentro de 08:00–19:00 se confirma al instante.'],
    ];
    const detailList = `<dl class="detail-list">${rows.map(([k, val, small]) => `<div class="detail-row"><dt>${esc(k)}</dt><dd>${val}${small ? `<small>${esc(small)}</small>` : ''}</dd></div>`).join('')}</dl>`;
    const upcoming = upcomingOfVehicle(v, true);
    const upcomingHtml = upcoming.length
      ? `<ul class="next-list">${upcoming.map((b) => nextItem(b, true)).join('')}</ul>`
      : '<p class="field-hint" style="margin-top:0">Sin reservas próximas. Podés reservarlo cuando quieras.</p>';
    const statusBadge = `<span class="badge tone-${now.tone}">${esc(now.label)}</span>`;
    return `<div class="drawer-head"><div class="drawer-title">${catIcon(v)}<div><h2 id="drawer-title">${esc(v.name)}</h2><p>${esc(v.kind)} · ${esc(v.plate)} · ${v.year}</p><div class="drawer-badges">${statusBadge}${v.special ? '<span class="badge tone-orange no-dot">Requiere aprobación</span>' : '<span class="badge tone-slate no-dot">Estándar</span>'}</div></div></div><button class="icon-button" type="button" data-action="close-drawer" data-drawer-focus aria-label="Cerrar ficha" title="Cerrar">${icon('i-x')}</button></div>`
      + `<div class="drawer-body">${note}${detailList}<h3 class="drawer-section-title">Próximas reservas</h3>${upcomingHtml}</div>`
      + `<footer class="drawer-foot"><button class="primary-button" type="button" data-action="book-vehicle" data-id="${v.id}">${icon('i-calendar-plus')}<span>Reservar este vehículo</span></button><button class="secondary-button" type="button" data-action="close-drawer">Cerrar</button></footer>`;
  }

  function renderDrawer() {
    if (!ui.drawer) return;
    const box = byId('drawer-content');
    if (ui.drawer.type === 'booking') {
      const b = bookingByCode(ui.drawer.code);
      if (!b) { closeDrawer(); return; }
      box.innerHTML = bookingDrawerHtml(b);
    } else {
      const v = vehicleById(ui.drawer.id);
      if (!v) { closeDrawer(); return; }
      box.innerHTML = vehicleDrawerHtml(v);
    }
  }

  function openDrawer(type, key) {
    if (drawerTimer) { clearTimeout(drawerTimer); drawerTimer = null; }
    if (!ui.drawer) lastFocus = document.activeElement;
    ui.drawer = type === 'vehicle' ? { type: 'vehicle', id: key } : { type: 'booking', code: key };
    setUserPopover(false);
    const drawer = byId('drawer');
    const backdrop = byId('drawer-backdrop');
    renderDrawer();
    backdrop.hidden = false;
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    void drawer.offsetWidth;
    drawer.classList.add('is-open');
    const focusTarget = drawer.querySelector('[data-drawer-focus]');
    if (focusTarget) { try { focusTarget.focus({ preventScroll: true }); } catch (error) {} }
  }

  function closeDrawer() {
    if (!ui.drawer) return;
    ui.drawer = null;
    const drawer = byId('drawer');
    const backdrop = byId('drawer-backdrop');
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.hidden = true;
    if (drawerTimer) clearTimeout(drawerTimer);
    drawerTimer = setTimeout(() => { drawer.hidden = true; drawerTimer = null; }, 240);
    if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (error) {}
    }
    lastFocus = null;
  }

  /* ---------- Modales ---------- */

  const MODAL_IDS = ['success-modal', 'confirm-modal', 'reject-modal', 'odometer-modal', 'help-modal'];

  function openModal(id) {
    const el = byId(id);
    if (!el) return;
    setUserPopover(false);
    el.hidden = false;
  }
  function closeModal(id) {
    const el = byId(id);
    if (!el) return;
    el.hidden = true;
    if (ui.dialog && `${ui.dialog.name}-modal` === id) ui.dialog = null;
    if (id === 'reject-modal') {
      byId('reject-reason').value = '';
      byId('reject-error').hidden = true;
    }
  }
  function closeAllModals() {
    MODAL_IDS.forEach((id) => { const el = byId(id); if (el) el.hidden = true; });
    ui.dialog = null;
  }
  function openHelp() {
    ui.dialog = { name: 'help' };
    openModal('help-modal');
    const btn = byId('help-modal').querySelector('.modal-foot .primary-button');
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (error) {} }
  }

  function openSuccess(b) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    const auto = b.status === 'confirmada';
    ui.dialog = { name: 'success', code: b.code };
    byId('success-body').innerHTML = `<div class="success-icon ${auto ? 'is-ok' : 'is-warn'}">${icon(auto ? 'i-check-circle' : 'i-clock')}</div>`
      + `<h2 id="success-title">${auto ? 'Reserva confirmada' : 'Solicitud enviada'}</h2>`
      + `<p>${auto ? `Listo, ${esc(firstName(u))}. ${esc(v.name)} quedó reservado a tu nombre.` : 'La reserva quedó pendiente de aprobación. Administración de flota la va a revisar; mientras tanto el vehículo y tu agenda ya están bloqueados.'}</p>`
      + `<div class="success-ticket"><div><span>Código</span><strong>${b.code}</strong></div><div><span>Vehículo</span><strong>${esc(v.name)} · ${esc(v.plate)}</strong></div><div><span>Fecha</span><strong>${cap(dayLabel(b.date, todayStr()))} · ${fmtDate(b.date)}</strong></div><div><span>Horario</span><strong>${b.start} a ${b.end} (${fmtDur(toMin(b.end) - toMin(b.start))})</strong></div><div><span>Estado</span><strong>${auto ? 'Confirmada' : 'Pendiente de aprobación'}</strong></div></div>`;
    byId('success-foot').innerHTML = `<button class="secondary-button" type="button" data-action="success-view" data-code="${b.code}">Ver reserva</button><button class="primary-button" type="button" data-action="close-modal" data-modal="success-modal">${auto ? 'Listo' : 'Entendido'}</button>`;
    openModal('success-modal');
    const f = byId('success-foot').querySelector('.primary-button');
    if (f) { try { f.focus({ preventScroll: true }); } catch (error) {} }
  }

  function openConfirm(opts) {
    ui.dialog = { name: 'confirm', onConfirm: opts.onConfirm };
    const iconEl = byId('confirm-icon');
    iconEl.className = `card-icon ${opts.tone || 'red'}`;
    iconEl.innerHTML = icon(opts.icon || 'i-alert');
    byId('confirm-title').textContent = opts.title;
    byId('confirm-sub').textContent = opts.sub || '';
    byId('confirm-body').innerHTML = opts.body || '';
    byId('confirm-foot').innerHTML = `<button class="secondary-button" type="button" data-action="close-modal" data-modal="confirm-modal">${esc(opts.cancelLabel || 'Volver')}</button><button class="${opts.primary ? 'primary-button' : 'danger-button'}" type="button" data-action="confirm-ok">${esc(opts.confirmLabel || 'Confirmar')}</button>`;
    openModal('confirm-modal');
    const f = byId('confirm-foot').querySelector('.danger-button, .primary-button');
    if (f) { try { f.focus({ preventScroll: true }); } catch (error) {} }
  }

  function openCancelConfirm(b) {
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    if (!v) return;
    const today = todayStr();
    const st = derivedState(b);
    const future = b.date > today || (b.date === today && toMin(b.end) > nowMin());
    const text = future
      ? 'El vehículo y el horario quedan libres para otra persona. Esta acción no se puede deshacer.'
      : st === 'no_retirada'
        ? 'La reserva quedó sin retiro. Se va a registrar como cancelada en el historial y ya no va a ocupar tu agenda.'
        : 'La solicitud se va a cancelar y el vehículo queda libre en ese horario. Esta acción no se puede deshacer.';
    openConfirm({
      title: '¿Cancelar la reserva?',
      sub: `${b.code} · ${v.name}`,
      tone: 'red', icon: 'i-alert',
      body: `<p class="modal-text">${esc(text)}</p><dl class="detail-list modal-detail">`
        + `<div class="detail-row"><dt>Vehículo</dt><dd>${esc(v.name)} · ${esc(v.plate)}</dd></div>`
        + `<div class="detail-row"><dt>Fecha y hora</dt><dd>${cap(fmtDate(b.date))} · ${b.start} a ${b.end}</dd></div>`
        + (b.userId !== state.currentUserId ? `<div class="detail-row"><dt>Persona</dt><dd>${esc(u.name)}</dd></div>` : '')
        + (st === 'pendiente' ? '<div class="detail-row"><dt>Situación</dt><dd>Pendiente de aprobación</dd></div>' : '')
        + '</dl>',
      confirmLabel: 'Cancelar reserva',
      cancelLabel: 'Volver',
      onConfirm: () => { doCancel(b.code); },
    });
  }

  function openResetConfirm() {
    if (ui.dialog && ui.dialog.name === 'help') closeModal('help-modal');
    openConfirm({
      title: '¿Reiniciar la demo?',
      sub: 'Cochera · datos de ejemplo',
      tone: 'indigo', icon: 'i-rotate', primary: true,
      body: '<p class="modal-text">Se borran los cambios que hiciste (reservas nuevas, aprobaciones, retiros, devoluciones, cancelaciones) y se vuelve a las <strong>31 reservas de ejemplo</strong>, la hora demo <strong>09:40</strong> y el usuario <strong>Mariana Ocampo</strong>. El tema claro u oscuro se conserva.</p>',
      confirmLabel: 'Reiniciar demo',
      cancelLabel: 'Volver',
      onConfirm: () => { doReset(); },
    });
  }

  function openReject(code) {
    const b = bookingByCode(code);
    if (!b) return;
    const v = vehicleById(b.vehicleId);
    const u = userById(b.userId);
    ui.dialog = { name: 'reject', code };
    byId('reject-sub').textContent = `${v ? v.name : 'Vehículo'} · ${b.code} · ${u.name}`;
    byId('reject-reason').value = '';
    byId('reject-error').hidden = true;
    openModal('reject-modal');
    const ta = byId('reject-reason');
    if (ta) { try { ta.focus({ preventScroll: true }); } catch (error) {} }
  }

  function submitReject() {
    if (!ui.dialog || ui.dialog.name !== 'reject') return;
    const ta = byId('reject-reason');
    const err = byId('reject-error');
    const reason = ta.value.trim().replace(/\s+/g, ' ');
    if (reason.length < 5) {
      err.textContent = 'Escribí un motivo de al menos 5 caracteres para que la persona sepa por qué se rechazó la solicitud.';
      err.hidden = false;
      ta.focus();
      return;
    }
    if (doReject(ui.dialog.code, reason)) closeModal('reject-modal');
  }

  function openOdometer(mode, code) {
    const b = bookingByCode(code);
    if (!b) return;
    const v = vehicleById(b.vehicleId);
    if (!v) return;
    const checkout = mode === 'checkout';
    const base = checkout ? v.odometer : b.kmStart;
    const limit = base + 2000;
    ui.dialog = { name: 'odometer', mode, code };
    const iconEl = byId('odo-icon');
    iconEl.className = `card-icon ${checkout ? 'indigo' : 'green'}`;
    iconEl.innerHTML = icon(checkout ? 'i-key' : 'i-flag');
    byId('odo-title').textContent = checkout ? 'Registrar retiro' : 'Registrar devolución';
    byId('odo-sub').textContent = `${v.name} · ${b.code} · ${userById(b.userId).name}`;
    const hint = checkout
      ? `El último registro de ${esc(v.name)} es <strong>${fmtKm(v.odometer)} km</strong>. Si el tablero marca otra cosa, corregilo.`
      : `Se retiró con <strong>${fmtKm(b.kmStart)} km</strong> ${esc(actStamp(b.pickedAt, b.date))}${b.pickedBy && b.pickedBy !== b.userId ? ` (lo retiró ${esc(userById(b.pickedBy).name)})` : ''}.`;
    byId('odo-body').innerHTML = `<label class="field"><span>${checkout ? 'Kilometraje al retirar (km)' : 'Kilometraje al devolver (km)'}</span><input id="odo-input" class="km-input" type="number" inputmode="numeric" min="${base}" max="${limit}" step="1" value="${base}" autocomplete="off"></label>`
      + `<p class="field-hint">${hint}</p><p class="odo-preview" id="odo-preview" aria-live="polite"></p><div class="inline-alert" id="odo-error" role="alert" hidden></div>`;
    byId('odo-confirm').textContent = checkout ? 'Registrar retiro' : 'Registrar devolución';
    openModal('odometer-modal');
    updateOdoPreview();
    const input = byId('odo-input');
    if (input) { try { input.focus({ preventScroll: true }); input.select(); } catch (error) {} }
  }

  function updateOdoPreview() {
    if (!ui.dialog || ui.dialog.name !== 'odometer') return;
    const preview = byId('odo-preview');
    const input = byId('odo-input');
    if (!preview || !input) return;
    const b = bookingByCode(ui.dialog.code);
    const v = b ? vehicleById(b.vehicleId) : null;
    if (!b || !v) return;
    const checkout = ui.dialog.mode === 'checkout';
    const base = checkout ? v.odometer : b.kmStart;
    const raw = input.value.trim();
    preview.className = 'odo-preview';
    if (raw === '' || !/^\d+$/.test(raw)) { preview.textContent = 'Ingresá el kilometraje como número entero.'; return; }
    const km = parseInt(raw, 10);
    if (km < base) { preview.classList.add('is-bad'); preview.textContent = `Tiene que ser igual o mayor a ${fmtKm(base)} km.`; return; }
    if (km > base + 2000) { preview.classList.add('is-bad'); preview.textContent = `Supera el máximo razonable para esta reserva (${fmtKm(base + 2000)} km).`; return; }
    preview.classList.add('is-ok');
    preview.textContent = checkout ? `Se registra el retiro con ${fmtKm(km)} km.` : `Recorrido: ${fmtKm(km - base)} km.`;
  }

  function submitOdometer() {
    if (!ui.dialog || ui.dialog.name !== 'odometer') return;
    const b = bookingByCode(ui.dialog.code);
    if (!b) { closeModal('odometer-modal'); return; }
    const v = vehicleById(b.vehicleId);
    if (!v) { closeModal('odometer-modal'); return; }
    const checkout = ui.dialog.mode === 'checkout';
    const base = checkout ? v.odometer : b.kmStart;
    const raw = byId('odo-input').value.trim();
    const err = (msg) => {
      const el = byId('odo-error');
      el.textContent = msg;
      el.hidden = false;
      byId('odo-input').focus();
    };
    if (raw === '' || !/^\d+$/.test(raw)) { err('Ingresá el kilometraje como un número entero, sin puntos ni decimales. Por ejemplo: 48320.'); return; }
    const km = parseInt(raw, 10);
    if (km < base) { err(`El kilometraje no puede ser menor a ${fmtKm(base)} km (${checkout ? 'el último registro del vehículo' : 'el retiro de esta reserva'}).`); return; }
    if (km > base + 2000) { err(`Revisá el valor: no puede superar ${fmtKm(base + 2000)} km (más de 2.000 km ${checkout ? 'desde el último registro' : 'recorridos en una misma reserva'}).`); return; }
    const ok = checkout ? doCheckout(ui.dialog.code, km) : doReturn(ui.dialog.code, km);
    if (ok) closeModal('odometer-modal');
  }

  /* ---------- Navegación y ruteo por hash ---------- */

  function viewFromHash() {
    const m = /^#\/?([a-z]+)/.exec(location.hash || '');
    const v = m ? m[1] : 'resumen';
    return VIEWS.includes(v) ? v : 'resumen';
  }
  function showViewPanels(view) {
    $$('[data-view-panel]').forEach((panel) => { panel.hidden = panel.dataset.viewPanel !== view; });
  }
  function closeMobileSidebar() {
    const shell = byId('app-shell');
    if (shell) shell.classList.remove('is-mobile-open');
    const btn = byId('sidebar-toggle');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  function applyRoute() {
    let view = viewFromHash();
    if (view === 'aprobaciones' && !isAdmin()) {
      view = 'resumen';
      clearAdminPanels();
      try { history.replaceState(null, '', '#/resumen'); } catch (error) {}
    }
    ui.view = view;
    showViewPanels(view);
    closeMobileSidebar();
    setUserPopover(false);
    renderSidebar();
    renderView(view);
    const panel = document.querySelector(`[data-view-panel="${view}"]`);
    if (panel) panel.scrollTop = 0;
  }
  function navigate(view, opts) {
    if (!VIEWS.includes(view)) view = 'resumen';
    if (view === 'aprobaciones' && !isAdmin()) view = 'resumen';
    if (opts && opts.tab) ui.reservasTab = opts.tab;
    if (ui.drawer) hideDrawerNow();
    const target = '#/' + view;
    if (location.hash === target) applyRoute();
    else location.hash = target;
  }

  /* ---------- Exportación CSV ---------- */

  function csvCell(value) {
    const s = String(value == null ? '' : value);
    return /[";\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  function csvContent(rows) {
    const head = ['Codigo', 'Estado', 'Vehiculo', 'Patente', 'Categoria', 'Persona', 'Area', 'Fecha', 'Inicio', 'Fin', 'Duracion_h', 'Motivo', 'Detalle', 'Solicitada', 'Aprobacion', 'Motivo_rechazo', 'Km_retiro', 'Km_devolucion', 'Recorrido_km'];
    const lines = [head.join(';')];
    rows.forEach((b) => {
      const v = vehicleById(b.vehicleId) || {};
      const u = userById(b.userId);
      const meta = STATE_META[derivedState(b)];
      const hours = ((toMin(b.end) - toMin(b.start)) / 60).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
      lines.push([
        b.code, meta ? meta.label : derivedState(b), v.name || '', v.plate || '', v.category || '', u.name, u.area,
        b.date, b.start, b.end, hours, b.reason, b.detail || '', String(b.created || '').replace('T', ' '),
        b.approvedAt ? `${String(b.approvedAt).replace('T', ' ')} · ${userById(b.approvedBy).name}` : '',
        b.rejectReason || '',
        b.kmStart != null ? b.kmStart : '',
        b.kmEnd != null ? b.kmEnd : '',
        b.kmEnd != null && b.kmStart != null ? b.kmEnd - b.kmStart : '',
      ].map(csvCell).join(';'));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }
  function exportCsv() {
    const rows = filteredReservations();
    if (!rows.length) {
      toast('No hay reservas para exportar con los filtros actuales.', 'warn', 'i-alert');
      return null;
    }
    const fileName = `cochera-reservas-${ui.reservasTab}-${todayStr()}.csv`;
    const blob = new Blob([csvContent(rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 2000);
    toast(`CSV exportado: ${plural(rows.length, 'reserva', 'reservas')} · ${fileName}`, 'success', 'i-download');
    return { fileName, count: rows.length };
  }

  /* ---------- Acciones de dominio ---------- */

  function createBooking() {
    const f = ui.resForm || (ui.resForm = resFormDefaults());
    f.date = byId('res-date').value;
    f.start = byId('res-start').value;
    f.end = byId('res-end').value;
    f.reason = byId('res-reason').value;
    f.detail = byId('res-detail').value.trim().replace(/\s+/g, ' ');
    const today = todayStr();
    const errors = [];
    const date = f.date;
    const dateOk = !!date && /^\d{4}-\d{2}-\d{2}$/.test(date);
    if (!dateOk) errors.push('Elegí una fecha para la reserva.');
    else if (date < today) errors.push('La fecha ya pasó. Elegí hoy o un día posterior.');
    else if (date > addDays(today, MAX_ADVANCE_DAYS)) errors.push(`Solo se puede reservar con hasta ${MAX_ADVANCE_DAYS} días de anticipación.`);
    const s = toMin(f.start || '');
    const e = toMin(f.end || '');
    let timeOk = Number.isFinite(s) && Number.isFinite(e) && f.start !== '' && f.end !== '';
    if (!timeOk) {
      errors.push('Elegí un horario de inicio y de fin.');
    } else {
      if (s < AGENDA_FROM || e > AGENDA_TO) errors.push('El horario de la demo va de 07:00 a 21:00.');
      if (e <= s) { errors.push('La hora de fin tiene que ser posterior a la de inicio.'); timeOk = false; }
      else if (date === today && s <= nowMin()) { errors.push(`Ese horario ya pasó: la hora demo es ${fromMin(nowMin())}. Elegí un horario posterior.`); timeOk = false; }
    }
    const v = f.vehicleId ? vehicleById(f.vehicleId) : null;
    if (!v) {
      errors.push('Elegí un vehículo de la lista.');
    } else if (dateOk && date >= today && timeOk) {
      const info = slotInfo(v, date, s, e);
      if (!info.ok) {
        errors.push(info.kind === 'busy' ? `El ${v.name} ya no está disponible en ese horario: ${info.detail}` : `El ${v.name} está en service: ${info.detail}`);
      } else {
        const uc = userConflict(state.currentUserId, date, s, e);
        if (uc) errors.push(`Ya tenés una reserva en ese horario (${uc.code}: ${uc.start}–${uc.end}). Revisá “Mis reservas” antes de pedir otra.`);
      }
    }
    if (!f.reason) errors.push('Elegí un motivo para la reserva.');
    if (errors.length) {
      showReserveAlert(errors);
      return null;
    }
    const vehicle = vehicleById(f.vehicleId);
    const auto = approvalReasons(vehicle, s, e).length === 0;
    const code = 'RSV-' + String(state.nextCode).padStart(4, '0');
    state.nextCode += 1;
    const booking = {
      code, vehicleId: vehicle.id, userId: state.currentUserId, date, start: fromMin(s), end: fromMin(e),
      status: auto ? 'confirmada' : 'pendiente', reason: f.reason, detail: f.detail, created: nowStamp(),
    };
    state.bookings.push(booking);
    persist();
    ui.resForm.vehicleId = '';
    ui.resForm.reason = '';
    ui.resForm.detail = '';
    hideReserveAlert();
    refresh();
    openSuccess(booking);
    return booking;
  }

  function doApprove(code) {
    const b = bookingByCode(code);
    if (!b || derivedState(b) !== 'pendiente' || !isAdmin()) {
      toast('La solicitud ya no está pendiente de aprobación.', 'warn', 'i-alert');
      refresh();
      return false;
    }
    const v = vehicleById(b.vehicleId);
    b.status = 'confirmada';
    b.approvedBy = state.currentUserId;
    b.approvedAt = nowStamp();
    state.audit.push({ at: b.approvedAt, action: 'aprobada', code, by: state.currentUserId });
    persist();
    refresh();
    toast(`${code} aprobada: ${v ? v.name : 'la reserva'} confirmado para ${userById(b.userId).name}.`, 'success', 'i-check-circle');
    return true;
  }

  function doReject(code, reason) {
    const b = bookingByCode(code);
    const clean = String(reason || '').trim().replace(/\s+/g, ' ');
    if (!b || derivedState(b) !== 'pendiente' || !isAdmin()) {
      toast('La solicitud ya no está pendiente de aprobación.', 'warn', 'i-alert');
      refresh();
      return false;
    }
    if (clean.length < 5) {
      toast('El motivo del rechazo es obligatorio (al menos 5 caracteres).', 'error', 'i-alert');
      return false;
    }
    b.status = 'rechazada';
    b.rejectedBy = state.currentUserId;
    b.rejectedAt = nowStamp();
    b.rejectReason = clean;
    state.audit.push({ at: b.rejectedAt, action: 'rechazada', code, by: state.currentUserId, reason: clean });
    persist();
    refresh();
    toast(`Solicitud ${code} rechazada. ${firstName(userById(b.userId))} va a ver el motivo en su reserva.`, 'info', 'i-info');
    return true;
  }

  function doCancel(code) {
    const b = bookingByCode(code);
    if (!b || !actionsFor(b).cancel) {
      toast('Esta reserva ya no se puede cancelar.', 'warn', 'i-alert');
      refresh();
      return false;
    }
    b.status = 'cancelada';
    b.cancelledBy = state.currentUserId;
    b.cancelledAt = nowStamp();
    persist();
    refresh();
    toast(`Reserva ${code} cancelada. El vehículo y el horario quedaron libres.`, 'info', 'i-rotate');
    return true;
  }

  function doCheckout(code, km) {
    const b = bookingByCode(code);
    const v = b ? vehicleById(b.vehicleId) : null;
    const st = b ? derivedState(b) : '';
    if (!b || !v || !['confirmada', 'para_retirar'].includes(st) || !canManage(b)) {
      toast('Esta reserva ya no se puede retirar.', 'warn', 'i-alert');
      refresh();
      return false;
    }
    b.status = 'en_uso';
    b.kmStart = km;
    b.pickedAt = nowStamp();
    b.pickedBy = state.currentUserId;
    v.odometer = km;
    persist();
    refresh();
    toast(`Retiro registrado: ${v.name} en uso por ${userById(b.userId).name} con ${fmtKm(km)} km.`, 'success', 'i-key');
    return true;
  }

  function doReturn(code, km) {
    const b = bookingByCode(code);
    const v = b ? vehicleById(b.vehicleId) : null;
    if (!b || !v || b.status !== 'en_uso' || !canManage(b)) {
      toast('Esta reserva ya no está en uso.', 'warn', 'i-alert');
      refresh();
      return false;
    }
    b.status = 'finalizada';
    b.kmEnd = km;
    b.returnedAt = nowStamp();
    b.returnedBy = state.currentUserId;
    v.odometer = km;
    persist();
    refresh();
    toast(`Devolución registrada: ${fmtKm(km - b.kmStart)} km recorridos. ${v.name} quedó disponible de nuevo.`, 'success', 'i-flag');
    return true;
  }

  function hideDrawerNow() {
    if (drawerTimer) { clearTimeout(drawerTimer); drawerTimer = null; }
    ui.drawer = null;
    const drawer = byId('drawer');
    const backdrop = byId('drawer-backdrop');
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.hidden = true;
    }
    if (backdrop) backdrop.hidden = true;
    lastFocus = null;
  }

  function doReset() {
    state = buildSeedState(realToday());
    persist();
    hideDrawerNow();
    closeAllModals();
    setUserPopover(false);
    ui.agendaDate = todayStr();
    ui.agendaCategory = 'Todas';
    ui.vehCategory = 'Todas';
    ui.vehState = 'todos';
    ui.vehSearch = '';
    ui.reservasTab = 'proximas';
    ui.reservasSearch = '';
    ui.resForm = resFormDefaults();
    try { history.replaceState(null, '', '#/resumen'); } catch (error) { location.hash = '#/resumen'; }
    ui.view = 'resumen';
    showViewPanels('resumen');
    refresh();
    toast('Demo reiniciada: 31 reservas de ejemplo, hora demo 09:40 y usuario Mariana Ocampo.', 'success', 'i-rotate');
    return true;
  }

  /* Al cambiar a un usuario sin permisos de administración, no dejamos
     solicitudes de otras personas escondidas en el DOM. */
  function clearAdminPanels() {
    const list = byId('approvals-list');
    if (list) list.innerHTML = '';
    const side = byId('approvals-side');
    if (side) side.innerHTML = '';
    const count = byId('approvals-count');
    if (count) { count.textContent = '0'; count.className = 'card-head-badge is-ok'; }
    const sub = byId('approvals-pending-sub');
    if (sub) sub.textContent = '';
  }

  function switchUser(id) {
    if (!USERS.some((x) => x.id === id)) return false;
    const u = userById(id);
    const changed = state.currentUserId !== id;
    state.currentUserId = id;
    setUserPopover(false);
    persist();
    if (!isAdmin() && ui.view === 'aprobaciones') {
      ui.view = 'resumen';
      showViewPanels('resumen');
      try { history.replaceState(null, '', '#/resumen'); } catch (error) {}
    }
    refresh();
    if (!isAdmin()) clearAdminPanels();
    if (changed) toast(`Ahora usás Cochera como ${u.name} (${u.area}).`, 'info', 'i-switch');
    return true;
  }

  function openReserveWith(patch) {
    const base = ui.resForm || resFormDefaults();
    ui.resForm = sanitizeResForm(Object.assign({}, base, patch || {}));
    hideReserveAlert();
    navigate('reservar');
  }

  function bookVehicle(id) {
    const v = vehicleById(id);
    if (!v) return false;
    const f = sanitizeResForm(Object.assign({}, ui.resForm || resFormDefaults()));
    const info = slotInfo(v, f.date, toMin(f.start), toMin(f.end));
    if (!info.ok) {
      ui.resForm = f;
      ui.resForm.vehicleId = '';
      navigate('reservar');
      showReserveAlert([`${v.name} no está libre ${relDay(f.date, todayStr()).toLowerCase()} de ${f.start} a ${f.end}. Elegí otro horario o mirá las opciones disponibles.`], 'warn');
      return false;
    }
    openReserveWith({ vehicleId: v.id });
    return true;
  }

  /* ---------- Eventos ---------- */

  function onAgendaTrackClick(ev, track) {
    if (ev.target.closest('.agenda-block, .agenda-service')) return;
    const today = todayStr();
    const date = ui.agendaDate || today;
    if (date < today) { toast('Ese día ya pasó. Para reservar, elegí hoy o un día posterior.', 'warn', 'i-alert'); return; }
    if (date > addDays(today, MAX_ADVANCE_DAYS)) { toast(`Solo se puede reservar con hasta ${MAX_ADVANCE_DAYS} días de anticipación.`, 'warn', 'i-alert'); return; }
    const rect = track.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(0.999, Math.max(0, (ev.clientX - rect.left) / rect.width));
    let start = Math.floor((AGENDA_FROM + ratio * AGENDA_SPAN) / SLOT_STEP) * SLOT_STEP;
    start = Math.min(1230, Math.max(AGENDA_FROM, start));
    if (date === today) start = Math.max(start, nextStartSlot());
    let end = Math.min(start + 60, AGENDA_TO);
    if (end <= start) { start = 1200; end = 1230; }
    const vid = track.dataset.vehicle;
    const v = vehicleById(vid);
    const ok = !!v && date >= today && slotInfo(v, date, start, end).ok;
    openReserveWith({ date, start: fromMin(start), end: fromMin(end), vehicleId: ok ? vid : '' });
  }

  function onActionClick(target) {
    const action = target.dataset.action;
    const code = target.dataset.code;
    switch (action) {
      case 'go':
        navigate(target.dataset.view, { tab: target.dataset.tab });
        break;
      case 'open-booking':
        if (code && bookingByCode(code)) openDrawer('booking', code);
        break;
      case 'open-vehicle':
        if (target.dataset.id && vehicleById(target.dataset.id)) openDrawer('vehicle', target.dataset.id);
        break;
      case 'close-drawer':
        closeDrawer();
        break;
      case 'approve':
        if (code) doApprove(code);
        break;
      case 'reject':
        if (code) openReject(code);
        break;
      case 'checkout':
        if (code) openOdometer('checkout', code);
        break;
      case 'return':
        if (code) openOdometer('return', code);
        break;
      case 'cancel': {
        const b = bookingByCode(code);
        if (b) openCancelConfirm(b);
        break;
      }
      case 'confirm-ok': {
        if (ui.dialog && ui.dialog.name === 'confirm') {
          const fn = ui.dialog.onConfirm;
          closeModal('confirm-modal');
          if (typeof fn === 'function') fn();
        }
        break;
      }
      case 'close-modal':
        closeModal(target.dataset.modal || (ui.dialog ? `${ui.dialog.name}-modal` : ''));
        break;
      case 'success-view': {
        const b = bookingByCode(code);
        closeModal('success-modal');
        if (b) {
          const tab = tabOf(b);
          navigate('reservas', { tab });
          openDrawer('booking', b.code);
        }
        break;
      }
      case 'switch-user':
        switchUser(target.dataset.user);
        break;
      case 'reset-demo':
        openResetConfirm();
        break;
      case 'reserve-reset':
        ui.resForm = resFormDefaults();
        hideReserveAlert();
        renderReservar();
        break;
      case 'pick-vehicle': {
        const id = target.dataset.id;
        const f = ui.resForm;
        if (f && id) f.vehicleId = f.vehicleId === id ? '' : id;
        hideReserveAlert();
        renderReservarDynamic();
        const again = byId('res-vehicles').querySelector(`[data-id="${id}"]`);
        if (again) { try { again.focus({ preventScroll: true }); } catch (error) {} }
        break;
      }
      case 'book-vehicle':
        if (target.dataset.id) bookVehicle(target.dataset.id);
        break;
      case 'veh-cat':
        ui.vehCategory = target.dataset.cat || 'Todas';
        renderVehiculos();
        break;
      case 'veh-clear':
        ui.vehCategory = 'Todas';
        ui.vehState = 'todos';
        ui.vehSearch = '';
        renderVehiculos();
        break;
      case 'agenda-cat':
        ui.agendaCategory = target.dataset.cat || 'Todas';
        renderAgenda();
        break;
      case 'agenda-book-day':
        if (ui.agendaDate < todayStr()) { toast('Ese día ya pasó: no se puede reservar en el pasado.', 'warn', 'i-alert'); break; }
        if (ui.agendaDate > addDays(todayStr(), MAX_ADVANCE_DAYS)) { toast(`Solo se puede reservar con hasta ${MAX_ADVANCE_DAYS} días de anticipación.`, 'warn', 'i-alert'); break; }
        openReserveWith({ date: ui.agendaDate, vehicleId: '' });
        break;
      case 'reservas-tab':
        ui.reservasTab = target.dataset.tab || 'proximas';
        renderReservas();
        break;
      case 'reservas-clear':
        ui.reservasSearch = '';
        byId('reservas-search').value = '';
        renderReservas();
        break;
      default:
        break;
    }
  }

  function onDocumentClick(ev) {
    const closeBtn = ev.target.closest('[data-close-modal]');
    if (closeBtn) { closeModal(closeBtn.dataset.closeModal); return; }
    const actionEl = ev.target.closest('[data-action]');
    if (actionEl) {
      if (actionEl.disabled) return;
      onActionClick(actionEl);
      return;
    }
    if (ev.target.classList && ev.target.classList.contains('modal-backdrop')) {
      closeModal(ev.target.id);
      return;
    }
    const track = ev.target.closest('.agenda-track');
    if (track) { onAgendaTrackClick(ev, track); return; }
    if (!ev.target.closest('.user-menu')) setUserPopover(false);
  }

  function onReserveChange(ev) {
    const t = ev.target;
    if (!t || !t.id || !ui.resForm) return;
    const f = ui.resForm;
    if (t.id === 'res-date') {
      f.date = t.value;
      sanitizeResForm(f);
    } else if (t.id === 'res-start') {
      f.start = t.value;
      if (toMin(f.end) <= toMin(f.start)) f.end = fromMin(Math.min(toMin(f.start) + 60, AGENDA_TO));
      sanitizeResForm(f);
    } else if (t.id === 'res-end') {
      f.end = t.value;
      sanitizeResForm(f);
    } else if (t.id === 'res-reason') {
      f.reason = t.value;
    } else {
      return;
    }
    hideReserveAlert();
    syncResControls();
    renderReservarDynamic();
  }

  function onReserveInput(ev) {
    const t = ev.target;
    if (!t || t.id !== 'res-detail' || !ui.resForm) return;
    ui.resForm.detail = t.value;
    renderReserveSide();
  }

  function onKeydown(ev) {
    if (ev.key !== 'Escape') return;
    const openModals = $$('.modal-backdrop').filter((el) => !el.hidden);
    if (openModals.length) {
      ev.preventDefault();
      closeModal(openModals[openModals.length - 1].id);
      return;
    }
    const pop = byId('user-popover');
    if (pop && !pop.hidden) { setUserPopover(false); byId('user-switcher').focus(); return; }
    if (ui.drawer) { ev.preventDefault(); closeDrawer(); return; }
    const shell = byId('app-shell');
    if (shell && shell.classList.contains('is-mobile-open')) closeMobileSidebar();
  }

  function bindStaticListeners() {
    byId('sidebar-toggle').addEventListener('click', () => {
      const open = byId('app-shell').classList.toggle('is-mobile-open');
      byId('sidebar-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    byId('sidebar-overlay').addEventListener('click', closeMobileSidebar);
    byId('context-pill').addEventListener('click', () => navigate('vehiculos'));
    byId('user-switcher').addEventListener('click', () => setUserPopover(byId('user-popover').hidden));
    byId('theme-toggle').addEventListener('click', toggleTheme);
    byId('help-open').addEventListener('click', openHelp);
    byId('sidebar-help').addEventListener('click', openHelp);
    byId('drawer-backdrop').addEventListener('click', closeDrawer);

    const form = byId('reserve-form');
    form.addEventListener('submit', (ev) => { ev.preventDefault(); createBooking(); });
    form.addEventListener('change', onReserveChange);
    form.addEventListener('input', onReserveInput);

    byId('veh-state').addEventListener('change', (ev) => { ui.vehState = ev.target.value; renderVehicleGrid(); });
    byId('veh-search').addEventListener('input', (ev) => { ui.vehSearch = ev.target.value; renderVehicleGrid(); });
    byId('reservas-search').addEventListener('input', (ev) => { ui.reservasSearch = ev.target.value; renderReservasList(); });
    byId('reservas-export').addEventListener('click', exportCsv);

    byId('agenda-date').addEventListener('change', (ev) => {
      const val = ev.target.value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) { ui.agendaDate = val; renderAgenda(); }
      else ev.target.value = ui.agendaDate || todayStr();
    });
    byId('agenda-prev').addEventListener('click', () => { ui.agendaDate = addDays(ui.agendaDate || todayStr(), -1); renderAgenda(); });
    byId('agenda-next').addEventListener('click', () => { ui.agendaDate = addDays(ui.agendaDate || todayStr(), 1); renderAgenda(); });
    byId('agenda-today').addEventListener('click', () => { ui.agendaDate = todayStr(); renderAgenda(); });

    byId('bottom-reserve').addEventListener('click', () => navigate('reservar'));
    byId('bottom-export').addEventListener('click', exportCsv);
    byId('bottom-reset').addEventListener('click', openResetConfirm);

    byId('reject-confirm').addEventListener('click', submitReject);
    byId('reject-reason').addEventListener('input', () => { byId('reject-error').hidden = true; });
    byId('odo-confirm').addEventListener('click', submitOdometer);
    byId('odo-body').addEventListener('input', () => {
      const err = byId('odo-error');
      if (err) err.hidden = true;
      updateOdoPreview();
    });

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('hashchange', applyRoute);
  }

  /* ---------- Inicio y API de depuración ---------- */

  function init() {
    ui.agendaDate = todayStr();
    ui.resForm = resFormDefaults();
    byId('agenda-date').value = ui.agendaDate;
    bindStaticListeners();
    renderTopbar();
    renderBottom();
    applyRoute();
    renderSidebar();
    renderBottom();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.cochera = {
    get state() { return state; },
    ui,
    navigate,
    refresh,
    switchUser,
    toggleTheme,
    resetDemo: () => doReset(),
    openBooking: (code) => openDrawer('booking', code),
    openVehicle: (id) => openDrawer('vehicle', id),
    closeDrawer,
    derivedState,
    stateOf: (code) => { const b = bookingByCode(code); return b ? derivedState(b) : null; },
    approvalReasonsFor: (vehicleId, start, end) => { const v = vehicleById(vehicleId); return v ? approvalReasons(v, toMin(start), toMin(end)) : []; },
    slotInfoFor: (vehicleId, date, start, end) => { const v = vehicleById(vehicleId); return v ? slotInfo(v, date, toMin(start), toMin(end)) : null; },
    filteredReservations,
    csvContent: () => csvContent(filteredReservations()),
    exportCsv,
    createBooking: () => createBooking(),
    openReserveWith,
    bookVehicle,
    approve: doApprove,
    reject: doReject,
    cancel: doCancel,
    checkout: doCheckout,
    returnVehicle: doReturn,
    toast,
    format: { fmtKm, fmtDur, fromMin, toMin },
  };
})();
