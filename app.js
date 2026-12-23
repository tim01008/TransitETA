import { HOME_ROUTES, CHINGTIN_ROUTES, CATEGORIES, HOME_COORDS } from './data/homeRoutes.js';
import { fetchHomeEtas, fetchNearbyStations } from './api.js';

const STORAGE_HOME_KEY = 'tm_pier_visible_routes_v1';
const STORAGE_NEARBY_HIDDEN_KEY = 'tm_nearby_hidden_routes_v1';
const STORAGE_CAT_ORDER_KEY = 'tm_category_order_v1';
const AUTO_REFRESH_SEC = 30;
const DEFAULT_CAT_ORDER = CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id);

function loadCategoryOrder() {
  try {
    const raw = localStorage.getItem(STORAGE_CAT_ORDER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id) => DEFAULT_CAT_ORDER.includes(id));
        const missing = DEFAULT_CAT_ORDER.filter((id) => !valid.includes(id));
        return [...valid, ...missing];
      }
    }
  } catch {}
  return [...DEFAULT_CAT_ORDER];
}

function saveCategoryOrder() {
  try {
    localStorage.setItem(STORAGE_CAT_ORDER_KEY, JSON.stringify(state.categoryOrder));
  } catch {}
}

function getOrderedCategories() {
  const byId = new Map(CATEGORIES.map((c) => [c.id, c]));
  return [
    byId.get('all'),
    ...state.categoryOrder.map((id) => byId.get(id)).filter(Boolean)
  ];
}

function getCategoryLabel(catId) {
  return CATEGORIES.find((c) => c.id === catId)?.label || catId;
}

// 港鐵輕鐵每條路線官方代表色
const LRT_ROUTE_COLORS = {
  '505': '#da2128',  // 紅
  '507': '#00a650',  // 綠
  '610': '#551b14',  // 深啡
  '614': '#00b7f1',  // 淺藍
  '614P': '#f4858d', // 粉紅
  '615': '#f5c400',  // 黃
  '615P': '#006684', // 深青藍
  '705': '#71bf44',  // 青綠
  '706': '#b279b4',  // 淺紫
  '751': '#f58220',  // 橙
  '761P': '#6f2c91'  // 深紫
};

const LRT_PAIR_COLORS = {
  '614/P': ['#00b7f1', '#f4858d'],
  '615/P': ['#f5c400', '#006684']
};

function renderRouteBadge(operator, operatorLabel, route) {
  if (operator === 'LRT') {
    if (LRT_PAIR_COLORS[route]) {
      const [c1, c2] = LRT_PAIR_COLORS[route];
      return `
        <div class="lrt-circle-dual" style="--lrt-c1: ${c1}; --lrt-c2: ${c2}">
          <div class="lrt-circle-dual-inner">
            <span class="op-tag">輕鐵</span>
            <span class="route-no">${route}</span>
          </div>
        </div>
      `;
    }
    const color = LRT_ROUTE_COLORS[route] || '#00a650';
    return `
      <div class="lrt-circle" style="--lrt-color: ${color}">
        <span class="op-tag">輕鐵</span>
        <span class="route-no">${route}</span>
      </div>
    `;
  }
  return `
    <div class="route-badge badge-${operator}">
      <span class="op-tag">${operatorLabel}</span>
      <span class="route-no ${route.length >= 5 ? 'route-no-sm' : ''}">${route}</span>
    </div>
  `;
}

function renderMiniBadge(operator, route) {
  if (operator === 'LRT') {
    if (LRT_PAIR_COLORS[route]) {
      const [c1, c2] = LRT_PAIR_COLORS[route];
      return `<span class="mini-lrt-circle-dual" style="--lrt-c1: ${c1}; --lrt-c2: ${c2}"><span>${route}</span></span>`;
    }
    const color = LRT_ROUTE_COLORS[route] || '#00a650';
    return `<span class="mini-lrt-circle" style="--lrt-color: ${color}">${route}</span>`;
  }
  return `<span class="mini-badge badge-${operator}">${route}</span>`;
}

function renderTrainPill(trainRoute) {
  if (!trainRoute) return '';
  if (trainRoute === '259D') {
    return `<span class="train-pill" style="--pill-color: #d9232e">D</span>`;
  }
  if (trainRoute === '259X') {
    return `<span class="train-pill is-p" style="--pill-color: #d9232e">X</span>`;
  }
  if (trainRoute === 'E33') return '';
  if (trainRoute === 'E33P') {
    return `<span class="train-pill is-p" style="--pill-color: #f37021">P</span>`;
  }
  if (trainRoute === '614' || trainRoute === '615') return '';
  if (trainRoute === '614P' || trainRoute === '615P') {
    const color = LRT_ROUTE_COLORS[trainRoute];
    return `<span class="train-pill is-p" style="--pill-color: ${color}">P</span>`;
  }
  if (trainRoute === '962') {
    return `<span class="train-pill is-p" style="--pill-color: #004ea2">正</span>`;
  }
  if (trainRoute === '962X') {
    return `<span class="train-pill" style="--pill-color: #004ea2; background: #ffde00; color: #00337c;">X</span>`;
  }
  if (trainRoute === 'B3') {
    return `<span class="train-pill" style="--pill-color: #004ea2; background: #ffde00; color: #00337c;">B3</span>`;
  }
  if (trainRoute === 'NB3') {
    return `<span class="train-pill is-p" style="--pill-color: #00337c">N</span>`;
  }
  if (trainRoute === '44B1') return '';
  if (trainRoute === 'N44B') {
    return `<span class="train-pill is-p" style="--pill-color: #007a3d">N</span>`;
  }
  const color = LRT_ROUTE_COLORS[trainRoute] || '#00a650';
  const isP = trainRoute.endsWith('P');
  return `<span class="train-pill ${isP ? 'is-p' : ''}" style="--pill-color: ${color}">${isP ? 'P' : trainRoute}</span>`;
}

function formatCompactRemark(remark) {
  if (!remark) return '';
  return remark
    .replace(/原定班次/g, '原定')
    .replace(/預定班次/g, '預定')
    .replace(/未開出/g, '未開')
    .replace(/(\d+)號月台\s*·\s*(\d+)卡/g, '$1台·$2卡')
    .replace(/(\d+)號月台/g, '$1台')
    .replace(/(\d{2}:\d{2})\s*開出/g, '$1開');
}

function formatShortEtaText(text) {
  if (!text) return '';
  return text.replace(/\s*分鐘$/, '分');
}

// ===== App State =====
const state = {
  activeTab: 'home',
  homeCategory: 'all',
  nearbyCategory: 'all',
  categoryOrder: loadCategoryOrder(),
  visibleIds: loadSet(STORAGE_HOME_KEY, HOME_ROUTES.filter((r) => r.defaultVisible).map((r) => r.id)),
  nearbyHiddenIds: loadSet(STORAGE_NEARBY_HIDDEN_KEY, []),
  nearbyFlipIndex: {}, // { [routeId]: 0 | 1 | ... }
  homeEtas: {},
  chingtinEtas: {},
  nearbyRoutes: [],
  nearbyCoords: null,
  locateSeq: 0,
  isLoading: false,
  countdown: AUTO_REFRESH_SEC
};

function loadSet(key, fallbackArr) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const set = new Set(parsed);
        // Migrate old split 614/614P and 615/615P home IDs to merged pair IDs
        if (key === STORAGE_HOME_KEY) {
          if (set.has('lrt-614') || set.has('lrt-614P')) {
            set.delete('lrt-614');
            set.delete('lrt-614P');
            set.add('lrt-614-pair');
          }
          if (set.has('lrt-615') || set.has('lrt-615P')) {
            set.delete('lrt-615');
            set.delete('lrt-615P');
            set.add('lrt-615-pair');
          }
          if (set.has('ctb-B3') || set.has('ctb-NB3')) {
            set.delete('ctb-B3');
            set.delete('ctb-NB3');
            set.add('ctb-B3-pair');
          }
          if (set.has('kmb-259D') || set.has('kmb-259X')) {
            set.delete('kmb-259D');
            set.delete('kmb-259X');
            set.add('kmb-259D-pair');
          }
          if (set.has('ctb-962') || set.has('ctb-962X')) {
            set.delete('ctb-962');
            set.delete('ctb-962X');
            set.add('ctb-962-pair');
          }
          if (set.has('lwb-E33')) {
            set.delete('lwb-E33');
            set.add('lwb-E33-pair');
          }
          if (set.has('gmb-44B1') || set.has('gmb-N44B')) {
            set.delete('gmb-44B1');
            set.delete('gmb-N44B');
            set.add('gmb-44B1-pair');
          }
        }
        return set;
      }
    }
  } catch {}
  return new Set(fallbackArr);
}

function saveSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {}
}

// ===== DOM References =====
const els = {
  headerTitle: document.getElementById('headerTitle'),
  lastUpdated: document.getElementById('lastUpdated'),
  liveDot: document.getElementById('liveDot'),
  categoryBar: document.getElementById('categoryBar'),
  openManageBtn: document.getElementById('openManageBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  homeView: document.getElementById('homeView'),
  chingtinView: document.getElementById('chingtinView'),
  chingtinTip: document.getElementById('chingtinTip'),
  chingtinList: document.getElementById('chingtinList'),
  nearbyView: document.getElementById('nearbyView'),
  homeSummary: document.getElementById('homeSummary'),
  homeRouteList: document.getElementById('homeRouteList'),
  gpsStatusTitle: document.getElementById('gpsStatusTitle'),
  gpsStatusDesc: document.getElementById('gpsStatusDesc'),
  locateBtn: document.getElementById('locateBtn'),
  demoLocateBtn: document.getElementById('demoLocateBtn'),
  nearbySummary: document.getElementById('nearbySummary'),
  nearbyList: document.getElementById('nearbyList'),
  manageModal: document.getElementById('manageModal'),
  manageModalTitle: document.getElementById('manageModalTitle'),
  manageModalSub: document.getElementById('manageModalSub'),
  closeManageBtn: document.getElementById('closeManageBtn'),
  doneManageBtn: document.getElementById('doneManageBtn'),
  showAllBtn: document.getElementById('showAllBtn'),
  hideAllBtn: document.getElementById('hideAllBtn'),
  visibleCountLabel: document.getElementById('visibleCountLabel'),
  manageList: document.getElementById('manageList'),
  navItems: document.querySelectorAll('.nav-item')
};

// ===== Category Filter Bar (Shared by Home & Nearby) =====

function renderCategories() {
  const isHome = state.activeTab === 'home';
  const activeCat = isHome ? state.homeCategory : state.nearbyCategory;
  const orderedCats = getOrderedCategories();

  // On Nearby tab, show 'all' + only categories that exist nearby (or standard bus/LRT set if empty)
  let cats = orderedCats;
  if (!isHome && state.nearbyRoutes.length > 0) {
    const present = new Set(state.nearbyRoutes.map((r) => r.category));
    cats = orderedCats.filter((c) => c.id === 'all' || present.has(c.id));
    if (!cats.some((c) => c.id === activeCat)) {
      state.nearbyCategory = 'all';
    }
  } else if (!isHome) {
    cats = orderedCats.filter((c) => ['all', 'kmb', 'ctb_lwb', 'lrt'].includes(c.id));
  }

  const currentCat = isHome ? state.homeCategory : state.nearbyCategory;
  els.categoryBar.innerHTML = cats
    .map((cat) => {
      const active = currentCat === cat.id ? 'active' : '';
      return `<button class="cat-pill ${active}" data-cat="${cat.id}">${cat.label}</button>`;
    })
    .join('');

  els.categoryBar.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.activeTab === 'home') {
        state.homeCategory = btn.dataset.cat;
        renderCategories();
        renderHomeRoutes();
      } else {
        state.nearbyCategory = btn.dataset.cat;
        renderCategories();
        renderNearbyRoutes();
      }
    });
  });
}

// ===== Home View Rendering =====

function getFilteredHomeRoutes() {
  return HOME_ROUTES.filter((r) => {
    if (!state.visibleIds.has(r.id)) return false;
    if (state.homeCategory !== 'all' && r.category !== state.homeCategory) return false;
    return true;
  });
}

function renderEtaBlock(data) {
  if (!data) return `<div class="eta-primary empty">載入中...</div>`;
  if (data.etas && data.etas.length > 0) {
    const [first, ...rest] = data.etas;
    const arrivingCls = first.mins !== null && first.mins <= 2 ? 'arriving' : '';
    const firstTag = renderTrainPill(first.trainRoute);
    const rawCompactRemark = formatCompactRemark(first.remark);
    const compactRemark = rawCompactRemark === `${first.text}開` ? '' : rawCompactRemark;
    const remarkHtml = compactRemark
      ? `<span class="eta-remark" title="${first.remark}">${compactRemark}</span>`
      : '';
    const nextChips = rest
      .map((e) => `<span class="eta-chip">${renderTrainPill(e.trainRoute)}${formatShortEtaText(e.text)}</span>`)
      .join('');
    return `
      <div class="eta-top-row">
        ${remarkHtml}
        ${firstTag}
        <div class="eta-primary ${arrivingCls}">${first.text}</div>
      </div>
      ${nextChips ? `<div class="eta-secondary">${nextChips}</div>` : ''}
    `;
  }
  return `<div class="eta-primary empty">${data.message || '暫無班次'}</div>`;
}

function renderHomeRoutes() {
  const routes = getFilteredHomeRoutes();
  const totalEnabled = HOME_ROUTES.filter((r) => state.visibleIds.has(r.id)).length;

  els.homeSummary.innerHTML = `
    <span>顯示 ${routes.length} 條（已選 ${totalEnabled}/${HOME_ROUTES.length}）</span>
    <span>${AUTO_REFRESH_SEC}秒自動更新</span>
  `;

  if (routes.length === 0) {
    els.homeRouteList.innerHTML = `
      <div class="empty-state">
        <p>${totalEnabled === 0 ? '你目前隱藏咗所有路線' : '呢個分類暫時未有啟用嘅路線'}</p>
        <button class="btn-primary" id="emptyManageBtn">開啟路線設定</button>
      </div>
    `;
    document.getElementById('emptyManageBtn')?.addEventListener('click', openManageModal);
    return;
  }

  const orderIdx = new Map(state.categoryOrder.map((id, i) => [id, i]));
  const sortedRoutes = [...routes].sort(
    (a, b) => (orderIdx.get(a.category) ?? 99) - (orderIdx.get(b.category) ?? 99)
  );

  let lastCat = null;
  els.homeRouteList.innerHTML = sortedRoutes
    .map((r) => {
      let headerHtml = '';
      if (state.homeCategory === 'all' && r.category !== lastCat) {
        lastCat = r.category;
        headerHtml = `<div class="section-label">${getCategoryLabel(r.category)}</div>`;
      }
      return `
        ${headerHtml}
        <article class="route-card">
          <div class="route-left">
            ${renderRouteBadge(r.operator, r.operatorLabel, r.route)}
            <div class="route-info">
              <div class="route-dest">往 ${r.dest}</div>
              <div class="route-meta">${r.stopName}</div>
            </div>
          </div>
          <div class="route-right">
            ${renderEtaBlock(state.homeEtas[r.id])}
          </div>
        </article>
      `;
    })
    .join('');
}

// ===== Ching Tin View Rendering (K54 vs K54A Comparison) =====

function computeChingTinTip() {
  const tmEtas = state.chingtinEtas['ct-k54-tmtc']?.etas || [];
  const shK54aEtas = state.chingtinEtas['ct-k54a-sh']?.etas || [];
  const shK54Etas = state.chingtinEtas['ct-k54-sh']?.etas || [];

  const tmNext = tmEtas[0]?.mins ?? null;
  // Assume ~10 min Light Rail ride from Tuen Mun Town Centre to Siu Hong Station
  const shCandidates = [
    ...shK54aEtas.map((e) => ({ route: 'K54A', mins: e.mins })),
    ...shK54Etas.map((e) => ({ route: 'K54', mins: e.mins }))
  ]
    .filter((x) => x.mins !== null && x.mins >= 10)
    .sort((a, b) => a.mins - b.mins);
  const shReachable = shCandidates[0] || null;

  els.chingtinTip.classList.remove('suggest-tm', 'suggest-sh');

  if (tmNext === null && !shReachable) {
    els.chingtinTip.textContent = '暫時未有 K54 / K54A 即時班次資料';
    return;
  }
  if (tmNext !== null && tmNext <= 10) {
    els.chingtinTip.classList.add('suggest-tm');
    els.chingtinTip.textContent = `💡 建議喺屯門市中心等 K54（約 ${tmNext === 0 ? '即將到站' : `${tmNext} 分鐘`}，唔使特登去兆康轉車）`;
    return;
  }
  if (tmNext !== null && shReachable && shReachable.mins < tmNext + 6) {
    els.chingtinTip.classList.add('suggest-sh');
    els.chingtinTip.textContent = `💡 市中心 K54 要等 ${tmNext} 分鐘 → 繼續去兆康站（約 10 分鐘車程）可接駁 ${shReachable.route}（${shReachable.mins} 分鐘後開）`;
    return;
  }
  if (tmNext !== null) {
    els.chingtinTip.classList.add('suggest-tm');
    els.chingtinTip.textContent = `💡 屯門市中心 K54 約 ${tmNext} 分鐘後到；兆康站最快可接駁 ${shReachable ? `${shReachable.route}（${shReachable.mins} 分鐘後）` : '暫無較快班次'}`;
  } else {
    els.chingtinTip.classList.add('suggest-sh');
    els.chingtinTip.textContent = `💡 建議去兆康站（北）搭 ${shReachable.route}（${shReachable.mins} 分鐘後開）`;
  }
}

function renderChingTinRoutes() {
  computeChingTinTip();
  const toRoutes = CHINGTIN_ROUTES.filter((r) => r.group === 'to');
  const fromRoutes = CHINGTIN_ROUTES.filter((r) => r.group === 'from');

  const renderRow = (r) => `
    <article class="route-card">
      <div class="route-left">
        ${renderRouteBadge(r.operator, r.operatorLabel, r.route)}
        <div class="route-info">
          <div class="route-dest">往 ${r.dest}</div>
          <div class="route-meta">${r.stopName}</div>
        </div>
      </div>
      <div class="route-right">
        ${renderEtaBlock(state.chingtinEtas[r.id])}
      </div>
    </article>
  `;

  els.chingtinList.innerHTML = `
    <div class="section-label">去菁田邨（比較轉車站）</div>
    ${toRoutes.map(renderRow).join('')}
    <div class="section-label">離開菁田邨（返兆康／市中心）</div>
    ${fromRoutes.map(renderRow).join('')}
  `;
}

async function refreshChingTinData() {
  setLoading(true);
  try {
    state.chingtinEtas = await fetchHomeEtas(CHINGTIN_ROUTES);
    state.countdown = AUTO_REFRESH_SEC;
    renderChingTinRoutes();
    updateTimestamp();
  } finally {
    setLoading(false);
  }
}

// ===== Nearby View Rendering (Compact + Per-Row Direction Flip) =====

function renderNearbyRoutes() {
  if (!state.nearbyCoords) {
    els.nearbySummary.innerHTML = '';
    els.nearbyList.innerHTML = `
      <div class="empty-state">
        <p>撳上面「定位」取得 GPS，預設顯示附近返屯門碼頭班次</p>
      </div>
    `;
    return;
  }

  if (state.isLoading && state.nearbyRoutes.length === 0) {
    els.nearbySummary.innerHTML = '';
    els.nearbyList.innerHTML = `
      <div class="empty-state">
        <p>正在搜尋 600 米內最近車站及即時班次...</p>
      </div>
    `;
    return;
  }

  const totalNearby = state.nearbyRoutes.length;
  const visibleNearby = state.nearbyRoutes.filter((r) => !state.nearbyHiddenIds.has(r.id));
  const filtered = visibleNearby.filter(
    (r) => state.nearbyCategory === 'all' || r.category === state.nearbyCategory
  );

  els.nearbySummary.innerHTML = `
    <span>顯示 ${filtered.length} 條附近路線（已選 ${visibleNearby.length}/${totalNearby}）</span>
    <span>點 ⇄ 切換來回</span>
  `;

  if (filtered.length === 0) {
    els.nearbyList.innerHTML = `
      <div class="empty-state">
        <p>${totalNearby === 0 ? '附近 800 米內暫時搵唔到即時班次' : '呢個分類暫時未有顯示嘅路線'}</p>
        ${totalNearby > 0 ? '<button class="btn-primary" id="emptyNearbyManageBtn">管理附近路線</button>' : ''}
      </div>
    `;
    document.getElementById('emptyNearbyManageBtn')?.addEventListener('click', openManageModal);
    return;
  }

  const orderIdx = new Map(state.categoryOrder.map((id, i) => [id, i]));
  const sortedFiltered = [...filtered].sort((a, b) => {
    const ca = orderIdx.get(a.category) ?? 99;
    const cb = orderIdx.get(b.category) ?? 99;
    if (ca !== cb) return ca - cb;
    return a.minDistance - b.minDistance;
  });

  let lastCat = null;
  els.nearbyList.innerHTML = sortedFiltered
    .map((r) => {
      let headerHtml = '';
      if (state.nearbyCategory === 'all' && r.category !== lastCat) {
        lastCat = r.category;
        headerHtml = `<div class="section-label">${getCategoryLabel(r.category)}</div>`;
      }
      const idx = (state.nearbyFlipIndex[r.id] || 0) % r.directions.length;
      const cur = r.directions[idx];
      const hasOpposite = r.directions.length > 1;
      const flipBtn = hasOpposite
        ? `<button class="btn-flip" data-flip-id="${r.id}" title="切換來回方向">⇄ 轉方向</button>`
        : '';

      return `
        ${headerHtml}
        <article class="route-card">
          <div class="route-left">
            ${renderRouteBadge(r.operator, r.operatorLabel, r.route)}
            <div class="route-info">
              <div class="route-dest-row">
                <div class="route-dest">往 ${cur.dest}</div>
                ${flipBtn}
              </div>
              <div class="route-meta"><span class="dist-inline">${cur.distance}m</span> · ${cur.stopName}</div>
            </div>
          </div>
          <div class="route-right">
            ${renderEtaBlock({ etas: cur.etas, message: cur.message })}
          </div>
        </article>
      `;
    })
    .join('');

  els.nearbyList.querySelectorAll('[data-flip-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.flipId;
      state.nearbyFlipIndex[id] = (state.nearbyFlipIndex[id] || 0) + 1;
      renderNearbyRoutes();
    });
  });
}

// ===== Shared Manage Routes Modal (Works for Both Home & Nearby) =====

function moveCategory(catId, delta) {
  const idx = state.categoryOrder.indexOf(catId);
  const next = idx + delta;
  if (idx < 0 || next < 0 || next >= state.categoryOrder.length) return;
  const copy = [...state.categoryOrder];
  [copy[idx], copy[next]] = [copy[next], copy[idx]];
  state.categoryOrder = copy;
  saveCategoryOrder();
  renderCategories();
  renderManageModal();
  if (state.activeTab === 'home') renderHomeRoutes();
  else renderNearbyRoutes();
}

function renderManageGroupHeader(cat, idx, total) {
  return `
    <div class="manage-group-title">
      <span>${cat.label}</span>
      <span class="order-btns">
        <button type="button" class="btn-order" data-move-cat="${cat.id}" data-delta="-1" ${idx === 0 ? 'disabled' : ''} title="上移">▲</button>
        <button type="button" class="btn-order" data-move-cat="${cat.id}" data-delta="1" ${idx === total - 1 ? 'disabled' : ''} title="下移">▼</button>
      </span>
    </div>
  `;
}

function bindOrderButtons() {
  els.manageList.querySelectorAll('[data-move-cat]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      moveCategory(btn.dataset.moveCat, parseInt(btn.dataset.delta, 10));
    });
  });
}

function renderManageModal() {
  const isHome = state.activeTab === 'home';
  const orderedGroups = getOrderedCategories().filter((c) => c.id !== 'all');

  if (isHome) {
    els.manageModalTitle.textContent = '自訂屋企路線與排序';
    els.manageModalSub.textContent = '開關路線，或撳 ▲▼ 調整各交通類型顯示次序';
    els.visibleCountLabel.textContent = `已選 ${state.visibleIds.size} / ${HOME_ROUTES.length}`;

    els.manageList.innerHTML = orderedGroups
      .map((cat, idx) => {
        const items = HOME_ROUTES.filter((r) => r.category === cat.id);
        const itemsHtml = items
          .map((r) => {
            const checked = state.visibleIds.has(r.id) ? 'checked' : '';
            return `
              <label class="manage-item">
                <div class="manage-item-left">
                  ${renderMiniBadge(r.operator, r.route)}
                  <div class="manage-item-text">
                    <div class="manage-item-title">往 ${r.dest}</div>
                    <div class="manage-item-sub">${r.stopName}</div>
                  </div>
                </div>
                <span class="switch">
                  <input type="checkbox" data-route-id="${r.id}" ${checked} />
                  <span class="slider"></span>
                </span>
              </label>
            `;
          })
          .join('');
        return `<div>${renderManageGroupHeader(cat, idx, orderedGroups.length)}${itemsHtml}</div>`;
      })
      .join('');

    bindOrderButtons();
    els.manageList.querySelectorAll('input[data-route-id]').forEach((input) => {
      input.addEventListener('change', (e) => {
        const id = e.target.dataset.routeId;
        if (e.target.checked) state.visibleIds.add(id);
        else state.visibleIds.delete(id);
        saveSet(STORAGE_HOME_KEY, state.visibleIds);
        els.visibleCountLabel.textContent = `已選 ${state.visibleIds.size} / ${HOME_ROUTES.length}`;
        renderHomeRoutes();
      });
    });
  } else {
    els.manageModalTitle.textContent = '自訂附近路線與排序';
    els.manageModalSub.textContent = '開關路線，或撳 ▲▼ 調整各交通類型顯示次序';
    const total = state.nearbyRoutes.length;
    const shownCount = state.nearbyRoutes.filter((r) => !state.nearbyHiddenIds.has(r.id)).length;
    els.visibleCountLabel.textContent = `已選 ${shownCount} / ${total}`;

    if (total === 0) {
      els.manageList.innerHTML = `<div class="empty-state"><p>請先定位載入附近路線</p></div>`;
      return;
    }

    const activeGroups = orderedGroups.filter((cat) =>
      state.nearbyRoutes.some((r) => r.category === cat.id)
    );
    els.manageList.innerHTML = activeGroups
      .map((cat, idx) => {
        const items = state.nearbyRoutes.filter((r) => r.category === cat.id);
        const itemsHtml = items
          .map((r) => {
            const checked = !state.nearbyHiddenIds.has(r.id) ? 'checked' : '';
            const primary = r.directions[0];
            return `
              <label class="manage-item">
                <div class="manage-item-left">
                  ${renderMiniBadge(r.operator, r.route)}
                  <div class="manage-item-text">
                    <div class="manage-item-title">往 ${primary.dest}${r.directions.length > 1 ? '（來回）' : ''}</div>
                    <div class="manage-item-sub">${primary.distance}m · ${primary.stopName}</div>
                  </div>
                </div>
                <span class="switch">
                  <input type="checkbox" data-nearby-id="${r.id}" ${checked} />
                  <span class="slider"></span>
                </span>
              </label>
            `;
          })
          .join('');
        return `<div>${renderManageGroupHeader(cat, idx, activeGroups.length)}${itemsHtml}</div>`;
      })
      .join('');

    bindOrderButtons();
    els.manageList.querySelectorAll('input[data-nearby-id]').forEach((input) => {
      input.addEventListener('change', (e) => {
        const id = e.target.dataset.nearbyId;
        if (e.target.checked) state.nearbyHiddenIds.delete(id);
        else state.nearbyHiddenIds.add(id);
        saveSet(STORAGE_NEARBY_HIDDEN_KEY, state.nearbyHiddenIds);
        const count = state.nearbyRoutes.filter((r) => !state.nearbyHiddenIds.has(r.id)).length;
        els.visibleCountLabel.textContent = `已選 ${count} / ${state.nearbyRoutes.length}`;
        renderNearbyRoutes();
      });
    });
  }
}

function openManageModal() {
  renderManageModal();
  els.manageModal.classList.add('open');
  els.manageModal.setAttribute('aria-hidden', 'false');
}

function closeManageModal() {
  els.manageModal.classList.remove('open');
  els.manageModal.setAttribute('aria-hidden', 'true');
  if (state.activeTab === 'home') refreshHomeData();
  else renderNearbyRoutes();
}

// ===== Data Loading =====

function setLoading(loading) {
  state.isLoading = loading;
  els.liveDot.classList.toggle('loading', loading);
  els.refreshBtn.classList.toggle('spinning', loading);
}

function updateTimestamp() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('zh-HK', { hour12: false });
  els.lastUpdated.textContent = `更新 ${timeStr} · ${state.countdown}s 後刷新`;
}

async function refreshHomeData() {
  const enabledRoutes = HOME_ROUTES.filter((r) => state.visibleIds.has(r.id));
  if (enabledRoutes.length === 0) {
    renderHomeRoutes();
    return;
  }
  setLoading(true);
  try {
    state.homeEtas = await fetchHomeEtas(enabledRoutes);
    state.countdown = AUTO_REFRESH_SEC;
    renderHomeRoutes();
    updateTimestamp();
  } finally {
    setLoading(false);
  }
}

async function refreshNearbyAt(lat, lng, label) {
  const seq = ++state.locateSeq;
  state.nearbyCoords = { lat, lng, label };
  els.gpsStatusTitle.textContent = label || `已定位 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  els.gpsStatusDesc.textContent = '載入附近 1km 車站中...';
  setLoading(true);
  renderNearbyRoutes();
  try {
    const routes = await fetchNearbyStations(lat, lng, 1000);
    if (seq !== state.locateSeq) return; // Ignore stale request
    state.nearbyRoutes = routes;
    els.gpsStatusDesc.textContent = `預設向碼頭方向 · 搵到 ${routes.length} 條附近路線`;
    state.countdown = AUTO_REFRESH_SEC;
    renderCategories();
    renderNearbyRoutes();
    updateTimestamp();
  } catch {
    if (seq !== state.locateSeq) return;
    els.gpsStatusDesc.textContent = '載入附近車站失敗，請再試一次';
  } finally {
    if (seq === state.locateSeq) setLoading(false);
  }
}

function triggerGpsLocate() {
  const seq = ++state.locateSeq;
  if (!navigator.geolocation) {
    els.gpsStatusTitle.textContent = '瀏覽器唔支援 GPS';
    els.gpsStatusDesc.textContent = '可撳「模擬」測試附近路線';
    return;
  }
  els.gpsStatusTitle.textContent = '正在獲取 GPS 位置...';
  els.gpsStatusDesc.textContent = '請允許存取位置權限';
  setLoading(true);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (seq !== state.locateSeq) return;
      const { latitude, longitude, accuracy } = pos.coords;
      refreshNearbyAt(latitude, longitude, `目前位置（約 ${Math.round(accuracy)}m）`);
    },
    (err) => {
      if (seq !== state.locateSeq) return;
      setLoading(false);
      els.gpsStatusTitle.textContent = '未能取得 GPS 定位';
      els.gpsStatusDesc.textContent =
        err.code === 1 ? '未授權定位，可撳「模擬」試用' : '無法偵測位置，可撳「模擬」試用';
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
  );
}

// ===== Tab Switching =====

function switchTab(tab) {
  state.activeTab = tab;
  els.navItems.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
  els.homeView.classList.toggle('active', tab === 'home');
  els.chingtinView.classList.toggle('active', tab === 'chingtin');
  els.nearbyView.classList.toggle('active', tab === 'nearby');

  const showCategoryAndManage = tab !== 'chingtin';
  els.categoryBar.style.display = showCategoryAndManage ? 'flex' : 'none';
  els.openManageBtn.style.display = showCategoryAndManage ? 'inline-flex' : 'none';
  if (showCategoryAndManage) renderCategories();

  if (tab === 'home') {
    els.headerTitle.textContent = HOME_COORDS.label;
    renderHomeRoutes();
  } else if (tab === 'chingtin') {
    els.headerTitle.textContent = '菁田邨 · K54 / K54A 對比';
    renderChingTinRoutes();
    refreshChingTinData();
  } else {
    els.headerTitle.textContent = '附近定位 · 最近路線';
    if (!state.nearbyCoords) {
      triggerGpsLocate();
    } else {
      renderNearbyRoutes();
    }
  }
}

// ===== Event Wiring & Init =====

els.navItems.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

els.openManageBtn.addEventListener('click', openManageModal);
els.closeManageBtn.addEventListener('click', closeManageModal);
els.doneManageBtn.addEventListener('click', closeManageModal);
els.manageModal.addEventListener('click', (e) => {
  if (e.target === els.manageModal) closeManageModal();
});

els.showAllBtn.addEventListener('click', () => {
  if (state.activeTab === 'home') {
    state.visibleIds = new Set(HOME_ROUTES.map((r) => r.id));
    saveSet(STORAGE_HOME_KEY, state.visibleIds);
    renderManageModal();
    renderHomeRoutes();
  } else {
    state.nearbyHiddenIds = new Set();
    saveSet(STORAGE_NEARBY_HIDDEN_KEY, state.nearbyHiddenIds);
    renderManageModal();
    renderNearbyRoutes();
  }
});

els.hideAllBtn.addEventListener('click', () => {
  if (state.activeTab === 'home') {
    state.visibleIds = new Set();
    saveSet(STORAGE_HOME_KEY, state.visibleIds);
    renderManageModal();
    renderHomeRoutes();
  } else {
    state.nearbyHiddenIds = new Set(state.nearbyRoutes.map((r) => r.id));
    saveSet(STORAGE_NEARBY_HIDDEN_KEY, state.nearbyHiddenIds);
    renderManageModal();
    renderNearbyRoutes();
  }
});

els.refreshBtn.addEventListener('click', () => {
  if (state.activeTab === 'home') {
    refreshHomeData();
  } else if (state.activeTab === 'chingtin') {
    refreshChingTinData();
  } else if (state.nearbyCoords) {
    refreshNearbyAt(state.nearbyCoords.lat, state.nearbyCoords.lng, state.nearbyCoords.label);
  } else {
    triggerGpsLocate();
  }
});

els.locateBtn.addEventListener('click', triggerGpsLocate);
els.demoLocateBtn.addEventListener('click', () => {
  refreshNearbyAt(HOME_COORDS.lat, HOME_COORDS.lng, '模擬：屯門碼頭／海翠');
});

// Auto refresh ticker
setInterval(() => {
  if (document.hidden || state.isLoading) return;
  state.countdown -= 1;
  if (state.countdown <= 0) {
    state.countdown = AUTO_REFRESH_SEC;
    if (state.activeTab === 'home') {
      refreshHomeData();
    } else if (state.activeTab === 'chingtin') {
      refreshChingTinData();
    } else if (state.nearbyCoords) {
      refreshNearbyAt(state.nearbyCoords.lat, state.nearbyCoords.lng, state.nearbyCoords.label);
    }
  } else {
    updateTimestamp();
  }
}, 1000);

// Register Service Worker (PWA)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Initial boot
renderCategories();
renderHomeRoutes();
refreshHomeData();
