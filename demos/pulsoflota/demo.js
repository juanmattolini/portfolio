/*
 * PulsoFlota · datos de demostración
 * ---------------------------------------------------------------------------
 * Esta demo es completamente estática. No hay servidor, credenciales ni
 * conexión con una API real: las consultas de la app se interceptan en el
 * navegador y se responden con una flota ficticia ambientada en Rosario.
 * Los móviles, patentes, CPU, conductores, anexos y recorridos son inventados.
 */
(function () {
  'use strict';

  const nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  const PAGE_REF_WALL = wallNow();
  const MINUTE = 60 * 1000;
  // El avance geográfico usa una fracción de la velocidad indicada para que
  // una trayectoria de hasta 48 h recorra el corredor sin dar cientos de vueltas.
  const GEO_PROGRESS_FACTOR = 0.08;

  /* ---------- Catálogo de recorridos ficticios alrededor de Rosario ---------- */

  const CORRIDORS = {
    norteCentro: [[-32.8580, -60.7020], [-32.8860, -60.6890], [-32.9120, -60.6740], [-32.9340, -60.6610], [-32.9468, -60.6488]],
    centroSur: [[-32.9468, -60.6488], [-32.9630, -60.6450], [-32.9820, -60.6380], [-33.0040, -60.6330], [-33.0260, -60.6270]],
    oesteCentro: [[-32.9680, -60.7350], [-32.9620, -60.7140], [-32.9570, -60.6920], [-32.9520, -60.6720], [-32.9468, -60.6488]],
    rosarioFunes: [[-32.9468, -60.6488], [-32.9460, -60.6980], [-32.9410, -60.7460], [-32.9300, -60.7870], [-32.9180, -60.8110]],
    rosarioRoldan: [[-32.9468, -60.6488], [-32.9400, -60.7100], [-32.9270, -60.7830], [-32.9140, -60.8480], [-32.9020, -60.9020]],
    rosarioPerez: [[-32.9468, -60.6488], [-32.9540, -60.6860], [-32.9610, -60.7220], [-32.9620, -60.7580], [-32.9550, -60.7820]],
    rosarioSur: [[-32.9468, -60.6488], [-32.9620, -60.6400], [-32.9880, -60.6320], [-33.0180, -60.6250], [-33.0520, -60.6180]],
    interurbana: [[-32.9020, -60.9020], [-32.9080, -60.8580], [-32.9180, -60.8110], [-32.9020, -60.7600], [-32.8600, -60.7050]],
    costanera: [[-32.9480, -60.6450], [-32.9350, -60.6580], [-32.9220, -60.6680], [-32.8980, -60.6880], [-32.8580, -60.7020]],
    surOeste: [[-33.0260, -60.6270], [-33.0020, -60.6420], [-32.9810, -60.6710], [-32.9700, -60.7030], [-32.9680, -60.7350]],
    norteRoldan: [[-32.8600, -60.7050], [-32.8780, -60.7420], [-32.8920, -60.7900], [-32.9000, -60.8480], [-32.9020, -60.9020]]
  };

  const ANEXOS = {
    norte: { id: 11, nombre: 'Anexo Norte', tipo: 'Base operativa' },
    oeste: { id: 12, nombre: 'Base Oeste', tipo: 'Base operativa' },
    taller: { id: 13, nombre: 'Taller Central', tipo: 'Taller' },
    funes: { id: 14, nombre: 'Base Funes', tipo: 'Base operativa' },
    roldan: { id: 15, nombre: 'Base Roldán', tipo: 'Base operativa' },
    perez: { id: 16, nombre: 'Depósito Pérez', tipo: 'Centro de distribución' },
    baigorria: { id: 17, nombre: 'Base Baigorria', tipo: 'Base operativa' },
    sur: { id: 18, nombre: 'Base Sur', tipo: 'Base operativa' }
  };

  const OPERATORS = [
    { id: 201, nombre: 'Luciano Ferreyra' },
    { id: 202, nombre: 'Mariana Ocampo' },
    { id: 203, nombre: 'Diego Salvatierra' },
    { id: 204, nombre: 'Sofía Benítez' },
    { id: 205, nombre: 'Ramiro Cáceres' },
    { id: 206, nombre: 'Valeria Ledesma' },
    { id: 207, nombre: 'Nicolás Aguirre' },
    { id: 208, nombre: 'Camila Sosa' },
    { id: 209, nombre: 'Federico Ibarra' },
    { id: 210, nombre: 'Alejandra Ponce' },
    { id: 211, nombre: 'Tomás Rivarola' },
    { id: 212, nombre: 'Julieta Maldonado' }
  ];

  /* ---------- Flota ficticia: 11 circulando, 11 detenidos y 4 sin reportar ---------- */
  /* kind: moving (en circulación), idle (detenido fresco) o stale (más de 1 h sin reportar) */

  const FLEET = [
    { id: 1001, name: 'Móvil 01', plate: 'DEMO-101', route: 'norteCentro', frac: 0.28, dir: 1, speed: 46, event: '92', kind: 'moving', ageSec: 6, op: 201, anexo: 'norte' },
    { id: 1002, name: 'Móvil 02', plate: 'DEMO-102', route: 'rosarioFunes', frac: 0.62, dir: -1, speed: 58, event: '92', kind: 'moving', ageSec: 5, op: 202, anexo: 'funes' },
    { id: 1003, name: 'Móvil 03', plate: 'DEMO-103', route: 'centroSur', frac: 0.35, dir: 1, speed: 38, event: '92', kind: 'moving', ageSec: 7, op: 203, anexo: 'taller' },
    { id: 1004, name: 'Móvil 04', plate: 'DEMO-104', route: 'rosarioRoldan', frac: 0.72, dir: 1, speed: 74, event: '92', kind: 'moving', ageSec: 4, op: 204, anexo: 'roldan' },
    { id: 1005, name: 'Móvil 05', plate: 'DEMO-105', route: 'oesteCentro', frac: 0.52, dir: -1, speed: 31, event: '92', kind: 'moving', ageSec: 8, op: 205, anexo: 'oeste' },
    { id: 1006, name: 'Móvil 06', plate: 'DEMO-106', route: 'rosarioPerez', frac: 0.44, dir: 1, speed: 42, event: '93', kind: 'moving', ageSec: 6, op: 206, anexo: 'perez' },
    { id: 1007, name: 'Móvil 07', plate: 'DEMO-107', route: 'interurbana', frac: 0.38, dir: 1, speed: 66, event: '92', kind: 'moving', ageSec: 5, op: 207, anexo: 'roldan' },
    { id: 1008, name: 'Móvil 08', plate: 'DEMO-108', route: 'costanera', frac: 0.55, dir: -1, speed: 27, event: '92', kind: 'moving', ageSec: 9, op: 208, anexo: 'norte' },
    { id: 1009, name: 'Móvil 09', plate: 'DEMO-109', route: 'rosarioSur', frac: 0.68, dir: 1, speed: 52, event: 'A8', kind: 'moving', ageSec: 7, op: 209, anexo: 'sur' },
    { id: 1010, name: 'Móvil 10', plate: 'DEMO-110', route: 'norteRoldan', frac: 0.25, dir: -1, speed: 71, event: '92', kind: 'moving', ageSec: 4, op: 210, anexo: 'baigorria' },
    { id: 1011, name: 'Móvil 11', plate: 'DEMO-111', route: 'surOeste', frac: 0.82, dir: 1, speed: 22, event: '92', kind: 'moving', ageSec: 6, op: 211, anexo: 'sur' },

    { id: 1012, name: 'Móvil 12', plate: 'DEMO-112', route: 'costanera', frac: 0.45, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 3.5, approachSpeed: 30, op: 212, anexo: 'norte' },
    { id: 1013, name: 'Móvil 13', plate: 'DEMO-113', route: 'centroSur', frac: 0.22, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 7, approachSpeed: 34, op: 201, anexo: 'taller' },
    { id: 1014, name: 'Móvil 14', plate: 'DEMO-114', route: 'oesteCentro', frac: 0.08, dir: -1, speed: 0, event: '81', kind: 'idle', ageMin: 12, approachSpeed: 36, op: 202, anexo: 'oeste' },
    { id: 1015, name: 'Móvil 15', plate: 'DEMO-115', route: 'rosarioFunes', frac: 0.90, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 9, approachSpeed: 32, op: 203, anexo: 'funes' },
    { id: 1016, name: 'Móvil 16', plate: 'DEMO-116', route: 'rosarioRoldan', frac: 0.92, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 5, approachSpeed: 38, op: 0, anexo: 'roldan' },
    { id: 1017, name: 'Móvil 17', plate: 'DEMO-117', route: 'rosarioPerez', frac: 0.92, dir: 1, speed: 0, event: '94', kind: 'idle', ageMin: 18, approachSpeed: 35, op: 205, anexo: 'perez' },
    { id: 1018, name: 'Móvil 18', plate: 'DEMO-118', route: 'norteCentro', frac: 0.10, dir: 1, speed: 0, event: '94', kind: 'idle', ageMin: 22, approachSpeed: 33, op: 206, anexo: 'baigorria' },
    { id: 1019, name: 'Móvil 19', plate: 'DEMO-119', route: 'rosarioSur', frac: 0.80, dir: 1, speed: 0, event: '94', kind: 'idle', ageMin: 34, approachSpeed: 37, op: 207, anexo: 'sur' },
    { id: 1020, name: 'Móvil 20', plate: 'DEMO-120', route: 'interurbana', frac: 0.52, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 28, approachSpeed: 31, op: 0, anexo: 'roldan' },
    { id: 1021, name: 'Móvil 21', plate: 'DEMO-121', route: 'surOeste', frac: 0.10, dir: 1, speed: 0, event: '81', kind: 'idle', ageMin: 41, approachSpeed: 34, op: 208, anexo: 'sur' },
    { id: 1022, name: 'Móvil 22', plate: 'DEMO-122', route: 'norteRoldan', frac: 0.55, dir: 1, speed: 0, event: '9A', kind: 'idle', ageMin: 48, approachSpeed: 29, op: 209, anexo: 'roldan' },

    { id: 1023, name: 'Móvil 23', plate: 'DEMO-123', route: 'costanera', frac: 0.86, dir: 1, speed: 0, event: '9A', kind: 'stale', ageMin: 192, approachSpeed: 32, op: 210, anexo: 'baigorria' },
    { id: 1024, name: 'Móvil 24', plate: 'DEMO-124', route: 'rosarioPerez', frac: 0.86, dir: 1, speed: 0, event: '84', kind: 'stale', ageMin: 320, approachSpeed: 35, op: 0, anexo: 'perez', missingCoords: true },
    { id: 1025, name: 'Móvil 25', plate: 'DEMO-125', route: 'rosarioFunes', frac: 0.96, dir: 1, speed: 0, event: '84', kind: 'stale', ageMin: 425, approachSpeed: 33, op: 211, anexo: 'funes' },
    { id: 1026, name: 'Móvil 26', plate: 'DEMO-126', route: 'interurbana', frac: 0.18, dir: 1, speed: 0, event: 'B8', kind: 'stale', ageMin: 130, approachSpeed: 36, op: 212, anexo: 'roldan' }
  ];

  /* ---------- Utilidades de fecha (hora local de pared, sin zona) ---------- */

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function dateToWallMs(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds());
  }

  function wallNow() {
    return dateToWallMs(new Date());
  }

  function formatWall(wallMs) {
    const d = new Date(wallMs);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
  }

  function parseWallInput(value) {
    if (value === null || value === undefined || value === '') return null;
    const text = String(value).trim();
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (match) {
      if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(text)) {
        const epoch = Date.parse(text);
        return Number.isNaN(epoch) ? null : dateToWallMs(new Date(epoch));
      }
      return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] || 0));
    }
    const epoch = Date.parse(text);
    return Number.isNaN(epoch) ? null : dateToWallMs(new Date(epoch));
  }

  /* ---------- Geometría de los recorridos ---------- */

  function haversineKm(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function bearingDegrees(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const dLon = toRad(b[1] - a[1]);
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return (Math.atan2(y, x) * 180) / Math.PI;
  }

  function buildGeo(corridor) {
    const segments = [];
    let total = 0;
    for (let i = 0; i < corridor.length - 1; i += 1) {
      const a = corridor[i];
      const b = corridor[i + 1];
      const len = haversineKm(a, b);
      segments.push({ a, b, len, start: total });
      total += len;
    }
    return { points: corridor, segments, total };
  }

  function pointAtDistance(geo, distance) {
    const s = Math.max(0, Math.min(geo.total, distance));
    let segment = geo.segments[geo.segments.length - 1];
    for (const candidate of geo.segments) {
      if (s <= candidate.start + candidate.len) { segment = candidate; break; }
    }
    const t = segment.len > 0 ? (s - segment.start) / segment.len : 0;
    return [
      segment.a[0] + (segment.b[0] - segment.a[0]) * t,
      segment.a[1] + (segment.b[1] - segment.a[1]) * t
    ];
  }

  function pingPong(distance, length) {
    if (length <= 0) return 0;
    const period = length * 2;
    const x = ((distance % period) + period) % period;
    return x <= length ? x : period - x;
  }

  function round6(value) {
    return Math.round(value * 1e6) / 1e6;
  }

  const GEOS = {};
  for (const [key, corridor] of Object.entries(CORRIDORS)) GEOS[key] = buildGeo(corridor);

  for (const vehicle of FLEET) {
    const geo = GEOS[vehicle.route];
    vehicle.geo = geo;
    vehicle.s0 = geo.total * vehicle.frac;
    vehicle.cpuID = `DEMO-CPU-${vehicle.id}`;
    vehicle.operator = OPERATORS.find((operator) => operator.id === vehicle.op) || null;
    vehicle.key = vehicle.operator ? `LL-DEMO-${vehicle.id - 900}` : null;
  }

  /* ---------- Estado simulado de cada móvil en un instante ---------- */

  function parkWall(vehicle, now) {
    return now - (vehicle.ageMin || 0) * MINUTE;
  }

  function reportWall(vehicle, now) {
    if (vehicle.kind === 'moving') return now - (vehicle.ageSec || 5) * 1000;
    return parkWall(vehicle, now);
  }

  function stateAt(vehicle, timeWall, now) {
    if (vehicle.kind === 'moving') {
      const dtMin = (timeWall - PAGE_REF_WALL) / MINUTE;
      const distance = vehicle.s0 + vehicle.dir * vehicle.speed * GEO_PROGRESS_FACTOR * (dtMin / 60);
      const point = pointAtDistance(vehicle.geo, pingPong(distance, vehicle.geo.total));
      return { lat: point[0], lon: point[1], speed: vehicle.speed, evento: vehicle.event };
    }
    const parkedAt = parkWall(vehicle, now);
    if (timeWall >= parkedAt) {
      const point = pointAtDistance(vehicle.geo, vehicle.s0);
      return { lat: point[0], lon: point[1], speed: 0, evento: vehicle.event };
    }
    const approachSpeed = vehicle.approachSpeed || 32;
    const backMin = (parkedAt - timeWall) / MINUTE;
    // Antes de estacionar, el móvil viene desde un extremo del corredor y espera allí.
    const distance = Math.max(0, Math.min(vehicle.geo.total,
      vehicle.s0 - vehicle.dir * approachSpeed * GEO_PROGRESS_FACTOR * (backMin / 60)));
    const point = pointAtDistance(vehicle.geo, distance);
    return { lat: point[0], lon: point[1], speed: approachSpeed, evento: '92' };
  }

  function headingAt(vehicle, timeWall, now) {
    let from;
    let to;
    if (vehicle.kind === 'moving') {
      from = stateAt(vehicle, timeWall - 20000, now);
      to = stateAt(vehicle, timeWall, now);
    } else {
      from = stateAt(vehicle, parkWall(vehicle, now) - 45000, now);
      const point = pointAtDistance(vehicle.geo, vehicle.s0);
      to = { lat: point[0], lon: point[1] };
    }
    const degrees = bearingDegrees([from.lat, from.lon], [to.lat, to.lon]);
    if (!Number.isFinite(degrees)) return 0;
    return Math.round((degrees + 360) % 360);
  }

  /* ---------- Respuesta de última posición ---------- */

  function buildLatestPayload() {
    const now = wallNow();
    const vehicles = FLEET.map((vehicle) => {
      const reportedAt = reportWall(vehicle, now);
      const state = stateAt(vehicle, reportedAt, now);
      const anexo = ANEXOS[vehicle.anexo];
      const hasLocation = !vehicle.missingCoords;
      return {
        cpuID: vehicle.cpuID,
        vehiculoId: vehicle.id,
        vehiculo: vehicle.name,
        fechaHora: formatWall(reportedAt),
        latitud: hasLocation ? round6(state.lat) : null,
        longitud: hasLocation ? round6(state.lon) : null,
        evento: state.evento,
        velocidad: Math.round(state.speed),
        direccion: headingAt(vehicle, reportedAt, now),
        contacto: vehicle.kind === 'moving' ? 1 : 0,
        ralenti: 0,
        operadorId: vehicle.operator ? vehicle.operator.id : null,
        operadorNombre: vehicle.operator ? vehicle.operator.nombre : null,
        llaveOperador: vehicle.key,
        anexoEntidadId: anexo.id,
        anexoNombre: anexo.nombre,
        anexoTipoNombre: anexo.tipo,
        // Campos extra solo para búsqueda y exportación de la demo.
        patente: vehicle.plate,
        operador: vehicle.operator ? vehicle.operator.nombre : null
      };
    });
    return {
      consultadoEn: new Date().toISOString(),
      total: vehicles.length,
      vehiculos: vehicles
    };
  }

  /* ---------- Respuesta de histórico / trayectoria ---------- */

  function buildPointsPayload(body) {
    const vehicleId = Number(body && (body.vehiculoId !== undefined ? body.vehiculoId : body.vehiculoID));
    const vehicle = FLEET.find((item) => item.id === vehicleId);
    if (!vehicle) return { consultadoEn: new Date().toISOString(), total: 0, puntos: [] };

    const now = wallNow();
    const fromMs = parseWallInput(body && body.fechaDesde);
    const toMs = parseWallInput(body && body.fechaHasta);
    const lastMs = reportWall(vehicle, now);
    if (fromMs === null || toMs === null || toMs < fromMs) {
      return { consultadoEn: new Date().toISOString(), total: 0, puntos: [] };
    }

    const endMs = Math.min(toMs, lastMs);
    if (endMs < fromMs) {
      return { consultadoEn: new Date().toISOString(), total: 0, puntos: [] };
    }

    const span = endMs - fromMs;
    const segments = span > 0 ? Math.min(240, Math.max(1, Math.ceil(span / 30000))) : 0;
    const points = [];
    let previousHeading = headingAt(vehicle, endMs, now);

    for (let index = 0; index <= segments; index += 1) {
      const timeWall = segments === 0 ? fromMs : Math.round(fromMs + (span * index) / segments);
      const state = stateAt(vehicle, timeWall, now);
      const stamp = formatWall(timeWall);
      let direction = previousHeading;
      if (index > 0) {
        const prev = points[index - 1];
        const delta = haversineKm([prev.latitud, prev.longitud], [state.lat, state.lon]);
        if (delta > 0.005) {
          const heading = bearingDegrees([prev.latitud, prev.longitud], [state.lat, state.lon]);
          if (Number.isFinite(heading)) direction = Math.round((heading + 360) % 360);
        }
      }
      previousHeading = direction;
      points.push({
        id: index + 1,
        cpuID: vehicle.cpuID,
        fechaHora: stamp,
        dtFechaHora: stamp,
        latitud: round6(state.lat),
        longitud: round6(state.lon),
        vehiculo: vehicle.name,
        vehiculoID: vehicle.id,
        velocidad: Math.round(state.speed),
        direccion: direction,
        evento: state.evento,
        eventoOriginal: state.evento,
        tipoOrigen: 1,
        numeroSecuenciaAVL: index + 1,
        operador: vehicle.operator ? vehicle.operator.nombre : null,
        operadorID: vehicle.operator ? vehicle.operator.id : null,
        llave: vehicle.key,
        identificadorVehiculo: vehicle.plate,
        anexoVehicular: ANEXOS[vehicle.anexo].nombre
      });
    }

    return {
      consultadoEn: new Date().toISOString(),
      total: points.length,
      puntos: points
    };
  }

  /* ---------- Interceptor de fetch ---------- */

  function jsonResponse(payload) {
    return Promise.resolve(new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    }));
  }

  function isDemoEndpoint(url, suffix) {
    const path = String(url.pathname || '').replace(/\/+$/, '');
    return path.endsWith(suffix);
  }

  window.fetch = function demoFetch(input, init) {
    try {
      const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input && input.url ? input.url : '';
      if (rawUrl) {
        const url = new URL(rawUrl, window.location.href);
        if (isDemoEndpoint(url, '/ultima-posicion')) {
          return jsonResponse(buildLatestPayload());
        }
        if (isDemoEndpoint(url, '/posiciones')) {
          const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          if (method === 'POST') {
            let body = {};
            if (init && typeof init.body === 'string') {
              try { body = JSON.parse(init.body); } catch { body = {}; }
            }
            return jsonResponse(buildPointsPayload(body));
          }
        }
      }
    } catch {
      // Ante cualquier URL inesperada se intenta el fetch original.
    }
    if (nativeFetch) return nativeFetch(input, init);
    return Promise.reject(new TypeError('fetch no está disponible'));
  };
})();
