// 屯門碼頭／海翠花園 預設所有屋企路線設定（全部使用香港官方 Open Data API 真實站點 ID）
export const HOME_COORDS = {
  lat: 22.3728,
  lng: 113.9668,
  label: '屯門碼頭 · 海翠花園'
};

export const CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'kmb', label: '九巴' },
  { id: 'ctb_lwb', label: '城巴／龍運' },
  { id: 'lrt', label: '輕鐵' },
  { id: 'mtrbus', label: '港鐵巴士' },
  { id: 'gmb', label: '專線小巴' },
  { id: 'ferry', label: '渡輪' }
];

export const HOME_ROUTES = [
  // ===== 1. 九巴 KMB (屯門碼頭總站) =====
  {
    id: 'kmb-59X',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '59X',
    dest: '旺角東站',
    stopName: '屯門碼頭總站',
    stopId: 'E8DB8EA844260912',
    dir: 'O',
    serviceType: '1',
    note: '全日 · 經屯門公路轉車站',
    defaultVisible: true
  },
  {
    id: 'kmb-59M',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '59M',
    dest: '荃灣站',
    stopName: '屯門碼頭總站',
    stopId: 'ED380ED65FFA508C',
    dir: 'O',
    serviceType: '1',
    note: '全日 · 經屯門公路轉車站',
    defaultVisible: true
  },
  {
    id: 'kmb-59A',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '59A',
    dest: '葵芳（葵翠邨）',
    stopName: '屯門碼頭總站',
    stopId: '8D6792FF38584BE0',
    dir: 'O',
    serviceType: '1',
    note: '只限星期一至五',
    defaultVisible: true
  },
  {
    id: 'kmb-259B',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '259B',
    dest: '尖沙咀（中間道）',
    stopName: '屯門碼頭總站',
    stopId: '2F332E8471F31F27',
    dir: 'O',
    serviceType: '1',
    note: '平日早上繁忙時間',
    defaultVisible: true
  },
  {
    id: 'kmb-N260',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: 'N260',
    dest: '美孚',
    stopName: '屯門碼頭總站',
    stopId: 'E3E171AEDE35ACDF',
    dir: 'O',
    serviceType: '1',
    note: '通宵巴士路線',
    defaultVisible: true
  },
  {
    id: 'kmb-259D',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '259D',
    dest: '鯉魚門邨（往東九龍）',
    stopName: '美樂花園（湖翠路）',
    stopId: '015AD88813C61900',
    dir: 'I',
    serviceType: '1',
    note: '鄰近車站 · 經黃大仙／觀塘',
    defaultVisible: true
  },
  {
    id: 'kmb-259X',
    category: 'kmb',
    operator: 'KMB',
    operatorLabel: '九巴',
    route: '259X',
    dest: '觀塘碼頭',
    stopName: '美樂花園（湖翠路）',
    stopId: '015AD88813C61900',
    dir: 'I',
    serviceType: '1',
    note: '鄰近車站 · 平日早繁特快',
    defaultVisible: true
  },

  // ===== 2. 城巴 Citybus & 龍運 LWB =====
  {
    id: 'ctb-B3',
    category: 'ctb_lwb',
    operator: 'CTB',
    operatorLabel: '城巴',
    route: 'B3',
    dest: '深圳灣口岸',
    stopName: '屯門碼頭總站',
    stopId: '003194',
    dir: 'O',
    note: '深西快線',
    defaultVisible: true
  },
  {
    id: 'ctb-NB3',
    category: 'ctb_lwb',
    operator: 'CTB',
    operatorLabel: '城巴',
    route: 'NB3',
    dest: '深圳灣口岸（通宵）',
    stopName: '屯門碼頭總站',
    stopId: '003194',
    dir: 'O',
    note: '指定通宵通關日子服務',
    defaultVisible: true
  },
  {
    id: 'lwb-A33',
    category: 'ctb_lwb',
    operator: 'LWB',
    operatorLabel: '龍運',
    route: 'A33',
    dest: '機場（地面運輸中心）',
    stopName: '屯門碼頭（兆禧苑）',
    stopId: '5C1FB04FF191337B',
    dir: 'O',
    serviceType: '1',
    note: '機場特快線',
    defaultVisible: true
  },
  {
    id: 'lwb-E33',
    category: 'ctb_lwb',
    operator: 'LWB',
    operatorLabel: '龍運',
    route: 'E33',
    dest: '機場（地面運輸中心）',
    stopName: '蝴蝶灣（鄰近站）',
    stopId: '0221966C1116C4EC',
    dir: 'O',
    serviceType: '1',
    note: '鄰近車站 · 經屯赤隧道',
    defaultVisible: true
  },
  {
    id: 'ctb-962',
    category: 'ctb_lwb',
    operator: 'CTB',
    operatorLabel: '城巴',
    route: '962',
    dest: '銅鑼灣（摩頓台）',
    stopName: '蝴蝶邨蝶心樓（湖翠路）',
    stopId: '002008',
    dir: 'O',
    note: '鄰近車站 · 平日早繁過海',
    defaultVisible: true
  },
  {
    id: 'ctb-962X',
    category: 'ctb_lwb',
    operator: 'CTB',
    operatorLabel: '城巴',
    route: '962X',
    dest: '銅鑼灣（摩頓台）',
    stopName: '蝴蝶邨蝶心樓（湖翠路）',
    stopId: '002008',
    dir: 'O',
    note: '鄰近車站 · 全日過海',
    defaultVisible: true
  },

  // ===== 3. 輕鐵 Light Rail (屯門碼頭總站 station_id = 1) =====
  {
    id: 'lrt-507',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '507',
    dest: '田景',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經兆禧、市中心、屯門站',
    defaultVisible: true
  },
  {
    id: 'lrt-610',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '610',
    dest: '元朗',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經美樂、大興、兆康',
    defaultVisible: true
  },
  {
    id: 'lrt-614',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '614',
    dest: '元朗',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經兆禧、景峰、兆康',
    defaultVisible: true
  },
  {
    id: 'lrt-614P',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '614P',
    dest: '兆康',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經兆禧、市中心、景峰',
    defaultVisible: true
  },
  {
    id: 'lrt-615',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '615',
    dest: '元朗',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經美樂、良景、兆康',
    defaultVisible: true
  },
  {
    id: 'lrt-615P',
    category: 'lrt',
    operator: 'LRT',
    operatorLabel: '輕鐵',
    route: '615P',
    dest: '兆康',
    stopName: '輕鐵屯門碼頭站',
    stationId: 1,
    note: '經美樂、青松、兆康',
    defaultVisible: true
  },

  // ===== 4. 港鐵巴士 MTR Bus =====
  {
    id: 'mtrbus-506',
    category: 'mtrbus',
    operator: 'MTRBUS',
    operatorLabel: '港鐵巴士',
    route: '506',
    dest: '兆麟（經屯門站／市中心）',
    stopName: '屯門碼頭總站',
    stopId: '506-U010',
    note: '循環線 · 轉乘港鐵免費',
    defaultVisible: true
  },
  {
    id: 'mtrbus-K52',
    category: 'mtrbus',
    operator: 'MTRBUS',
    operatorLabel: '港鐵巴士',
    route: 'K52',
    dest: '龍鼓灘（經屯門市中心／屯門站）',
    stopName: '屯門碼頭（湖翠路）',
    stopId: 'K52-nU030',
    note: '轉乘港鐵免費',
    defaultVisible: true
  },

  // ===== 5. 綠色專線小巴 GMB =====
  {
    id: 'gmb-44',
    category: 'gmb',
    operator: 'GMB',
    operatorLabel: '專線小巴',
    route: '44',
    dest: '上水站',
    stopName: '海翠花園第2座外（湖翠路）',
    routeId: 2003966,
    routeSeq: 1,
    stopSeq: 3,
    note: '經屯門市中心、紅橋',
    defaultVisible: true
  },
  {
    id: 'gmb-44B1',
    category: 'gmb',
    operator: 'GMB',
    operatorLabel: '專線小巴',
    route: '44B1',
    dest: '落馬洲／皇崗口岸',
    stopName: '海翠花園第2座外（湖翠路）',
    routeId: 2004197,
    routeSeq: 2,
    stopSeq: 3,
    note: '日間跨境小巴',
    defaultVisible: true
  },
  {
    id: 'gmb-N44B',
    category: 'gmb',
    operator: 'GMB',
    operatorLabel: '專線小巴',
    route: 'N44B',
    dest: '落馬洲／皇崗口岸（通宵）',
    stopName: '海翠花園第2座外（湖翠路）',
    routeId: 2004165,
    routeSeq: 2,
    stopSeq: 3,
    note: '通宵跨境小巴',
    defaultVisible: true
  },

  // ===== 6. 渡輪 Ferry (富裕小輪 參考船期) =====
  {
    id: 'ferry-tm-tc',
    category: 'ferry',
    operator: 'FERRY',
    operatorLabel: '富裕小輪',
    route: '渡輪',
    dest: '東涌 ▸ 沙螺灣 ▸ 大澳',
    stopName: '屯門渡輪碼頭（東翼）',
    note: '固定船期參考（實際航班以碼頭為準）',
    timetable: {
      weekday: ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'],
      weekend: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00']
    },
    defaultVisible: true
  }
];
