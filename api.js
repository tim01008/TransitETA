import { LRT_STATIONS } from './data/lrtStations.js';

const TIMEOUT_MS = 9000;

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function calcMinutes(isoString) {
  if (!isoString) return null;
  const target = new Date(isoString).getTime();
  if (Number.isNaN(target)) return null;
  const diffMs = target - Date.now();
  return Math.max(0, Math.round(diffMs / 60000));
}

export function formatMinutes(mins) {
  if (mins === null || mins === undefined) return '—';
  if (mins <= 0) return '即將到達';
  return `${mins} 分鐘`;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// ===== Individual Operator Fetchers =====

async function fetchKmbEta(routeCfg) {
  const targetRoutes = routeCfg.routes || [routeCfg.route];
  const isMerged = targetRoutes.length > 1;
  const allEtas = [];
  let fallbackRmk = '';

  await Promise.all(
    targetRoutes.map(async (rno) => {
      try {
        const url = `https://data.etabus.gov.hk/v1/transport/kmb/eta/${routeCfg.stopId}/${rno}/${routeCfg.serviceType || '1'}`;
        const json = await fetchJson(url);
        for (const d of json.data || []) {
          if (routeCfg.dir && d.dir !== routeCfg.dir) continue;
          if (d.eta) {
            const mins = calcMinutes(d.eta);
            allEtas.push({
              mins,
              text: formatMinutes(mins),
              trainRoute: isMerged ? rno : '',
              remark: d.rmk_tc || ''
            });
          } else if (!fallbackRmk && d.rmk_tc) {
            fallbackRmk = d.rmk_tc;
          }
        }
      } catch {}
    })
  );

  allEtas.sort((a, b) => (a.mins ?? 999) - (b.mins ?? 999));
  if (allEtas.length === 0) {
    return { etas: [], message: fallbackRmk || '暫無班次資料' };
  }
  return { etas: allEtas.slice(0, 3) };
}

async function fetchCtbEta(routeCfg) {
  const targetRoutes = routeCfg.routes || [routeCfg.route];
  const isMerged = targetRoutes.length > 1;
  const allEtas = [];
  let fallbackRmk = '';

  await Promise.all(
    targetRoutes.map(async (rno) => {
      try {
        const url = `https://rt.data.gov.hk/v2/transport/citybus/eta/CTB/${routeCfg.stopId}/${rno}`;
        const json = await fetchJson(url);
        for (const d of json.data || []) {
          if (routeCfg.dir && d.dir !== routeCfg.dir) continue;
          if (d.eta) {
            const mins = calcMinutes(d.eta);
            allEtas.push({
              mins,
              text: formatMinutes(mins),
              trainRoute: isMerged ? rno : '',
              remark: d.rmk_tc || ''
            });
          } else if (!fallbackRmk && d.rmk_tc) {
            fallbackRmk = d.rmk_tc;
          }
        }
      } catch {}
    })
  );

  allEtas.sort((a, b) => (a.mins ?? 999) - (b.mins ?? 999));
  if (allEtas.length === 0) {
    return { etas: [], message: fallbackRmk || '現時非服務時間／暫無班次' };
  }
  return { etas: allEtas.slice(0, 3) };
}

async function fetchLrtStationRaw(stationId) {
  const url = `https://rt.data.gov.hk/v1/transport/mtr/lrt/getSchedule?station_id=${stationId}`;
  return await fetchJson(url);
}

function parseLrtForRoute(raw, routeCfg) {
  if (!raw || raw.status !== 1) return { etas: [], message: '暫無輕鐵資料' };
  const targetRoutes = routeCfg.routes || [routeCfg.route];
  const isMergedPair = targetRoutes.length > 1;
  const matches = [];
  for (const plat of raw.platform_list || []) {
    for (const item of plat.route_list || []) {
      if (targetRoutes.includes(item.route_no)) {
        let text = item.time_ch || '';
        let mins = null;
        if (text === '-' || text === '即將抵達') {
          text = '即將到達';
          mins = 0;
        } else if (text === '正在離開') {
          mins = 0;
        } else {
          const m = text.match(/(\d+)/);
          if (m) mins = parseInt(m[1], 10);
        }
        matches.push({
          mins,
          text: text || '—',
          trainRoute: isMergedPair ? item.route_no : '',
          remark: `${plat.platform_id}號月台 · ${item.train_length || 1}卡`
        });
      }
    }
  }
  matches.sort((a, b) => (a.mins ?? 999) - (b.mins ?? 999));
  if (matches.length === 0) return { etas: [], message: '暫無班次' };
  return { etas: matches.slice(0, 3) };
}

async function fetchMtrBusRouteRaw(routeNo) {
  const url = 'https://rt.data.gov.hk/v1/transport/mtr/bus/getSchedule';
  return await fetchJson(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language: 'zh', routeName: routeNo })
  });
}

function parseMtrBusForStop(raw, stopId) {
  if (!raw || !raw.busStop) return { etas: [], message: '暫無班次資料' };
  const stop = raw.busStop.find((s) => s.busStopId === stopId);
  if (!stop || !stop.bus || stop.bus.length === 0) {
    return { etas: [], message: raw.routeStatusRemarkTitle || '暫無班次' };
  }
  const etas = stop.bus.slice(0, 3).map((b) => {
    const secStr = b.departureTimeInSecond || b.arrivalTimeInSecond;
    const secs = secStr ? parseInt(secStr, 10) : null;
    const mins = secs !== null && !Number.isNaN(secs) ? Math.max(0, Math.round(secs / 60)) : null;
    const text = b.departureTimeText || b.arrivalTimeText || formatMinutes(mins);
    return {
      mins,
      text: text === '即將離開' || text === '即將到達' ? text : formatMinutes(mins),
      remark: b.busRemark || (b.isScheduled === '1' ? '預定班次' : '')
    };
  });
  return { etas };
}

async function fetchGmbEta(routeCfg) {
  const targets = routeCfg.gmbTargets || [
    { route: routeCfg.route, routeId: routeCfg.routeId, routeSeq: routeCfg.routeSeq, stopSeq: routeCfg.stopSeq }
  ];
  const isMerged = targets.length > 1;
  const allEtas = [];
  let fallbackDesc = '';

  await Promise.all(
    targets.map(async (t) => {
      try {
        const url = `https://data.etagmb.gov.hk/eta/route-stop/${t.routeId}/${t.routeSeq}/${t.stopSeq}`;
        const json = await fetchJson(url);
        const etaList = json.data?.eta || [];
        if (etaList.length === 0 && !fallbackDesc && json.data?.description_tc) {
          fallbackDesc = json.data.description_tc;
        }
        for (const e of etaList) {
          allEtas.push({
            mins: e.diff,
            text: formatMinutes(e.diff),
            trainRoute: isMerged ? t.route : '',
            remark: e.remarks_tc || ''
          });
        }
      } catch {}
    })
  );

  allEtas.sort((a, b) => (a.mins ?? 999) - (b.mins ?? 999));
  if (allEtas.length === 0) {
    return { etas: [], message: fallbackDesc || '現時暫無班次' };
  }
  return { etas: allEtas.slice(0, 3) };
}

function calcFerryEta(routeCfg) {
  const now = new Date();
  const isWeekend = now.getDay() === 0 || now.getDay() === 6;
  const times = isWeekend ? routeCfg.timetable.weekend : routeCfg.timetable.weekday;
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const upcoming = [];
  for (const t of times) {
    const [hh, mm] = t.split(':').map(Number);
    const total = hh * 60 + mm;
    if (total >= nowMins) {
      const diff = total - nowMins;
      upcoming.push({
        mins: diff,
        text: diff <= 60 ? `${diff} 分鐘` : t,
        remark: `${t} 開出`
      });
    }
    if (upcoming.length >= 3) break;
  }

  if (upcoming.length === 0) {
    return {
      etas: [],
      message: `今日尾班船已開（明日首班 ${times[0]}）`
    };
  }
  return { etas: upcoming };
}

// ===== Batch Fetch for Home Routes =====

export async function fetchHomeEtas(routes) {
  const results = {};

  // Deduplicate LRT station calls & MTR Bus route calls
  const lrtCache = new Map();
  const mtrBusCache = new Map();

  const lrtStations = [...new Set(routes.filter((r) => r.operator === 'LRT').map((r) => r.stationId))];
  const mtrBusRoutes = [...new Set(routes.filter((r) => r.operator === 'MTRBUS').map((r) => r.route))];

  await Promise.all([
    ...lrtStations.map(async (sid) => {
      try {
        lrtCache.set(sid, await fetchLrtStationRaw(sid));
      } catch {
        lrtCache.set(sid, null);
      }
    }),
    ...mtrBusRoutes.map(async (rno) => {
      try {
        mtrBusCache.set(rno, await fetchMtrBusRouteRaw(rno));
      } catch {
        mtrBusCache.set(rno, null);
      }
    })
  ]);

  await Promise.all(
    routes.map(async (r) => {
      try {
        if (r.operator === 'KMB' || r.operator === 'LWB') {
          results[r.id] = await fetchKmbEta(r);
        } else if (r.operator === 'CTB') {
          results[r.id] = await fetchCtbEta(r);
        } else if (r.operator === 'LRT') {
          results[r.id] = parseLrtForRoute(lrtCache.get(r.stationId), r);
        } else if (r.operator === 'MTRBUS') {
          results[r.id] = parseMtrBusForStop(mtrBusCache.get(r.route), r.stopId);
        } else if (r.operator === 'GMB') {
          results[r.id] = await fetchGmbEta(r);
        } else if (r.operator === 'FERRY') {
          results[r.id] = calcFerryEta(r);
        }
      } catch (err) {
        results[r.id] = { etas: [], message: '載入失敗，請重試', error: true };
      }
    })
  );

  return results;
}

// ===== Nearby GPS Discovery =====

let cachedKmbStops = null;

async function getAllKmbStops() {
  if (cachedKmbStops) return cachedKmbStops;
  try {
    const saved = sessionStorage.getItem('kmb_stops_cache_v1');
    if (saved) {
      cachedKmbStops = JSON.parse(saved);
      return cachedKmbStops;
    }
  } catch {}

  const json = await fetchJson('https://data.etabus.gov.hk/v1/transport/kmb/stop');
  cachedKmbStops = (json.data || []).map((s) => ({
    stop: s.stop,
    name: s.name_tc,
    lat: parseFloat(s.lat),
    lng: parseFloat(s.long)
  }));
  try {
    sessionStorage.setItem('kmb_stops_cache_v1', JSON.stringify(cachedKmbStops));
  } catch {}
  return cachedKmbStops;
}

function directionPriority(dest, dir) {
  // 0: 直達屯門碼頭／海翠／悅湖／美樂／龍門居（最優先）
  if (/屯門碼頭|海翠|邁亞美|美樂|龍門居|悅湖|蝴蝶|湖景/.test(dest || '')) return 0;
  // 1: 返屯門方向（三聖／友愛／屯門市中心／屯門站／屯門公路轉車站）
  if (/三聖|友愛|兆麟|屯門市中心|屯門站|屯門公路轉車站/.test(dest || '')) return 1;
  // 2: 一般回程
  if (dir === 'I') return 2;
  return 3;
}

// 屯門碼頭／海翠一帶完整雙向交通站點（對齊屋企清單，1000m 內自動顯示並支援來回切換；已剔除單程 962A）
const NEARBY_EXTRA_STOPS = [
  // 九巴 59A (來回雙向，即使非服務時間亦保留雙向切換)
  { type: 'KMB_DIRECT', category: 'kmb', operator: 'KMB', operatorLabel: '九巴', route: '59A', dir: 'I', dest: '屯門碼頭', stopId: '722B3DD3D7BCFA21', stopName: '屯門碼頭（兆禧苑）', serviceType: '1', lat: 22.37312, lng: 113.96662 },
  { type: 'KMB_DIRECT', category: 'kmb', operator: 'KMB', operatorLabel: '九巴', route: '59A', dir: 'O', dest: '葵芳（葵翠邨）', stopId: '8D6792FF38584BE0', stopName: '屯門碼頭總站', serviceType: '1', lat: 22.37271, lng: 113.96666 },

  // 港鐵巴士 506 & K52 (來回雙向)
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: '506', dir: 'I', dest: '屯門碼頭', stopId: '506-D130', stopName: '海翠花園', lat: 22.37319, lng: 113.96605 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: '506', dir: 'O', dest: '兆麟（經屯門站）', stopId: '506-U010', stopName: '屯門碼頭總站', lat: 22.37259, lng: 113.96699 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K52', dir: 'I', dest: '悅湖山莊（經海翠花園）', stopId: 'K52-nD280', stopName: '海翠花園', lat: 22.37324, lng: 113.96596 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K52', dir: 'O', dest: '龍鼓灘（經屯門市中心）', stopId: 'K52-nU030', stopName: '屯門碼頭（湖翠路）', lat: 22.37280, lng: 113.96739 },

  // 港鐵巴士 K54 / K54A (屯門市中心、兆康站、菁田邨附近 GPS 自動顯示)
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K54', dir: 'O', dest: '菁田邨 / 和田邨', stopId: 'K54-U070', stopName: '屯門市中心', lat: 22.39139, lng: 113.97547 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K54', dir: 'O', dest: '菁田邨 / 和田邨', stopId: 'K54-D030', stopName: '港鐵兆康站（北）', lat: 22.41357, lng: 113.97910 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K54', dir: 'I', dest: '兆康 / 屯門市中心', stopId: 'K54-U020', stopName: '菁田邨', lat: 22.41229, lng: 113.97058 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K54A', dir: 'O', dest: '菁田邨 / 和田邨', stopId: 'K54A-D010', stopName: '港鐵兆康站（北）', lat: 22.41340, lng: 113.97902 },
  { type: 'MTRBUS', category: 'mtrbus', operator: 'MTRBUS', operatorLabel: '港鐵巴士', route: 'K54A', dir: 'I', dest: '港鐵兆康站（北）', stopId: 'K54A-U020', stopName: '菁田邨', lat: 22.41229, lng: 113.97058 },

  // 城巴 B3/NB3、962/X 合併 (全部來回雙向；962A 屬單程已刪除)
  { type: 'CTB', category: 'ctb_lwb', operator: 'CTB', operatorLabel: '城巴', route: 'B3/NB3', routes: ['B3', 'NB3'], dir: 'I', dest: '屯門碼頭', stopId: '003221', stopName: '兆禧苑（湖翠路）', lat: 22.37322, lng: 113.96604 },
  { type: 'CTB', category: 'ctb_lwb', operator: 'CTB', operatorLabel: '城巴', route: 'B3/NB3', routes: ['B3', 'NB3'], dir: 'O', dest: '深圳灣口岸', stopId: '003194', stopName: '屯門碼頭總站', lat: 22.37259, lng: 113.96709 },
  { type: 'CTB', category: 'ctb_lwb', operator: 'CTB', operatorLabel: '城巴', route: '962/X', routes: ['962', '962X'], dir: 'I', dest: '龍門居（經湖景／美樂）', stopId: '002013', stopName: '湖景邨湖翠樓（湖景路）', lat: 22.37561, lng: 113.96613 },
  { type: 'CTB', category: 'ctb_lwb', operator: 'CTB', operatorLabel: '城巴', route: '962/X', routes: ['962', '962X'], dir: 'O', dest: '銅鑼灣（摩頓台）', stopId: '002008', stopName: '蝴蝶邨蝶心樓（湖翠路）', lat: 22.37434, lng: 113.96201 },

  // 龍運 E33/P 合併 / E36C (全部來回雙向)
  { type: 'KMB_DIRECT', category: 'ctb_lwb', operator: 'LWB', operatorLabel: '龍運', route: 'E33/P', routes: ['E33', 'E33P'], dir: 'I', dest: '屯門市中心 / 兆康', stopId: 'B651E2A39CD4CC05', stopName: '蝴蝶灣', serviceType: '1', lat: 22.37565, lng: 113.95923 },
  { type: 'KMB_DIRECT', category: 'ctb_lwb', operator: 'LWB', operatorLabel: '龍運', route: 'E33/P', routes: ['E33', 'E33P'], dir: 'O', dest: '機場（地面運輸中心）', stopId: '0221966C1116C4EC', stopName: '蝴蝶灣', serviceType: '1', lat: 22.37520, lng: 113.95871 },
  { type: 'KMB_DIRECT', category: 'ctb_lwb', operator: 'LWB', operatorLabel: '龍運', route: 'E36C', dir: 'I', dest: '元朗（德業街）（經屯門）', stopId: 'B651E2A39CD4CC05', stopName: '蝴蝶灣', serviceType: '1', lat: 22.37565, lng: 113.95923 },
  { type: 'KMB_DIRECT', category: 'ctb_lwb', operator: 'LWB', operatorLabel: '龍運', route: 'E36C', dir: 'O', dest: '飛機維修區', stopId: '5C1FB04FF191337B', stopName: '屯門碼頭（兆禧苑）', serviceType: '1', lat: 22.37312, lng: 113.96662 },

  // 綠色專線小巴 44 / 44B1+N44B 合併 (全部來回雙向)
  { type: 'GMB', category: 'gmb', operator: 'GMB', operatorLabel: '專線小巴', route: '44', dir: 'I', dest: '屯門碼頭', routeId: 2003966, routeSeq: 2, stopSeq: 13, stopName: '兆禧苑停車場外（湖翠路）', lat: 22.3732, lng: 113.9661 },
  { type: 'GMB', category: 'gmb', operator: 'GMB', operatorLabel: '專線小巴', route: '44', dir: 'O', dest: '上水站', routeId: 2003966, routeSeq: 1, stopSeq: 3, stopName: '海翠花園第2座外（湖翠路）', lat: 22.3728, lng: 113.9667 },
  {
    type: 'GMB', category: 'gmb', operator: 'GMB', operatorLabel: '專線小巴', route: '44B1/N', dir: 'I', dest: '屯門碼頭',
    gmbTargets: [
      { route: '44B1', routeId: 2004197, routeSeq: 1, stopSeq: 13 },
      { route: 'N44B', routeId: 2004165, routeSeq: 1, stopSeq: 26 }
    ],
    stopName: '兆禧苑停車場外（湖翠路）', lat: 22.3732, lng: 113.9661
  },
  {
    type: 'GMB', category: 'gmb', operator: 'GMB', operatorLabel: '專線小巴', route: '44B1/N', dir: 'O', dest: '落馬洲／皇崗口岸',
    gmbTargets: [
      { route: '44B1', routeId: 2004197, routeSeq: 2, stopSeq: 3 },
      { route: 'N44B', routeId: 2004165, routeSeq: 2, stopSeq: 3 }
    ],
    stopName: '海翠花園第2座外（湖翠路）', lat: 22.3728, lng: 113.9667
  },

  // 富裕小輪 渡輪 (來回雙向參考船期)
  {
    type: 'FERRY',
    category: 'ferry',
    operator: 'FERRY',
    operatorLabel: '富裕小輪',
    route: '渡輪',
    dir: 'I',
    dest: '屯門碼頭（由東涌開出）',
    stopName: '東涌發展碼頭',
    lat: 22.3719,
    lng: 113.9666,
    timetable: {
      weekday: ['07:30', '09:30', '11:30', '13:30', '15:30', '17:30', '19:30', '21:30'],
      weekend: ['07:30', '08:30', '09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30', '21:30']
    }
  },
  {
    type: 'FERRY',
    category: 'ferry',
    operator: 'FERRY',
    operatorLabel: '富裕小輪',
    route: '渡輪',
    dir: 'O',
    dest: '東涌 ▸ 沙螺灣 ▸ 大澳',
    stopName: '屯門渡輪碼頭（東翼）',
    lat: 22.3719,
    lng: 113.9666,
    timetable: {
      weekday: ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'],
      weekend: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00']
    }
  }
];

function dedupeEtas(etas, maxCount = 2) {
  const sorted = etas.sort((a, b) => (a.mins ?? 999) - (b.mins ?? 999));
  const out = [];
  for (const item of sorted) {
    const prev = out[out.length - 1];
    if (!prev || prev.text !== item.text || (prev.trainRoute || '') !== (item.trainRoute || '')) {
      out.push(item);
    }
    if (out.length >= maxCount) break;
  }
  return out;
}

function normalizeLrtPair(routeNo, dest, isInbound) {
  if (routeNo === '614' || routeNo === '614P') {
    return {
      groupRoute: '614/P',
      dest: isInbound ? dest : '元朗 / 兆康',
      trainRoute: routeNo
    };
  }
  if (routeNo === '615' || routeNo === '615P') {
    return {
      groupRoute: '615/P',
      dest: isInbound ? dest : '元朗 / 兆康',
      trainRoute: routeNo
    };
  }
  return { groupRoute: routeNo, dest, trainRoute: '' };
}

export async function fetchNearbyStations(lat, lng, radiusMeters = 1000) {
  // Returns flat list of nearby routes, each grouping its available directions
  // with "向屯門碼頭／屯門南方向" prioritized as directions[0]
  const routeGroups = new Map();

  function addDirection(routeInfo, dirEntry) {
    const groupKey = `${routeInfo.operator}-${routeInfo.route}`;
    if (!routeGroups.has(groupKey)) {
      routeGroups.set(groupKey, {
        id: groupKey,
        category: routeInfo.category,
        operator: routeInfo.operator,
        operatorLabel: routeInfo.operatorLabel,
        route: routeInfo.route,
        minDistance: dirEntry.distance,
        dirMap: new Map()
      });
    }
    const group = routeGroups.get(groupKey);
    group.minDistance = Math.min(group.minDistance, dirEntry.distance);

    const dirKey = `${dirEntry.dir}-${dirEntry.dest}`;
    if (!group.dirMap.has(dirKey)) {
      group.dirMap.set(dirKey, {
        dir: dirEntry.dir,
        dest: dirEntry.dest,
        stopName: dirEntry.stopName,
        distance: dirEntry.distance,
        etas: [...(dirEntry.etas || [])],
        message: dirEntry.message || ''
      });
    } else {
      const existing = group.dirMap.get(dirKey);
      if (dirEntry.distance < existing.distance) {
        existing.distance = dirEntry.distance;
        existing.stopName = dirEntry.stopName;
      }
      existing.etas.push(...(dirEntry.etas || []));
      if (!existing.message && dirEntry.message) existing.message = dirEntry.message;
    }
  }

  // 1. Nearby Light Rail stations (up to 4 within 1000m)
  const nearLrt = LRT_STATIONS.map((s) => ({
    ...s,
    distance: haversineMeters(lat, lng, s.lat, s.lng)
  }))
    .filter((s) => s.distance <= radiusMeters)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 4);

  // 2. Nearby KMB/LWB stops (up to 26 within 1000m)
  let nearKmb = [];
  try {
    const allKmb = await getAllKmbStops();
    nearKmb = allKmb
      .map((s) => ({
        ...s,
        distance: haversineMeters(lat, lng, s.lat, s.lng)
      }))
      .filter((s) => s.distance <= radiusMeters)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 26);
  } catch (e) {
    console.warn('KMB stop list load error:', e);
  }

  // 3. Nearby MTR Bus, Citybus, GMB, E33, Ferry within 1000m
  const nearExtra = NEARBY_EXTRA_STOPS.map((s) => ({
    ...s,
    distance: haversineMeters(lat, lng, s.lat, s.lng)
  })).filter((s) => s.distance <= radiusMeters);

  const lrtPromises = nearLrt.map(async (st) => {
    try {
      const raw = await fetchLrtStationRaw(st.id);
      const perRouteDir = new Map();
      for (const plat of raw.platform_list || []) {
        for (const item of plat.route_list || []) {
          if (!item.route_no) continue;
          const isInbound = /屯門碼頭|三聖|友愛/.test(item.dest_ch || '');
          const dir = isInbound ? 'I' : 'O';
          const norm = normalizeLrtPair(item.route_no, item.dest_ch, isInbound);
          const key = `${norm.groupRoute}-${dir}-${norm.dest}`;
          if (!perRouteDir.has(key)) {
            perRouteDir.set(key, {
              route: norm.groupRoute,
              dest: norm.dest,
              dir,
              etas: []
            });
          }
          let text = item.time_ch || '';
          let mins = null;
          if (text === '-' || text === '即將抵達') {
            text = '即將到達';
            mins = 0;
          } else {
            const m = text.match(/(\d+)/);
            if (m) mins = parseInt(m[1], 10);
          }
          perRouteDir.get(key).etas.push({
            mins,
            text,
            trainRoute: norm.trainRoute,
            remark: `${plat.platform_id}號月台`
          });
        }
      }
      for (const entry of perRouteDir.values()) {
        addDirection(
          { category: 'lrt', operator: 'LRT', operatorLabel: '輕鐵', route: entry.route },
          {
            dir: entry.dir,
            dest: entry.dest,
            stopName: `輕鐵 ${st.name}站`,
            distance: st.distance,
            etas: entry.etas
          }
        );
      }
    } catch {}
  });

  const kmbPromises = nearKmb.map(async (st) => {
    try {
      const json = await fetchJson(`https://data.etabus.gov.hk/v1/transport/kmb/stop-eta/${st.stop}`);
      const perRouteDir = new Map();
      for (const d of json.data || []) {
        if (!d.eta || d.service_type !== 1) continue;
        const dir = d.dir === 'I' ? 'I' : 'O';
        let groupRoute = d.route;
        let normDest = d.dest_tc;
        let trainRoute = '';
        if (d.route === 'E33' || d.route === 'E33P') {
          groupRoute = 'E33/P';
          normDest = dir === 'I' ? '屯門市中心 / 兆康' : '機場（地面運輸中心）';
          trainRoute = d.route;
        } else if (d.route === '259D' || d.route === '259X') {
          groupRoute = '259D/X';
          normDest = /屯門|龍門居/.test(d.dest_tc || '') ? d.dest_tc : '鯉魚門邨 / 觀塘碼頭';
          trainRoute = d.route;
        }
        const key = `${groupRoute}-${dir}-${normDest}`;
        if (!perRouteDir.has(key)) {
          const isLwb = /^[AENS]3|^A4|^E4|^R/.test(d.route);
          perRouteDir.set(key, {
            category: isLwb ? 'ctb_lwb' : 'kmb',
            operator: isLwb ? 'LWB' : 'KMB',
            operatorLabel: isLwb ? '龍運' : '九巴',
            route: groupRoute,
            dest: normDest,
            dir,
            etas: []
          });
        }
        const mins = calcMinutes(d.eta);
        perRouteDir.get(key).etas.push({
          mins,
          text: formatMinutes(mins),
          trainRoute,
          remark: d.rmk_tc || ''
        });
      }
      for (const entry of perRouteDir.values()) {
        addDirection(entry, {
          dir: entry.dir,
          dest: entry.dest,
          stopName: st.name,
          distance: st.distance,
          etas: entry.etas
        });
      }
    } catch {}
  });

  // Extra MTR Bus (deduplicated), Citybus, GMB, KMB_DIRECT (E33), Ferry
  const mtrBusRoutes = [...new Set(nearExtra.filter((s) => s.type === 'MTRBUS').map((s) => s.route))];
  const mtrBusCache = new Map();
  const extraPromises = [
    ...mtrBusRoutes.map(async (rno) => {
      try {
        mtrBusCache.set(rno, await fetchMtrBusRouteRaw(rno));
      } catch {
        mtrBusCache.set(rno, null);
      }
    }),
    ...nearExtra
      .filter((s) => s.type === 'CTB')
      .map(async (st) => {
        try {
          const res = await fetchCtbEta(st);
          addDirection(st, {
            dir: st.dir,
            dest: st.dest,
            stopName: st.stopName,
            distance: st.distance,
            etas: res.etas || [],
            message: res.message || ''
          });
        } catch {}
      }),
    ...nearExtra
      .filter((s) => s.type === 'GMB')
      .map(async (st) => {
        try {
          const res = await fetchGmbEta(st);
          addDirection(st, {
            dir: st.dir,
            dest: st.dest,
            stopName: st.stopName,
            distance: st.distance,
            etas: res.etas || [],
            message: res.message || ''
          });
        } catch {}
      }),
    ...nearExtra
      .filter((s) => s.type === 'KMB_DIRECT')
      .map(async (st) => {
        try {
          const res = await fetchKmbEta(st);
          addDirection(st, {
            dir: st.dir,
            dest: st.dest,
            stopName: st.stopName,
            distance: st.distance,
            etas: res.etas || [],
            message: res.message || ''
          });
        } catch {}
      })
  ];

  await Promise.all([...lrtPromises, ...kmbPromises, ...extraPromises]);

  for (const st of nearExtra.filter((s) => s.type === 'MTRBUS')) {
    const parsed = parseMtrBusForStop(mtrBusCache.get(st.route), st.stopId);
    addDirection(st, {
      dir: st.dir,
      dest: st.dest,
      stopName: st.stopName,
      distance: st.distance,
      etas: parsed.etas || [],
      message: parsed.message || ''
    });
  }

  for (const st of nearExtra.filter((s) => s.type === 'FERRY')) {
    const res = calcFerryEta(st);
    addDirection(st, {
      dir: st.dir,
      dest: st.dest,
      stopName: st.stopName,
      distance: st.distance,
      etas: res.etas || [],
      message: res.message || ''
    });
  }

  const result = [];
  for (const g of routeGroups.values()) {
    const maxEtas = g.route.includes('/') ? 3 : 2;
    const directions = [...g.dirMap.values()]
      .map((d) => ({ ...d, etas: dedupeEtas(d.etas, maxEtas) }))
      .sort((a, b) => {
        const pa = directionPriority(a.dest, a.dir);
        const pb = directionPriority(b.dest, b.dir);
        if (pa !== pb) return pa - pb;
        return a.distance - b.distance;
      });

    if (directions.length > 0) {
      result.push({
        id: g.id,
        category: g.category,
        operator: g.operator,
        operatorLabel: g.operatorLabel,
        route: g.route,
        minDistance: g.minDistance,
        directions
      });
    }
  }

  return result.sort((a, b) => a.minDistance - b.minDistance);
}
