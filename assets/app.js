/* 短鲷视野-南美短鲷分布图谱 · 应用逻辑
 * 纯静态、可离线打开；数据默认保存在 localStorage，可导入/导出。
 */
(() => {
  "use strict";

  const SEED = window.ATLAS_SEED;
  const GEO = window.ATLAS_GEO;
  const TOMC = window.TOMC_SPECIES || { taxa: [], groups: [], count: 0, source: "", url: "", pageUpdated: "" };
  const TYPE_LOCALITIES = window.TYPE_LOCALITIES || { taxa: [], count: 0, source: "", url: "", year: "" };
  const TYPE_PHOTOS = window.TYPE_LOCALITY_PHOTOS || { photos: {} };
  const BUILTIN_BACKUP = window.BUILTIN_BACKUP || null;
  const APP_VERSION = "1.0.7";
  const APP_UPDATED = "2027年1月1日更新";
  const TYPE_PHOTO_VERSION = 1;
  const HYDRO = window.HYDRO_RIVERS || { features: [], count: 0 };
  if (!SEED || !GEO) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif">地图数据加载失败：请确认 data/geo.js 与 data/seed.js 存在。</div>';
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const STORAGE_KEY = "south-america-waters-atlas-v1";
  const MOBILE_BUNDLE_KEY = "south-america-waters-atlas-mobile-bundle";
  const IDB_NAME = "south-america-waters-atlas";
  const IDB_STORE = "backups";
  const IDB_KEY = "current";
  const PALETTE = ["#e4572e", "#147d92", "#7b61ff", "#c0841a", "#2e8b57", "#b5446e", "#3b6fb6", "#8a5a2b"];
  const KEY_PORTS = new Set(["santos", "rio-de-janeiro", "buenos-aires", "montevideo", "valparaiso", "callao", "guayaquil", "cartagena", "belem", "manaus", "iquitos", "asuncion"]);
  const TAXON_SOURCE_ID = "tomc-2025";
  const TYPE_SOURCE_ID = "type-localities";
  const TYPE_IMPORT_VERSION = 1;
  const ATLAS_SOURCE = {
    id: "atlas-team",
    account: "短鲷视野·Vince Pao/Tom Christoffersen /Mike Wise/Roland Kipper等",
    title: "",
    type: "综合资料来源",
    note: "短鲷视野·Vince Pao/Tom Christoffersen /Mike Wise/Roland Kipper等资料综合整理。"
  };
  const COUNTRY_WORDS = [
    ["Brazil", "BRA", "巴西"], ["Peru", "PER", "秘鲁"], ["Colombia", "COL", "哥伦比亚"],
    ["Venezuela", "VEN", "委内瑞拉"], ["Ecuador", "ECU", "厄瓜多尔"], ["Bolivia", "BOL", "玻利维亚"],
    ["Paraguay", "PRY", "巴拉圭"], ["Argentina", "ARG", "阿根廷"], ["Uruguay", "URY", "乌拉圭"],
    ["Guyana", "GUY", "圭亚那"], ["Suriname", "SUR", "苏里南"], ["French Guiana", "GUF", "法属圭亚那"]
  ];
  const RIVER_ALIASES = {
    "Amazonas": "Amazon 亚马逊河 亚马逊 Amazon River",
    "Paraná": "Parana Parana River",
    "Orinoco": "Orinoco River",
    "Ucayali": "Ucayali River",
    "Marañón": "Maranon Maranon River",
    "Madeira": "Madeira River",
    "Negro": "Rio Negro Negro River",
    "São Francisco": "Sao Francisco Sao Francisco River"
  };
  const RIVER_ZH_EXTRA = {
    "Ajajú": "阿哈茹河", "Bois": "博伊斯河", "Chico": "奇科河", "Coari": "科阿里河",
    "Cojedes": "科赫德斯河", "Jejui Guazu": "赫胡伊瓜苏河", "Jutaí": "茹塔伊河",
    "Rio Rapel": "拉佩尔河", "Rio das Mortes": "莫尔特斯河", "San Martin": "圣马丁河",
    "San Miguel": "圣米格尔河", "Santiago": "圣地亚哥河", "Tercero": "特塞罗河",
    "Unini": "乌尼尼河", "Verde": "贝尔德河", "Casiquiare": "卡西基亚雷河",
    "Chirrip del Atlntico": "奇里波河", "Copiapó": "科皮亚波河", "Corumba": "科伦巴河",
    "Dulce": "杜尔塞河", "Guárico": "瓜里科河", "Ibicuí": "伊比库伊河",
    "Itiquira": "伊蒂基拉河", "Ituxi": "伊图希河", "Ivinheima": "伊维涅马河",
    "Jiparaná": "吉帕拉纳河", "Limay": "利迈河", "Maicuru": "迈库鲁河", "Mico": "米科河",
    "Mira": "米拉河", "Nhamundá": "尼亚蒙达河", "Ocoña": "奥科尼亚河", "Pisco": "皮斯科河",
    "Santa": "圣塔河", "Santa Mara": "圣玛丽亚河", "Tambo": "坦博河", "Ventuari": "文图阿里河",
    "Yapacani": "亚帕卡尼河", "Amapari": "阿马帕里河", "Gurupi": "古鲁皮河",
    "Kabalebo": "卡巴莱博河", "Litani": "利塔尼河", "Ro Grande de Matagalpa": "马塔加尔帕大河",
    "Suriname": "苏里南河", "Velhas": "韦利亚斯河", "Mendoza": "门多萨河",
    "Panama Canal": "巴拿马运河", "Paraiba": "帕拉伊巴河", "Culuene": "库卢埃内河",
    "Braco Menor": "布拉索梅诺尔河", "Indaiá": "因达亚河", "Neuquén": "内乌肯河"
  };
  const MAX_IMAGES_PER_SPECIES = 8;
  const IMAGE_MAX_DIM = 1280;
  const IMAGE_QUALITY = 0.8;
  const TAXON_STATUS = {
    described: { label: "已描述种", short: "种", cls: "described" },
    undescribed: { label: "未描述型", short: "型", cls: "undescribed" },
    cf: { label: "近似 cf.", short: "cf.", cls: "cf" },
    aff: { label: "亲缘 aff.", short: "aff.", cls: "aff" }
  };
  const PRECISION = {
    exact: { label: "原文精确坐标", short: "精确", cls: "exact", desc: "篇目或文献给出明确经纬度。" },
    basin: { label: "流域近似", short: "流域", cls: "basin", desc: "只知河系/河段，按河道定位，不代表具体采集点。" },
    city: { label: "城市参考", short: "城市", cls: "city", desc: "以城市或河口作为检索入口。" },
    unverified: { label: "待核实", short: "待核", cls: "unverified", desc: "用户新增或来源尚未核对的坐标。" }
  };

  const ISO_NAME = {};
  GEO.countries.features.forEach(f => { ISO_NAME[f.properties.iso] = f.properties.name_zh; });

  function freshState() {
    const base = clone(SEED);
    base.species.forEach(s => { if (!Array.isArray(s.images)) s.images = []; });
    return {
      schemaVersion: 1,
      project: base.project,
      sources: base.sources,
      species: base.species,
      occurrences: base.occurrences,
      ports: base.ports,
      customRivers: [],
      settings: {
        basemap: "esri-street",
        basemapChosen: false,
        locale: "zh-CN",
        layers: {
          countries: true, countryLabels: true, rivers: true, riverLabels: true,
          ports: true, portLabels: true, fish: true, fishLabels: true
        },
        speciesVisible: Object.fromEntries(base.species.map(s => [s.id, true])),
        view: null,
        onboarded: false
      },
      meta: { createdAt: base.project.createdAt, updatedAt: base.project.updatedAt }
    };
  }

  function normalizeState(raw) {
    const state = Object.assign(freshState(), raw || {});
    state.schemaVersion = 1;
    state.project = Object.assign(clone(SEED.project), raw?.project || {});
    if (state.project.title === "南美水系图谱") {
      state.project.title = SEED.project.title;
      state.project.subtitle = SEED.project.subtitle;
    }
    if (state.project.version === "1.0.0") state.project.version = SEED.project.version;
    state.sources = Array.isArray(raw?.sources) ? raw.sources : clone(SEED.sources);
    const sourceIds = new Set(state.sources.map(s => s.id));
    SEED.sources.forEach(source => {
      if (!sourceIds.has(source.id)) state.sources.push(clone(source));
    });
    if (!state.sources.some(source => source.id === ATLAS_SOURCE.id)) state.sources.push(clone(ATLAS_SOURCE));
    state.species = Array.isArray(raw?.species) ? raw.species : clone(SEED.species);
    state.species.forEach(sp => {
      sp.images = Array.isArray(sp.images)
        ? sp.images.filter(img => img && (
            (typeof img.data === "string" && img.data.startsWith("data:image/")) ||
            (typeof img.src === "string" && img.src.length > 0)
          )).slice(0, MAX_IMAGES_PER_SPECIES)
        : [];
      if (!sp.coverId || !sp.images.some(img => img.id === sp.coverId)) {
        sp.coverId = sp.images[0]?.id || null;
      }
      sp.otherNames = speciesOtherNames(sp);
    });
    state.occurrences = Array.isArray(raw?.occurrences) ? raw.occurrences.filter(o => o && o.speciesId && Number.isFinite(+o.lat) && Number.isFinite(+o.lng)) : [];
    state.ports = Array.isArray(raw?.ports) ? raw.ports : clone(SEED.ports);
    state.customRivers = Array.isArray(raw?.customRivers) ? raw.customRivers : [];
    state.settings = Object.assign({}, freshState().settings, raw?.settings || {});
    if (!state.settings.basemap || String(state.settings.basemap).startsWith("google")) {
      state.settings.basemap = "esri-street";
      state.settings.basemapChosen = false;
    }
    state.settings.layers = Object.assign({}, freshState().settings.layers, raw?.settings?.layers || {});
    state.settings.speciesVisible = Object.assign(
      Object.fromEntries(state.species.map(s => [s.id, true])),
      raw?.settings?.speciesVisible || {}
    );
    state.meta = Object.assign({ createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, raw?.meta || {});
    state.occurrences.forEach(o => {
      o.lat = +o.lat; o.lng = +o.lng;
      if (!PRECISION[o.precision]) o.precision = "unverified";
    });
    return state;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== 1) return null;
      return normalizeState(parsed);
    } catch (err) {
      console.warn("读取本地数据失败", err);
      return null;
    }
  }

  function openIdb() {
    if (!window.indexedDB) return Promise.reject(new Error("IndexedDB 不可用"));
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("IndexedDB 打开失败"));
      request.onblocked = () => reject(new Error("IndexedDB 被其他页面占用"));
    });
    return idbPromise;
  }

  async function idbPut(stateValue) {
    const db = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put({ savedAt: stateValue.project?.updatedAt || nowIso(), state: stateValue }, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("IndexedDB 写入失败"));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB 写入被中止"));
    });
  }

  async function idbGet() {
    const db = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("IndexedDB 读取失败"));
    });
  }

  async function idbClear() {
    const db = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("IndexedDB 清理失败"));
    });
  }

  let state = freshState();
  let map = null;
  let selected = null;
  let editMode = false;
  let addType = null;
  let drawing = null;
  let basemapToken = 0;
  let activeTile = null;
  let activeLabelTile = null;
  let activeBasemap = "esri-street";
  let idbPromise = null;
  let saveTimer = null;
  let viewTimer = null;
  let searchActiveIndex = -1;
  let searchItems = [];
  let fileImportMode = null;
  let modalOnClose = null;
  let modalCloseTimer = null;
  let speciesFilter = "";
  let speciesPage = 1;
  let speciesPageCount = 1;
  const SPECIES_PAGE_SIZE = 10;
  let localeConverter = null;
  let localeSimplifier = null;
  let localeObserver = null;
  let currentLocale = "zh-CN";
  let convertingLocale = false;

  const mapEl = $("#map");
  const detailPanel = $("#detail-panel");
  const detailContent = $("#detail-content");
  const detailScrim = $("#detail-scrim");
  const sidebar = $("#sidebar");
  const fileInput = $("#file-input");

  const markers = { fish: new Map(), ports: new Map() };
  const countryLayers = new Map();

  let countriesLayer, countryLabelsLayer, riversGroup, riverLabelsLayer, riverCore, riverCasing;
  let portsLayer, fishLayer, customRiversLayer, riverHighlightLayer;
  let coordPickMarker = null;
  let pickMode = false;
  let fishPickMode = false;
  let pendingFishDraft = null;
  let basemapGridEl, layerListEl, speciesListEl;

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function escapeAttr(value) { return escapeHtml(value); }
  function safeUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(String(value));
      return (url.protocol === "http:" || url.protocol === "https:") ? url.href : "";
    } catch {
      return "";
    }
  }
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function formatLatLng(lat, lng) {
    const ns = lat >= 0 ? "N" : "S";
    const ew = lng >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(4)}°${ns}, ${Math.abs(lng).toFixed(4)}°${ew}`;
  }
  function formatDate(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  }
  function formatDateTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
  }
  function nowIso() { return new Date().toISOString(); }
  function prefersReducedMotion() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function isNarrow() { return window.matchMedia("(max-width: 620px)").matches; }
  function isTablet() { return window.matchMedia("(max-width: 900px)").matches; }
  function icon(name, cls = "") { return `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`; }
  function getSpecies(id) { return state.species.find(s => s.id === id); }
  function speciesImages(sp) { return Array.isArray(sp?.images) ? sp.images : []; }
  function imageSrc(img) { return img?.data || img?.src || ""; }
  function imageThumb(img) { return img?.thumb || imageSrc(img); }
  function coverImage(sp) {
    const images = speciesImages(sp);
    return images.find(img => img.id === sp?.coverId) || images[0] || null;
  }
  const GROUP_PALETTE = [
    "#d94f2b", "#127c8c", "#6f5bd3", "#b23a48", "#2f7d4f", "#b0791c",
    "#2f6cb3", "#9b3f8f", "#c25b1e", "#148f77", "#7a4b2a", "#4056a1",
    "#cf3d6b", "#3d8c95", "#6c8f2a", "#8c6d1f", "#5b4bb7", "#4f6576"
  ];
  const GROUP_SHAPES = ["circle", "square", "diamond", "hexagon", "triangle"];
  const GROUP_SYMBOLS = ["●", "■", "◆", "⬟", "▲"];
  function speciesGroupName(sp) {
    const top = String(sp?.group || "").split("›")[0].trim();
    return top || (sp?.genus ? `${sp.genus} 未分组` : "未分组");
  }
  function groupStyle(sp) {
    const key = speciesGroupName(sp);
    const groups = [...new Set(state.species.map(speciesGroupName))].sort((a, b) => a.localeCompare(b, "en"));
    const index = Math.max(0, groups.indexOf(key));
    const shapeIndex = index % GROUP_SHAPES.length;
    return {
      key,
      index,
      color: GROUP_PALETTE[index % GROUP_PALETTE.length],
      shape: GROUP_SHAPES[shapeIndex],
      symbol: GROUP_SYMBOLS[shapeIndex]
    };
  }
  function getOccurrence(id) { return state.occurrences.find(o => o.id === id); }
  function getPort(id) { return state.ports.find(p => p.id === id); }
  function getSource(id) { return state.sources.find(s => s.id === id); }
  function sourceName(id) {
    if (!id || id === "user") return "用户补充";
    return getSource(id)?.account || "未标注来源";
  }
  function sourceArticle(id) {
    if (!id || id === "user") return "用户新增记录";
    const s = getSource(id);
    return s ? `${s.account} · ${s.title}` : "未标注来源";
  }
  function getTaxon(id) { return (TOMC.taxa || []).find(t => t.id === id); }
  function taxonStatus(taxon) { return TAXON_STATUS[taxon?.status] || TAXON_STATUS.described; }
  function taxonPath(taxon) {
    return [taxon?.lineage, taxon?.group, taxon?.complex, taxon?.subcomplex].filter(Boolean);
  }
  function taxonSearchText(taxon) {
    return [
      taxon.name, taxon.scientific, taxon.aNumber, taxon.distribution,
      taxon.lineage, taxon.group, taxon.complex, taxon.subcomplex, ...(taxon.otherNames || [])
    ].join(" ").toLowerCase();
  }
  function speciesForTaxon(taxon) {
    if (!taxon) return null;
    return state.species.find(s => s.tomcId === taxon.id)
      || state.species.find(s => sameTaxonName(s.scientific, taxon.scientific))
      || null;
  }
  function taxonSlug(taxon) {
    return String(taxon.scientific || taxon.id).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)
      || taxon.id;
  }
  function getTypeLocality(id) { return (TYPE_LOCALITIES.taxa || []).find(t => t.id === id); }
  function typeLocalityForTaxon(taxon) {
    if (!taxon) return null;
    return (TYPE_LOCALITIES.taxa || []).find(tl =>
      sameTaxonName(tl.name, taxon.name) || sameTaxonName(tl.scientific, taxon.scientific)
    ) || null;
  }
  function typeLocalityForScientific(scientific) {
    return (TYPE_LOCALITIES.taxa || []).find(tl =>
      sameTaxonName(tl.scientific, scientific) || sameTaxonName(tl.name, scientific)
    ) || null;
  }
  function precisionMeta(p) { return PRECISION[p] || PRECISION.unverified; }
  function speciesOccurrences(id) { return state.occurrences.filter(o => o.speciesId === id); }
  function countryName(iso) { return ISO_NAME[iso] || iso || "—"; }
  function speciesRegionLabel(sp) {
    const explicit = String(sp?.region || "").trim();
    if (explicit && !["—", "–", "-", "未知", "待补"].includes(explicit)) return explicit;
    const countries = [...new Set(
      speciesOccurrences(sp?.id)
        .map(o => o.country || countryName(o.countryIso))
        .filter(name => name && name !== "—")
    )];
    return countries.length ? countries.join("、") : "分布地区待补";
  }
  function parseOtherNames(value) {
    const raw = Array.isArray(value) ? value : String(value || "").split(/[\n,，;；、]+/);
    const seen = new Set();
    return raw
      .flatMap(item => String(item || "").split(/[\n,，;；、]+/))
      .map(item => item.trim())
      .filter(item => {
        if (!item) return false;
        const key = item.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }
  function speciesOtherNames(sp) {
    return parseOtherNames(sp?.otherNames || []);
  }
  function findCountryFeature(iso) { return GEO.countries.features.find(f => f.properties.iso === iso); }
  function normName(value) { return String(value || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function baseTaxonName(value) {
    return normName(value).replace(/\s*\([^)]*\)\s*$/, "").trim();
  }
  function editDistance(a, b) {
    a = String(a || ""); b = String(b || "");
    const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) rows[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        rows[i][j] = Math.min(
          rows[i - 1][j] + 1,
          rows[i][j - 1] + 1,
          rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return rows[a.length][b.length];
  }
  function sameTaxonName(a, b) {
    const ba = baseTaxonName(a);
    const bb = baseTaxonName(b);
    if (!ba || !bb) return false;
    if (ba === bb) return true;
    const ea = ba.replace(/^a\.\s*/, "");
    const eb = bb.replace(/^a\.\s*/, "");
    return ea.length > 5 && eb.length > 5 && editDistance(ea, eb) <= 2;
  }
  function findRiverFeature(name) {
    const key = normName(name);
    return GEO.rivers.features.find(f =>
      normName(f.properties.name) === key || normName(f.properties.name_zh) === key
    );
  }
  function riverDisplayName(feature) {
    const p = feature?.properties || {};
    return hasChinese(p.name_zh) ? p.name_zh : (RIVER_ZH_EXTRA[p.name] || p.name || "未命名河段");
  }

  function guessCountry(lat, lng) {
    let best = "";
    let bestArea = Infinity;
    GEO.countries.features.forEach(f => {
      const layer = countryLayers.get(f.properties.iso);
      if (!layer) return;
      const b = layer.getBounds();
      if (b.contains([lat, lng])) {
        const area = (b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest());
        if (area < bestArea) { bestArea = area; best = f.properties.iso; }
      }
    });
    return best;
  }

  /* ------------------------------------------------------------------ */
  /* persistence                                                         */
  /* ------------------------------------------------------------------ */
  function setSaveState(kind, text) {
    const el = $("#save-state");
    if (!el) return;
    el.className = "save-state" + (kind ? ` ${kind}` : "");
    el.innerHTML = `<i></i>${escapeHtml(text)}`;
  }

  function writeLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  }

  function flushLocalStateSync() {
    const stamp = nowIso();
    state.project.updatedAt = stamp;
    state.meta.updatedAt = stamp;
    const ok = writeLocalState();
    idbPut(state).catch(() => {});
    return ok;
  }

  async function persistState(options = {}) {
    const stamp = nowIso();
    state.project.updatedAt = stamp;
    state.meta.updatedAt = stamp;

    // Write the primary copy first so a slow/blocked IndexedDB never prevents
    // the ordinary local save.
    let localOk = writeLocalState();
    let backupOk = false;
    let backupPending = false;
    const backupPromise = idbPut(state);
    try {
      const result = await Promise.race([
        backupPromise,
        new Promise(resolve => setTimeout(() => resolve("timeout"), 2500))
      ]);
      if (result === "timeout") {
        backupPending = true;
        backupPromise.then(() => {
          if (localOk) setSaveState("", "已保存 · 已备份");
          else setSaveState("warn", "已保存到本机备份");
        }).catch(() => {});
      } else {
        backupOk = true;
      }
    } catch (err) {
      console.warn("IndexedDB 备份失败", err);
    }

    // A stale oversized localStorage value can make setItem fail even when the
    // new value would fit. Only remove it after the IndexedDB copy is safe.
    if (!localOk && backupOk) {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      localOk = writeLocalState();
    }

    if (localOk) {
      setSaveState("", backupOk ? "已保存 · 已备份" : backupPending ? "已保存 · 备份中" : "已保存（无备份）");
      const stampEl = $("#update-stamp");
      if (stampEl) stampEl.textContent = formatDateTime(stamp);
    } else if (backupOk) {
      setSaveState("warn", "已保存到本机备份");
      if (!options.quiet) toast("本机主存储空间不足，已保存到 IndexedDB 备份。建议导出项目 JSON。", "warn", 5200);
    } else {
      setSaveState("error", "本地保存失败");
      if (!options.quiet) toast("本地存储与本机备份均不可用，请立即导出项目 JSON。", "error", 6000);
    }
    return { localOk, backupOk, backupPending };
  }

  function saveState(options = {}) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { persistState(options); }, 120);
  }

  async function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (map) {
      const c = map.getCenter();
      state.settings.view = { lat: c.lat, lng: c.lng, zoom: map.getZoom() };
    }
    const result = await persistState({ quiet: true });
    if (result.localOk && result.backupOk) toast("已保存到本机，并写入本机备份。", "ok", 2400);
    else if (result.localOk && result.backupPending) toast("已保存到本机，本机备份仍在写入。", "ok", 2800);
    else if (result.localOk) toast("已保存到本机（本机备份暂不可用）。", "ok", 3000);
    else if (result.backupOk) toast("主存储空间不足，已保存到本机备份。建议导出项目 JSON。", "warn", 5200);
    else toast("保存失败：本机存储不可用，请立即导出项目 JSON。", "error", 5200);
    try {
      await autoBackupExports();
      toast("已自动备份项目 JSON、鱼点 CSV 与 GeoJSON。", "ok", 3600);
    } catch (error) {
      console.error(error);
      toast("自动备份失败，请使用“数据 → 导出”。", "warn", 4200);
    }
    return result.localOk || result.backupOk;
  }

  async function autoBackupExports() {
    await Promise.all([
      exportProject({ quiet: true, backup: true }),
      exportCSV({ quiet: true, backup: true }),
      exportGeoJSON({ quiet: true, backup: true })
    ]);
  }

  function scheduleViewSave() {
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => {
      if (!map) return;
      const c = map.getCenter();
      state.settings.view = { lat: c.lat, lng: c.lng, zoom: map.getZoom() };
      saveState({ quiet: true });
    }, 600);
  }

  /* ------------------------------------------------------------------ */
  /* toast / modal                                                       */
  /* ------------------------------------------------------------------ */
  function toast(message, kind = "info", ms = 3800) {
    const stack = $("#toast-stack");
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    const iconName = kind === "ok" ? "check" : kind === "warn" || kind === "error" ? "warning" : "info";
    el.innerHTML = `${icon(iconName)}<span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 240);
    }, ms);
  }

  function openModal(options) {
    const root = $("#modal-root");
    clearTimeout(modalCloseTimer);
    modalCloseTimer = null;
    const size = options.size || "";
    const modalClass = options.modalClass ? ` ${options.modalClass}` : "";
    root.innerHTML = `
      <div class="modal-backdrop" role="presentation">
        <div class="modal ${size}${modalClass}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <div class="modal-icon">${icon(options.icon || "info")}</div>
            <div class="modal-head-text">
              <h2 id="modal-title">${escapeHtml(options.title || "")}</h2>
              ${options.subtitle ? `<p>${escapeHtml(options.subtitle)}</p>` : ""}
            </div>
            <button class="modal-x" type="button" data-close aria-label="关闭">${icon("close")}</button>
          </div>
          <div class="modal-body">${options.body || ""}</div>
          ${options.footer ? `<div class="modal-foot">${options.footer}</div>` : ""}
        </div>
      </div>`;
    const backdrop = root.firstElementChild;
    modalOnClose = options.onClose || null;
    requestAnimationFrame(() => backdrop.classList.add("open"));
    backdrop.addEventListener("mousedown", e => { if (e.target === backdrop) closeModal(); });
    $$("[data-close]", backdrop).forEach(b => b.addEventListener("click", closeModal));
    options.onMount?.(backdrop);
    setTimeout(() => {
      const focusTarget = options.focus || $("[autofocus]", backdrop);
      if (focusTarget) focusTarget.focus();
    }, 30);
    return backdrop;
  }

  function closeModal() {
    const root = $("#modal-root");
    const backdrop = root.firstElementChild;
    if (!backdrop) return;
    backdrop.classList.remove("open");
    clearTimeout(modalCloseTimer);
    modalCloseTimer = setTimeout(() => {
      if (root.firstElementChild === backdrop) root.innerHTML = "";
    }, 180);
    const cb = modalOnClose;
    modalOnClose = null;
    cb?.();
  }

  function confirmDialog(options) {
    openModal({
      title: options.title,
      icon: options.icon || "warning",
      size: "narrow",
      subtitle: options.subtitle,
      body: `<p style="margin:4px 0 2px;font-size:14px;line-height:1.7;color:#3d4a5c">${options.message}</p>`,
      footer: `<button class="secondary-btn" type="button" data-close>取消</button>
               <button class="danger-btn" type="button" id="confirm-action">${escapeHtml(options.confirmText || "确认")}</button>`,
      onMount(backdrop) {
        $("#confirm-action", backdrop).addEventListener("click", () => {
          closeModal();
          options.onConfirm?.();
        });
      }
    });
  }

  function showFormError(form, message) {
    let el = $(".form-error", form);
    if (!el) {
      el = document.createElement("div");
      el.className = "form-error";
      form.appendChild(el);
    }
    el.textContent = message;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /* ------------------------------------------------------------------ */
  /* map init                                                            */
  /* ------------------------------------------------------------------ */
  const BASEMAPS = {
    "esri-street": {
      name: "Esri 街道", sub: "Street Map", cls: "bm-esri-street", badge: "推荐",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      maxZoom: 19, attribution: "Tiles © Esri", dark: false
    },
    "esri-imagery": {
      name: "Esri 卫星混合", sub: "Imagery + labels", cls: "bm-esri-sat", badge: "推荐",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      labelUrl: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      maxZoom: 19, attribution: "Tiles © Esri, Maxar, Earthstar Geographics", dark: true
    },
    minimal: {
      name: "极简水系", sub: "Offline friendly", cls: "bm-minimal", badge: "离线",
      url: null, maxZoom: 10, attribution: "水系底图 · Natural Earth", dark: false
    }
  };

  function initMap() {
    map = L.map("map", {
      zoomControl: false,
      minZoom: 3,
      maxZoom: 12,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      maxBoundsViscosity: 0.55,
      attributionControl: false,
      preferCanvas: false
    });

    const saved = state.settings.view;
    const applyInitialView = () => {
      if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
        map.setView([saved.lat, saved.lng], clamp(saved.zoom || 4, 3, 12), { animate: false });
      } else {
        map.fitBounds([[-56.5, -82], [12.5, -34]], { padding: [10, 10], animate: false });
        // fitBounds 会受容器宽高比影响；固定以大陆几何中心呈现，避免大陆偏到画面一侧。
        map.setView([-23, -58.5], map.getZoom(), { animate: false });
      }
    };
    applyInitialView();

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 90 }).addTo(map);
    L.control.attribution({ position: "bottomright", prefix: '<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>' }).addTo(map);

    ["countriesPane", "riversPane", "riverLabelsPane", "portsPane", "fishPane", "countryLabelsPane", "customPane"].forEach((name, i) => {
      map.createPane(name);
      map.getPane(name).style.zIndex = 405 + i * 12;
    });

    buildCountries();
    buildRivers();
    buildCountryLabels();
    buildPorts();
    buildFish();
    buildCustomRivers();
    applyLayerVisibility();

    map.on("zoomend", () => {
      updateZoomClasses();
      updateRiverStyles();
      updateCountryZoomStyles();
      $("#zoom-readout").textContent = map.getZoom().toFixed(1).replace(/\.0$/, "");
      scheduleViewSave();
    });
    map.on("moveend", scheduleViewSave);
    map.on("mousemove", e => {
      $("#coord-readout").textContent = formatLatLng(e.latlng.lat, e.latlng.lng);
    });
    map.on("click", onMapClick);
    map.getContainer().addEventListener("click", handlePickClick, true);
    map.on("dblclick", () => {
      if (drawing) {
        // 双击仍保留为缩放；绘制用“完成绘制”按钮结束。
      }
    });

    updateZoomClasses();
    $("#zoom-readout").textContent = map.getZoom().toFixed(1).replace(/\.0$/, "");
    updateFishReadout();

    // 布局稳定后重新测量；否则 Leaflet 的 SVG 渲染器可能在 0×0 容器中初始化。
    const settleMap = () => {
      if (!map) return;
      map.invalidateSize();
      applyInitialView();
      updateZoomClasses();
      updateRiverStyles();
      updateCountryZoomStyles();
      $("#zoom-readout").textContent = map.getZoom().toFixed(1).replace(/\.0$/, "");
    };
    requestAnimationFrame(settleMap);
    setTimeout(settleMap, 350);
    window.addEventListener("load", settleMap, { once: true });
    window.__SA_ATLAS__ = { map, get state() { return state; } };
  }

  function buildCountries() {
    countriesLayer = L.geoJSON(GEO.countries, {
      pane: "countriesPane",
      style: feature => countryStyleForZoom(feature),
      onEachFeature(feature, layer) {
        countryLayers.set(feature.properties.iso, layer);
        layer.on("mouseover", () => {
          if (editMode && addType) return;
          layer.setStyle({ weight: 2, opacity: 1, fillOpacity: activeBasemap === "minimal" ? 0.62 : 0.2 });
          layer.bringToFront();
        });
        layer.on("mouseout", () => layer.setStyle(countryStyleForZoom(feature)));
        layer.on("click", e => {
          L.DomEvent.stopPropagation(e);
          openCountryDetail(feature.properties.iso);
          if (isTablet()) sidebar.classList.remove("open");
        });
      }
    }).addTo(map);
  }

  function countryStyle(feature) {
    const iso = feature.properties.iso;
    const colors = {
      BRA: "#4f9d69", ARG: "#6c8fc7", CHL: "#c98b5e", PER: "#c7a34b", COL: "#7e6bc4",
      VEN: "#c96a6a", ECU: "#4fa6a0", BOL: "#b98a4d", PRY: "#8b9c5a", URY: "#6a9db8",
      GUY: "#7fa55a", SUR: "#a67c52", GUF: "#8c7bb5", FLK: "#7286a0"
    };
    const fill = activeBasemap === "minimal" ? "#f4efdf" : (colors[iso] || "#7d8fa3");
    if (activeBasemap === "minimal") {
      return { color: "#8ea6b2", weight: 1.1, opacity: .9, fillColor: fill, fillOpacity: .5, lineCap: "round", lineJoin: "round" };
    }
    if (activeBasemap === "esri-imagery") {
      return { color: "#ffffff", weight: 1.2, opacity: .88, fillColor: fill, fillOpacity: .05, lineCap: "round", lineJoin: "round" };
    }
    return { color: "#8997a6", weight: 1.1, opacity: .62, fillColor: fill, fillOpacity: .07, lineCap: "round", lineJoin: "round" };
  }

  function countryStyleForZoom(feature) {
    const style = countryStyle(feature);
    if (map && map.getZoom() >= 6) {
      style.weight = 0.7;
      style.opacity = 0.32;
      style.fillOpacity = Math.min(style.fillOpacity, 0.045);
    }
    return style;
  }

  function buildCountryLabels() {
    countryLabelsLayer = L.layerGroup();
    GEO.countries.features.forEach(feature => {
      const p = feature.properties;
      const label = p.label || [ -60, -15 ];
      const b = L.geoJSON(feature).getBounds();
      const size = b.getNorth() - b.getSouth();
      const cls = size > 18 ? "" : size > 7 ? "small" : "tiny";
      const m = L.marker([label[1], label[0]], {
        pane: "countryLabelsPane",
        interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<div class="country-label ${cls}"><strong>${escapeHtml(p.name_zh)}</strong><span>${escapeHtml(p.name_en)}</span></div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        })
      });
      countryLabelsLayer.addLayer(m);
    });
  }

  function riverWeight(rank) {
    return rank <= 1 ? 4.0 : rank <= 3 ? 2.9 : rank <= 6 ? 1.65 : 1.05;
  }

  function riverStyle(feature, casing = false) {
    const rank = feature.properties.rank || 8;
    if (feature.properties.kind === "hydro") {
      return {
        pane: "riversPane",
        color: casing ? "#f2fbff" : "#3f9fba",
        weight: casing ? 1.5 : 0.7,
        opacity: casing ? 0.24 : 0.48,
        lineCap: "round",
        lineJoin: "round",
        interactive: false
      };
    }
    return {
      pane: casing ? "riversPane" : "riversPane",
      color: casing ? "#ffffff" : rank <= 2 ? "#075d78" : "#2587a3",
      weight: casing ? riverWeight(rank) + 2.1 : riverWeight(rank),
      opacity: casing ? 0.55 : 0.96,
      lineCap: "round",
      lineJoin: "round",
      interactive: !casing
    };
  }

  function applyRiverStyle(layer) {
    if (!layer?.feature) return;
    const z = map ? map.getZoom() : 4;
    const props = layer.feature.properties || {};
    if (props.kind === "hydro") {
      layer.setStyle({
        color: "#3f9fba",
        weight: z >= 7 ? 0.8 : z >= 5 ? 0.65 : 0.55,
        opacity: z >= 7 ? 0.62 : z >= 5 ? 0.46 : 0.3
      });
      return;
    }
    const rank = props.rank || 8;
    const visible = z >= 7 ? 1 : z >= 5 ? (rank <= 6 ? 1 : 0.28) : rank <= 3 ? 1 : 0.14;
    const base = riverStyle(layer.feature, false);
    layer.setStyle({
      color: base.color,
      weight: base.weight * (z >= 6 ? 1 : z >= 5 ? 0.92 : 0.82),
      opacity: visible,
      lineCap: "round",
      lineJoin: "round"
    });
  }

  function riverLabelPoint(feature) {
    const geom = feature.geometry || {};
    const lines = geom.type === "MultiLineString" ? geom.coordinates : geom.type === "LineString" ? [geom.coordinates] : [];
    let best = null, bestLen = -1;
    lines.forEach(line => {
      let total = 0;
      for (let i = 1; i < line.length; i++) {
        total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      }
      if (total > bestLen) { bestLen = total; best = line; }
    });
    if (!best || best.length < 2) return null;
    let half = bestLen / 2, idx = 1;
    for (; idx < best.length; idx++) {
      const seg = Math.hypot(best[idx][0] - best[idx - 1][0], best[idx][1] - best[idx - 1][1]);
      if (seg >= half) break;
      half -= seg;
    }
    idx = Math.min(idx, best.length - 1);
    const a = best[idx - 1], b = best[idx];
    const t = Math.hypot(b[0] - a[0], b[1] - a[1]) ? half / Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
    const lng = a[0] + (b[0] - a[0]) * t;
    const lat = a[1] + (b[1] - a[1]) * t;
    let rot = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    if (rot > 90) rot -= 180;
    if (rot < -90) rot += 180;
    return { lat, lng, rot: Math.round(rot), length: bestLen };
  }

  function autoRiverLabels() {
    const known = new Set((SEED.riverLabels || []).map(x => x.name.replace(/\s+/g, " ").trim().toLowerCase()));
    const found = new Map();
    (GEO.rivers?.features || []).forEach(feature => {
      const name = String(feature.properties?.name || "").replace(/\s+/g, " ").trim();
      if (!name || known.has(name.toLowerCase())) return;
      const point = riverLabelPoint(feature);
      if (!point) return;
      const key = name.toLowerCase();
      if (!found.has(key) || point.length > found.get(key).length) {
        const zh = hasChinese(feature.properties?.name_zh) ? feature.properties.name_zh : (RIVER_ZH_EXTRA[name] || name);
        found.set(key, { name, zh, lat: point.lat, lng: point.lng, rot: point.rot, length: point.length });
      }
    });
    return [...found.values()];
  }

  function buildRivers() {
    const riverFeatures = (GEO.rivers?.features || []).concat(HYDRO.features || []);
    const riverCollection = { type: "FeatureCollection", features: riverFeatures };
    riverCasing = L.geoJSON(riverCollection, {
      pane: "riversPane", interactive: false,
      style: feature => riverStyle(feature, true)
    });
    riverCore = L.geoJSON(riverCollection, {
      pane: "riversPane",
      style: feature => riverStyle(feature, false),
      onEachFeature(feature, layer) {
        if (feature.properties.kind === "hydro" || !feature.properties.name) return;
        layer.on("mouseover", () => {
          layer.setStyle({ color: "#f59e0b", weight: riverWeight(feature.properties.rank) + 1.8, opacity: 1 });
        });
        layer.on("mouseout", () => applyRiverStyle(layer));
        layer.on("click", e => {
          L.DomEvent.stopPropagation(e);
          openRiverDetail(feature.properties.name);
        });
      }
    });
    riversGroup = L.layerGroup([riverCasing, riverCore]);

    riverLabelsLayer = L.layerGroup();
    (SEED.riverLabels || []).forEach(item => {
      const marker = L.marker([item.lat, item.lng], {
        pane: "riverLabelsPane",
        interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<span class="river-label r${item.rank || 2}" style="--rot:${item.rot || 0}deg"><span class="rl-zh">${escapeHtml(item.zh)}</span><span class="rl-en">${escapeHtml(item.name)}</span></span>`,
          iconSize: [0, 0], iconAnchor: [0, 0]
        })
      });
      riverLabelsLayer.addLayer(marker);
    });
    autoRiverLabels().forEach(item => {
      const marker = L.marker([item.lat, item.lng], {
        pane: "riverLabelsPane",
        interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<span class="river-label r3" style="--rot:${item.rot || 0}deg"><span class="rl-zh">${escapeHtml(item.zh)}</span><span class="rl-en">${escapeHtml(item.name)}</span></span>`,
          iconSize: [0, 0], iconAnchor: [0, 0]
        })
      });
      riverLabelsLayer.addLayer(marker);
    });
  }

  function updateRiverStyles() {
    if (!riverCore || !map) return;
    const z = map.getZoom();
    riverCore.eachLayer(layer => applyRiverStyle(layer));
    riverCasing.eachLayer(layer => {
      if (layer.feature?.properties?.kind === "hydro") {
        layer.setStyle({ opacity: z >= 6 ? 0.2 : z >= 5 ? 0.14 : 0.08, weight: 1.5 });
        return;
      }
      const rank = layer.feature.properties.rank || 8;
      const visible = z >= 7 ? 1 : z >= 5 ? (rank <= 6 ? 0.7 : 0.14) : rank <= 3 ? 0.62 : 0.07;
      layer.setStyle({ opacity: visible, weight: riverWeight(rank) + 2.1 });
    });
  }

  function updateCountryZoomStyles() {
    if (!countriesLayer) return;
    countriesLayer.eachLayer(layer => {
      if (layer.feature) layer.setStyle(countryStyleForZoom(layer.feature));
    });
  }

  function buildPorts() {
    if (portsLayer) map.removeLayer(portsLayer);
    portsLayer = L.layerGroup();
    markers.ports.clear();
    state.ports.forEach(port => {
      const marker = L.marker([+port.lat, +port.lng], {
        pane: "portsPane",
        draggable: true,
        autoPan: true,
        icon: L.divIcon({
          className: "",
          html: `<div class="port-marker rank-${port.rank || 2} ${KEY_PORTS.has(port.id) ? "key-port" : ""}" data-id="${escapeAttr(port.id)}">
                   <span class="port-dot">${icon("anchor")}</span>
                   <span class="port-label">${escapeHtml(port.name)}${port.nameEn ? `<em>${escapeHtml(port.nameEn)}</em>` : ""}</span>
                 </div>`,
          iconSize: [13, 13], iconAnchor: [6, 6]
        })
      });
      marker.portId = port.id;
      marker.on("click", e => {
        L.DomEvent.stopPropagation(e);
        openPortDetail(port.id);
      });
      marker.on("dragend", () => {
        const p = getPort(port.id);
        if (!p) return;
        const ll = marker.getLatLng();
        p.lat = +ll.lat.toFixed(5); p.lng = +ll.lng.toFixed(5);
        saveState();
        toast(`已移动「${p.name}」到 ${formatLatLng(p.lat, p.lng)}`, "ok");
        if (selected?.type === "port" && selected.id === p.id) openPortDetail(p.id);
      });
      marker.dragging?.disable();
      markers.ports.set(port.id, marker);
      portsLayer.addLayer(marker);
    });
    if (state.settings.layers.ports) portsLayer.addTo(map);
    syncDragging();
    syncPortLabelVisibility();
  }

  function buildFish() {
    if (fishLayer) map.removeLayer(fishLayer);
    fishLayer = L.layerGroup();
    markers.fish.clear();
    state.occurrences.forEach((occ, index) => {
      const sp = getSpecies(occ.speciesId);
      if (!sp) return;
      const tl = occ.typeLocalityId ? getTypeLocality(occ.typeLocalityId) : null;
      const labelSide = occ.labelSide || (index % 2 ? "left" : "right");
      const group = groupStyle(sp);
      const marker = L.marker([+occ.lat, +occ.lng], {
        pane: "fishPane",
        draggable: true,
        autoPan: true,
        riseOnHover: true,
        zIndexOffset: 300,
        icon: L.divIcon({
          className: "",
          html: `<div class="fish-marker group-shape-${escapeAttr(group.shape)} label-${escapeAttr(labelSide)} ${tl ? "is-type-locality" : ""}" data-id="${escapeAttr(occ.id)}" data-group="${escapeAttr(group.symbol)}" style="--c:${escapeAttr(group.color)}" title="${escapeAttr(group.key)}">
                   <span class="fish-dot precision-${escapeAttr(occ.precision || "unverified")}" data-group-symbol="${escapeAttr(group.symbol)}">${icon("fish")}</span>
                   <span class="fish-label"><strong>${escapeHtml(sp.name)}</strong><span>${escapeHtml(sp.scientific)}</span></span>
                 </div>`,
          iconSize: [18, 18], iconAnchor: [9, 9]
        })
      });
      marker.occId = occ.id;
      marker.on("click", e => {
        L.DomEvent.stopPropagation(e);
        openOccurrenceDetail(occ.id);
      });
      marker.on("dragend", () => {
        const o = getOccurrence(occ.id);
        if (!o) return;
        const ll = marker.getLatLng();
        o.lat = +ll.lat.toFixed(5); o.lng = +ll.lng.toFixed(5);
        o.updatedAt = nowIso();
        if (o.precision === "exact") o.precision = "unverified";
        saveState();
        toast(`坐标已更新为 ${formatLatLng(o.lat, o.lng)}；精确度已标记为待核实。`, "ok", 4800);
        buildFish();
        if (selected?.type === "occurrence" && selected.id === o.id) openOccurrenceDetail(o.id);
      });
      marker.dragging?.disable();
      markers.fish.set(occ.id, marker);
      fishLayer.addLayer(marker);
    });
    if (state.settings.layers.fish) fishLayer.addTo(map);
    syncDragging();
    syncFishVisibility();
    syncFishLabelVisibility();
  }

  function syncDragging() {
    if (!map) return;
    [...markers.fish.values(), ...markers.ports.values()].forEach(marker => {
      if (!marker.dragging) return;
      if (editMode) marker.dragging.enable();
      else marker.dragging.disable();
    });
  }

  function buildCustomRivers() {
    if (customRiversLayer) map.removeLayer(customRiversLayer);
    customRiversLayer = L.layerGroup();
    state.customRivers.forEach(r => {
      if (!Array.isArray(r.coords) || r.coords.length < 2) return;
      const latlngs = r.coords.map(c => [c[0], c[1]]);
      const line = L.polyline(latlngs, {
        pane: "customPane", color: "#c0841a", weight: 3.2,
        opacity: 0.95, dashArray: "6 4", lineCap: "round"
      });
      line.on("click", e => {
        L.DomEvent.stopPropagation(e);
        openCustomRiverDetail(r.id);
      });
      line.on("mouseover", () => line.setStyle({ color: "#f59e0b", weight: 4.4 }));
      line.on("mouseout", () => line.setStyle({ color: "#c0841a", weight: 3.2 }));
      customRiversLayer.addLayer(line);
      const mid = latlngs[Math.floor(latlngs.length / 2)];
      const label = L.marker(mid, {
        pane: "customPane", interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<span class="custom-river-label">${escapeHtml(r.nameZh || r.name)}</span>`,
          iconSize: [0, 0], iconAnchor: [0, 0]
        })
      });
      customRiversLayer.addLayer(label);
    });
    customRiversLayer.addTo(map);
  }

  function applyLayerVisibility() {
    if (!map) return;
    const layers = state.settings.layers;
    toggleMapLayer(countriesLayer, layers.countries);
    toggleMapLayer(countryLabelsLayer, layers.countryLabels);
    toggleMapLayer(riversGroup, layers.rivers);
    toggleMapLayer(riverLabelsLayer, layers.riverLabels);
    toggleMapLayer(portsLayer, layers.ports);
    toggleMapLayer(fishLayer, layers.fish);
    syncDragging();
    syncPortLabelVisibility();
    syncFishLabelVisibility();
  }

  function toggleMapLayer(layer, visible) {
    if (!layer) return;
    if (visible && !map.hasLayer(layer)) layer.addTo(map);
    if (!visible && map.hasLayer(layer)) map.removeLayer(layer);
  }

  function syncPortLabelVisibility() {
    mapEl.classList.toggle("hide-port-labels", !state.settings.layers.portLabels);
  }
  function syncFishLabelVisibility() {
    mapEl.classList.toggle("hide-fish-labels", !state.settings.layers.fishLabels);
  }

  function syncFishVisibility() {
    state.occurrences.forEach(occ => {
      const marker = markers.fish.get(occ.id);
      if (!marker) return;
      const visible = state.settings.speciesVisible[occ.speciesId] !== false;
      const el = marker.getElement();
      if (el) {
        el.style.opacity = visible ? "1" : "0";
        el.style.pointerEvents = visible ? "" : "none";
      }
    });
  }

  function updateZoomClasses() {
    if (!map) return;
    const z = Math.max(3, Math.ceil(map.getZoom()));
    for (let i = 3; i <= 9; i++) mapEl.classList.toggle(`zoom-${i}`, z === i);
    mapEl.classList.toggle("zoom-9", z >= 9);
  }

  function updateFishReadout() {
    const visiblePoints = state.occurrences.filter(o => state.settings.speciesVisible[o.speciesId] !== false);
    $("#fish-readout").textContent = `${visiblePoints.length} 个鱼点`;
  }

  /* ------------------------------------------------------------------ */
  /* basemap                                                             */
  /* ------------------------------------------------------------------ */
  function initBasemap() {
    const saved = BASEMAPS[state.settings.basemap] ? state.settings.basemap : "esri-street";
    setBasemap(saved, { silent: true });
    $("#basemap-badge").textContent = BASEMAPS[saved].name;
    $("#basemap-note").textContent = saved === "minimal"
      ? "极简水系不依赖在线瓦片，适合离线使用。"
      : "在线底图需要网络；瓦片不可达时可切换到极简水系。";
  }

  function setBasemap(id, options = {}) {
    if (!BASEMAPS[id]) id = "esri-street";
    activeBasemap = id;
    const cfg = BASEMAPS[id];
    const token = ++basemapToken;
    if (activeTile) { map.removeLayer(activeTile); activeTile = null; }
    if (activeLabelTile) { map.removeLayer(activeLabelTile); activeLabelTile = null; }

    mapEl.classList.toggle("minimal-basemap", id === "minimal");
    mapEl.classList.toggle("dark-basemap", !!cfg.dark);

    if (cfg.url) {
      let tileErrors = 0;
      activeTile = L.tileLayer(cfg.url, {
        subdomains: cfg.subdomains || "abc",
        maxZoom: cfg.maxZoom || 19,
        attribution: cfg.attribution || "",
        crossOrigin: false,
        detectRetina: false
      });
      activeTile.on("tileerror", () => {
        if (token !== basemapToken || id === "minimal") return;
        tileErrors += 1;
        if (tileErrors >= 5) {
          setBasemap("minimal", { silent: true, auto: true });
          $("#basemap-note").textContent = "在线瓦片连续加载失败，已自动切换至极简水系。";
          toast("在线瓦片加载失败，已自动切换至极简水系。", "warn", 6000);
        }
      });
      activeTile.addTo(map);
      activeTile.bringToBack();
      if (cfg.labelUrl) {
        activeLabelTile = L.tileLayer(cfg.labelUrl, { maxZoom: cfg.maxZoom || 19, attribution: "" });
        activeLabelTile.addTo(map);
      }
    }

    if (countriesLayer) updateCountryZoomStyles();

    if (!options.silent) {
      state.settings.basemap = id;
      state.settings.basemapChosen = true;
      saveState({ quiet: true });
    } else if (!options.auto) {
      state.settings.basemap = id;
    }

    updateBasemapUI(id, options.auto);
  }

  function updateBasemapUI(id, auto = false) {
    const cfg = BASEMAPS[id] || BASEMAPS["esri-street"];
    const badge = $("#basemap-badge");
    if (badge) badge.textContent = `${cfg.name}${auto ? "（自动切换）" : ""}`;
    const live = $("#basemap-live");
    if (live) live.className = "live-dot" + (id === "minimal" ? " warn" : "");
    if (basemapGridEl) {
      $$(".basemap-card", basemapGridEl).forEach(card => card.classList.toggle("active", card.dataset.basemap === id));
    }
    const statusDot = $(".status-dot");
    if (statusDot) statusDot.className = "status-dot" + (id === "minimal" ? " warn" : "");
  }

  function renderBasemapGrid() {
    basemapGridEl = $("#basemap-grid");
    if (!basemapGridEl) return;
    basemapGridEl.innerHTML = Object.entries(BASEMAPS).map(([id, cfg]) => `
      <button class="basemap-card ${cfg.cls} ${id === activeBasemap ? "active" : ""}" data-basemap="${id}" type="button" title="${escapeAttr(cfg.name)}">
        <span class="bm-swatch"></span>
        <span class="bm-badge">${escapeHtml(cfg.badge)}</span>
        <span class="bm-label">${escapeHtml(cfg.name)}<span class="bm-sub">${escapeHtml(cfg.sub)}</span></span>
      </button>`).join("");
  }

  /* ------------------------------------------------------------------ */
  /* sidebar                                                             */
  /* ------------------------------------------------------------------ */
  const LAYER_DEFS = [
    { key: "countries", icon: "globe", title: "国家与地区", sub: "14 个国家 / 地区边界" },
    { key: "countryLabels", icon: "pin", title: "国家名称", sub: "中文 + English" },
    { key: "rivers", icon: "river", title: "主要河流", sub: "Natural Earth 1:10m + 追加河段" },
    { key: "riverLabels", icon: "river", title: "河流名称", sub: "亚马孙、巴拉那、奥里诺科…" },
    { key: "ports", icon: "anchor", title: "港口城市", sub: "海港、河港与河口港" },
    { key: "portLabels", icon: "pin", title: "港口名称", sub: "按缩放级别显示" },
    { key: "fish", icon: "fish", title: "鱼类分布点", sub: "按类群配色与符号" },
    { key: "fishLabels", icon: "pin", title: "鱼点名称", sub: "地名 / 产地标签" }
  ];

  function renderSidebar() {
    renderLayerList();
    renderSpeciesList();
    $("#layer-count").textContent = `${state.occurrences.length} 点`;
    $("#update-stamp").textContent = formatDateTime(state.project.updatedAt);
    $("#fish-readout").textContent = `${state.occurrences.length} 个鱼点`;
    if ($("#welcome-count")) $("#welcome-count").textContent = state.occurrences.length;
    if ($("#welcome-species")) $("#welcome-species").textContent = state.species.length;
    if ($("#tomc-count")) $("#tomc-count").textContent = TOMC.count || "—";
    if ($("#copyright-line")) $("#copyright-line").textContent = "版权所有 © 短鲷视野 · Vince Pao";
  }

  function renderLayerList() {
    layerListEl = $("#layer-list");
    layerListEl.innerHTML = LAYER_DEFS.map(def => {
      const on = !!state.settings.layers[def.key];
      return `<button class="layer-row ${on ? "on" : ""}" data-layer="${def.key}" type="button" aria-pressed="${on}">
        <span class="layer-icon">${icon(def.icon)}</span>
        <span class="layer-text"><strong>${def.title}</strong><span>${def.sub}</span></span>
        <span class="switch" aria-hidden="true"></span>
      </button>`;
    }).join("");
  }

  function foldSearchText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function normalizeFilterText(value) {
    let text = String(value || "").trim();
    if (text && localeSimplifier) {
      try { text = localeSimplifier(text); } catch { /* keep original */ }
    }
    return foldSearchText(text);
  }

  function renderSpeciesList() {
    speciesListEl = $("#species-list");
    if (!state.species.length) {
      speciesListEl.innerHTML = `<div class="micro-note">还没有鱼种。点击“新增鱼种”开始建立自己的分布库。</div>`;
      return;
    }
    const rawQuery = $("#species-filter")?.value ?? speciesFilter;
    speciesFilter = rawQuery;
    const q = normalizeFilterText(rawQuery);
    const filtered = state.species.filter(sp => !q ||
      [sp.name, sp.scientific, sp.group, sp.code, sp.region, ...speciesOtherNames(sp)].filter(Boolean).join(" ").toLowerCase().includes(q)
    ).sort((a, b) => String(a.scientific || a.name || "").replace(/\s+/g, " ").trim()
      .localeCompare(String(b.scientific || b.name || "").replace(/\s+/g, " ").trim(), "en", { sensitivity: "base" }));
    const totalPages = Math.max(1, Math.ceil(filtered.length / SPECIES_PAGE_SIZE));
    speciesPageCount = totalPages;
    speciesPage = Math.min(Math.max(1, speciesPage), totalPages);
    const start = (speciesPage - 1) * SPECIES_PAGE_SIZE;
    const shown = filtered.slice(start, start + SPECIES_PAGE_SIZE);
    const status = $("#species-filter-status");
    const clear = $("#species-filter-clear");
    if (status) status.textContent = q
      ? (filtered.length ? `找到 ${filtered.length} 个鱼种 · 第 ${speciesPage} / ${totalPages} 页` : "没有匹配的鱼种")
      : "";
    if (clear) clear.hidden = !rawQuery.trim();
    if (!filtered.length) {
      speciesListEl.innerHTML = `<div class="micro-note">没有匹配的鱼种。可清空筛选或新增鱼种。</div>`;
      return;
    }
    speciesListEl.innerHTML = shown.map(sp => {
      const visible = state.settings.speciesVisible[sp.id] !== false;
      const cover = coverImage(sp);
      const group = groupStyle(sp);
      const region = speciesRegionLabel(sp);
      return `<div class="species-card ${visible ? "" : "is-hidden"}" style="--sp-color:${escapeAttr(group.color)};--sp-soft:${escapeAttr(group.color)}22" title="类群：${escapeAttr(group.key)}">
        <span class="species-color"></span>
        ${cover ? `<span class="species-thumb"><img src="${escapeAttr(imageThumb(cover))}" alt="${escapeAttr(sp.name)}"></span>` : ""}
        <button class="species-main" data-species="${escapeAttr(sp.id)}" type="button">
          <strong>${escapeHtml(sp.name)}</strong>
          <em>${escapeHtml(sp.scientific)}</em>
          <span class="species-meta">
            <span class="species-region" title="${escapeAttr(region)}">${escapeHtml(region)}</span>
          </span>
        </button>
        <button class="species-eye" data-species-toggle="${escapeAttr(sp.id)}" type="button" title="${visible ? "隐藏" : "显示"}该鱼种" aria-label="${visible ? "隐藏" : "显示"}${escapeAttr(sp.name)}">${icon(visible ? "eye" : "eye-off")}</button>
      </div>`;
    }).join("") + (totalPages > 1
      ? `<div class="species-pager">
           <button class="species-page-btn" data-species-page="prev" type="button" ${speciesPage <= 1 ? "disabled" : ""}>上一页</button>
           <span class="species-page-jump">第 <input class="species-page-input" data-species-page-input type="number" min="1" max="${totalPages}" value="${speciesPage}" aria-label="输入页码"> / ${totalPages} 页</span>
           <button class="species-page-btn" data-species-page="next" type="button" ${speciesPage >= totalPages ? "disabled" : ""}>下一页</button>
         </div>`
      : "");
  }

  function toggleLayer(key) {
    state.settings.layers[key] = !state.settings.layers[key];
    renderLayerList();
    applyLayerVisibility();
    saveState({ quiet: true });
  }

  function focusAllFish() {
    if (!state.occurrences.length) { toast("还没有鱼点，进入编辑模式添加第一条记录。", "warn"); return; }
    const pts = state.occurrences
      .filter(o => state.settings.speciesVisible[o.speciesId] !== false)
      .map(o => [o.lat, o.lng]);
    if (!pts.length) { toast("当前所有鱼种都被隐藏了。", "warn"); return; }
    map.flyToBounds(L.latLngBounds(pts), { padding: [70, 70], maxZoom: 6.4, duration: 0.9 });
    closeDetail();
  }

  function focusSpecies(id) {
    const sp = getSpecies(id);
    if (!sp) return;
    if (state.settings.speciesVisible[id] === false) {
      state.settings.speciesVisible[id] = true;
      renderSpeciesList();
      syncFishVisibility();
      saveState({ quiet: true });
    }
    openSpeciesDetail(id);
    const pts = speciesOccurrences(id).map(o => [o.lat, o.lng]);
    if (pts.length) map.flyToBounds(L.latLngBounds(pts), { padding: [90, 90], maxZoom: 7, duration: 0.9 });
    else toast(`「${sp.name}」还没有坐标，可在详情中新增。`, "info");
    if (isTablet()) sidebar.classList.remove("open");
  }

  /* ------------------------------------------------------------------ */
  /* detail panel                                                        */
  /* ------------------------------------------------------------------ */
  function openDetail(html) {
    if ($("#welcome-card") && !$("#welcome-card").hidden) dismissWelcome();
    detailContent.innerHTML = html;
    detailPanel.classList.add("open");
    detailPanel.setAttribute("aria-hidden", "false");
    detailScrim.hidden = !(isNarrow());
    detailContent.scrollTop = 0;
  }

  function closeDetail() {
    detailPanel.classList.remove("open");
    detailPanel.setAttribute("aria-hidden", "true");
    detailScrim.hidden = true;
    selected = null;
    document.querySelectorAll(".fish-marker.is-selected, .port-marker.is-selected").forEach(el => el.classList.remove("is-selected"));
  }

  function refreshDetail() {
    if (!selected) return;
    if (selected.type === "occurrence") openOccurrenceDetail(selected.id);
    if (selected.type === "species") openSpeciesDetail(selected.id);
    if (selected.type === "port") openPortDetail(selected.id);
    if (selected.type === "country") openCountryDetail(selected.id);
    if (selected.type === "river") openRiverDetail(selected.id);
    if (selected.type === "customRiver") openCustomRiverDetail(selected.id);
    if (selected.type === "taxon") openTaxonDetail(selected.id);
    if (selected.type === "typeLocality") openTypeLocalityDetail(selected.id);
  }

  function markSelection(type, id) {
    selected = { type, id };
    markers.fish.forEach((marker, key) => {
      const el = marker.getElement();
      if (el) el.querySelector(".fish-marker")?.classList.toggle("is-selected", type === "occurrence" && key === id);
    });
    markers.ports.forEach((marker, key) => {
      const el = marker.getElement();
      if (el) el.querySelector(".port-marker")?.classList.toggle("is-selected", type === "port" && key === id);
    });
  }

  function sourceBox(sourceId, note) {
    if (sourceId === "type-localities") return "";
    const s = getSource(sourceId);
    const title = s ? [s.account, s.title].filter(Boolean).join(" · ") : "用户补充记录";
    const link = safeUrl(s?.url);
    const url = link ? `<a href="${escapeAttr(link)}" target="_blank" rel="noopener">打开原文 ↗</a>` : "";
    return `<div class="source-box">
      <div class="src-line">${icon("database")} ${escapeHtml(title)} <span>${s?.type || "用户数据"}</span></div>
      <p>${escapeHtml(note || s?.note || "来源说明待补充。")} ${url}</p>
    </div>`;
  }

  function openOccurrenceDetail(id) {
    const occ = getOccurrence(id);
    if (!occ) return;
    const sp = getSpecies(occ.speciesId);
    if (!sp) return;
    markSelection("occurrence", id);
    const group = groupStyle(sp);
    const others = speciesOccurrences(sp.id).filter(o => o.id !== occ.id);
    const html = `
      <div class="detail-hero" style="--hero:${escapeAttr(group.color)}">
        <p class="hero-kicker">FISH OCCURRENCE · 鱼类分布点</p>
        <h2>${escapeHtml(occ.locality)}</h2>
        <p class="hero-sub">${escapeHtml(sp.name)} · <em>${escapeHtml(sp.scientific)}</em></p>
        <div class="hero-badges">
          <span class="hero-badge">${escapeHtml(occ.country || countryName(occ.countryIso))}</span>
        </div>
      </div>
      <div class="detail-body">
        <div class="meta-grid">
          <div class="meta-cell wide">
            <label>坐标 · WGS84</label>
            <div class="coord-row">
              <strong class="mono">${escapeHtml(formatLatLng(+occ.lat, +occ.lng))}</strong>
              <button class="coord-copy" data-action="copy-coord" data-lat="${occ.lat}" data-lng="${occ.lng}" type="button">复制</button>
            </div>
          </div>
          <div class="meta-cell"><label>河流 / 水体</label><strong>${escapeHtml(occ.river || "—")}</strong></div>
          <div class="meta-cell"><label>国家 / 地区</label><strong>${escapeHtml(occ.country || countryName(occ.countryIso))}</strong></div>
          <div class="meta-cell"><label>鱼种</label><strong>${escapeHtml(sp.name)}</strong></div>
          <div class="meta-cell"><label>记录更新</label><strong>${escapeHtml(formatDate(occ.updatedAt))}</strong></div>
        </div>
        <div class="detail-actions">
          <button class="primary-btn small" data-action="edit-occ" data-id="${escapeAttr(occ.id)}">${icon("edit")}编辑 / 校正</button>
          <button class="secondary-btn" data-action="focus-occ" data-id="${escapeAttr(occ.id)}">${icon("locate")}定位</button>
          <button class="secondary-btn" data-action="gmaps" data-lat="${occ.lat}" data-lng="${occ.lng}">Google 地图</button>
          <button class="danger-btn" data-action="delete-occ" data-id="${escapeAttr(occ.id)}">${icon("trash")}删除</button>
        </div>
        ${editMode ? `<p class="micro-note" style="margin-top:10px">编辑模式下可直接拖动地图上的鱼点校正位置。</p>` : ""}
        <div class="detail-sep"></div>
        <h3>同鱼种的其他记录 · ${others.length}</h3>
        <div class="occ-list">
          ${others.length ? others.map(o => `<button class="occ-row" data-action="open-occ" data-id="${escapeAttr(o.id)}" type="button">
            <span class="occ-dot" style="--oc:${escapeAttr(group.color)}"></span>
            <span class="occ-text"><strong>${escapeHtml(o.locality)}</strong><span>${escapeHtml(o.river || o.country || "")}</span></span>
          </button>`).join("") : `<p class="micro-note">暂无其他记录。</p>`}
        </div>
        <div class="detail-actions">
          <button class="link-btn" data-action="open-species" data-id="${escapeAttr(sp.id)}">查看鱼种档案 ${icon("chevron")}</button>
          <button class="link-btn" data-action="add-occ-species" data-id="${escapeAttr(sp.id)}">为该鱼种新增分布点 ${icon("plus")}</button>
        </div>
      </div>`;
    openDetail(html);
    requestAnimationFrame(() => {
      if (markers.fish.get(id)?.getElement()) markers.fish.get(id).getElement().querySelector(".fish-marker")?.classList.add("is-selected");
    });
  }

  function openSpeciesDetail(id) {
    const sp = getSpecies(id);
    if (!sp) return;
    markSelection("species", id);
    const occs = speciesOccurrences(id);
    const images = speciesImages(sp);
    const cover = coverImage(sp);
    const countries = [...new Set(occs.map(o => o.country || countryName(o.countryIso)).filter(Boolean))];
    const updated = occs.map(o => o.updatedAt).filter(Boolean).sort().slice(-1)[0];
    const tl = typeLocalityForScientific(sp.scientific);
    const group = groupStyle(sp);
    const otherNames = speciesOtherNames(sp);

    const gallery = images.length ? `
      <div class="species-gallery">
        <button class="gallery-main" data-action="view-image" data-species="${escapeAttr(sp.id)}" data-image="${escapeAttr(cover.id)}" type="button">
          <img src="${escapeAttr(imageSrc(cover))}" alt="${escapeAttr(cover.caption || sp.name)}">
          <span class="gallery-caption">${escapeHtml(cover.caption || sp.name)}</span>
          <span class="gallery-zoom">查看大图 ↗</span>
        </button>
        <div class="gallery-thumbs">
          ${images.map((img, i) => `<button class="gallery-thumb ${img.id === cover?.id ? "active" : ""}" data-action="gallery-pick" data-species="${escapeAttr(sp.id)}" data-image="${escapeAttr(img.id)}" type="button" title="${escapeAttr(img.caption || sp.name)}"><img src="${escapeAttr(imageThumb(img))}" alt="">${img.id === cover?.id ? `<span class="thumb-cover-mark">封面</span>` : ""}</button>`).join("")}
          <button class="gallery-add" data-action="add-image" data-id="${escapeAttr(sp.id)}" type="button" title="添加图片">${icon("plus")}<span>添加</span></button>
        </div>
        <button class="link-btn gallery-manage" data-action="manage-images" data-id="${escapeAttr(sp.id)}">管理图片 · ${images.length}</button>
      </div>` : `
      <div class="gallery-empty">
        <span class="gallery-empty-icon">${icon("fish")}</span>
        <div><strong>还没有鱼种图片</strong><span>添加成鱼、母鱼或产地生境照，档案会更完整。</span></div>
        <button class="primary-btn small" data-action="add-image" data-id="${escapeAttr(sp.id)}" type="button">${icon("plus")}添加图片</button>
      </div>`;

    const html = `
      <div class="detail-hero" style="--hero:${escapeAttr(group.color)}">
        <p class="hero-kicker">SPECIES · 鱼种档案</p>
        <h2>${escapeHtml(sp.name)}</h2>
        <p class="hero-sub"><em>${escapeHtml(sp.scientific)}</em></p>
        <div class="hero-badges">
          ${sp.code ? `<span class="hero-badge">${escapeHtml(sp.code)}</span>` : ""}
          <span class="hero-badge">${occs.length} 个分布点</span>
          ${images.length ? `<span class="hero-badge">${images.length} 张图片</span>` : ""}
        </div>
      </div>
      <div class="detail-body">
        ${gallery}
        <p class="lead species-summary">${escapeHtml(sp.summary || "暂无简介。")}</p>

        <section class="detail-section classification-section">
          <div class="detail-section-head">
            <span class="detail-section-icon">${icon("database")}</span>
            <div><p class="eyebrow">TAXONOMY</p><h3>分类信息</h3></div>
          </div>
          <div class="meta-grid">
            <div class="meta-cell wide"><label>学名</label><strong><em>${escapeHtml(sp.scientific)}</em></strong></div>
            <div class="meta-cell wide"><label>曾用名 / 其他名</label><strong>${escapeHtml(otherNames.join("、") || "—")}</strong></div>
            <div class="meta-cell"><label>属</label><strong><em>${escapeHtml(sp.genus || "—")}</em></strong></div>
            <div class="meta-cell"><label>类群 / 家族</label><strong>${escapeHtml(sp.group || "—")}</strong></div>
            ${sp.code ? `<div class="meta-cell wide"><label>图鉴 / 编号</label><strong class="mono">${escapeHtml(sp.code)}</strong></div>` : `<div class="meta-cell wide"><label>图鉴 / 编号</label><strong>—</strong></div>`}
          </div>
          ${sp.note ? `<div class="section-note"><strong>分类备注</strong><p>${escapeHtml(sp.note)}</p></div>` : ""}
        </section>

        <section class="detail-section locality-section">
          <div class="detail-section-head">
            <span class="detail-section-icon locality">${icon("pin")}</span>
            <div><p class="eyebrow">DISTRIBUTION</p><h3>产地与分布</h3></div>
          </div>
          <div class="meta-grid">
            <div class="meta-cell"><label>分布国家 / 地区</label><strong>${escapeHtml(sp.region || countries.join("、") || "尚未录入")}</strong></div>
            <div class="meta-cell"><label>落图产地</label><strong>${occs.length} 个</strong></div>
            <div class="meta-cell"><label>最近更新</label><strong>${escapeHtml(updated ? formatDate(updated) : "—")}</strong></div>
          </div>
          <div class="locality-head">
            <h4>分布记录 · ${occs.length}</h4>
            <button class="link-btn" data-action="add-occ-species" data-id="${escapeAttr(sp.id)}">${icon("plus")}新增分布点</button>
          </div>
          ${tl ? `<button class="type-locality-link" data-action="open-type-locality" data-id="${escapeAttr(tl.id)}" type="button">
            <span class="tl-pin">${icon("pin")}</span>
            <span><strong>模式产地 · ${escapeHtml(tl.locality || "查看详情")}</strong><em>${escapeHtml(formatLatLng(tl.lat, tl.lng))}</em></span>
            ${icon("chevron")}
          </button>` : ""}
          <div class="occ-list">
            ${occs.length ? occs.map(o => `<button class="occ-row" data-action="open-occ" data-id="${escapeAttr(o.id)}" type="button">
              <span class="occ-dot" style="--oc:${escapeAttr(group.color)}"></span>
              <span class="occ-text"><strong>${escapeHtml(o.locality)}</strong><span>${escapeHtml(o.river || "")} · ${escapeHtml(o.country || "")}</span></span>
            </button>`).join("") : `<p class="micro-note">还没有坐标。点击“新增分布点”，在地图上选点。</p>`}
          </div>
        </section>

        ${sourceBox(sp.sourceId, getSource(sp.sourceId)?.note)}
        <div class="detail-actions">
          <button class="primary-btn small" data-action="add-image" data-id="${escapeAttr(sp.id)}">${icon("plus")}添加图片</button>
          <button class="secondary-btn" data-action="add-occ-species" data-id="${escapeAttr(sp.id)}">${icon("pin")}新增分布点</button>
          <button class="secondary-btn" data-action="edit-species" data-id="${escapeAttr(sp.id)}">${icon("edit")}编辑鱼种</button>
          <button class="secondary-btn" data-action="merge-species" data-id="${escapeAttr(sp.id)}">${icon("layers")}合并到其他鱼种</button>
          <button class="danger-btn" data-action="delete-species" data-id="${escapeAttr(sp.id)}">${icon("trash")}删除</button>
        </div>
      </div>`;
    openDetail(html);
  }

  function openTypeLocalityDetail(id) {
    const tl = getTypeLocality(id);
    if (!tl) return;
    selected = { type: "typeLocality", id };
    const taxon = (TOMC.taxa || []).find(t =>
      sameTaxonName(t.name, tl.name) || sameTaxonName(t.scientific, tl.scientific)
    );
    const sp = state.species.find(s => sameTaxonName(s.scientific, tl.scientific));
    const image = TYPE_PHOTOS.photos?.[tl.id]?.src || (tl.images || [])[0];
    const html = `
      <div class="detail-hero" style="--hero:${escapeAttr(tl.color || "#8a5a12")}">
        <p class="hero-kicker">TYPE LOCALITY · 模式产地</p>
        <h2>${escapeHtml(tl.name)}</h2>
        <p class="hero-sub">${escapeHtml(tl.author || "已描述种")}</p>
        <div class="hero-badges">
          <span class="hero-badge">模式产地</span>
          <span class="hero-badge">${escapeHtml(TYPE_LOCALITIES.year)} 年地图</span>
          ${taxon ? `<span class="hero-badge">${escapeHtml(taxonStatus(taxon).label)}</span>` : ""}
        </div>
      </div>
      <div class="detail-body">
        ${image ? `<div class="tl-photo"><img src="${escapeAttr(image)}" alt="${escapeAttr(tl.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.tl-photo').classList.add('missing')"></div>` : ""}
        <div class="meta-grid">
          <div class="meta-cell wide">
            <label>坐标 · WGS84</label>
            <div class="coord-row">
              <strong class="mono">${escapeHtml(formatLatLng(tl.lat, tl.lng))}</strong>
              <button class="coord-copy" data-action="copy-coord" data-lat="${tl.lat}" data-lng="${tl.lng}" type="button">复制</button>
            </div>
          </div>
          <div class="meta-cell wide"><label>模式产地</label><strong>${escapeHtml(tl.locality || "未提供描述")}</strong></div>
          <div class="meta-cell"><label>命名人 / 年份</label><strong>${escapeHtml(tl.author || "—")}</strong></div>
          <div class="meta-cell"><label>数据年份</label><strong>${escapeHtml(TYPE_LOCALITIES.year)}</strong></div>
        </div>
        <div class="section-note tl-note">
          <strong>模式产地 ≠ 分布区</strong>
          <p>模式产地是命名标本（holotype / syntypes）的采集地，不等同于该种的全部分布范围，也不等同于近期采集点。引用前请对照原始文献。</p>
        </div>
        <div class="detail-actions">
          <button class="primary-btn small" data-action="focus-tl" data-id="${escapeAttr(tl.id)}">${icon("locate")}定位</button>
          <button class="secondary-btn" data-action="gmaps" data-lat="${tl.lat}" data-lng="${tl.lng}">Google 地图</button>
          ${taxon ? `<button class="secondary-btn" data-action="open-tomc" data-id="${escapeAttr(taxon.id)}">TomC 分类档案</button>` : ""}
          ${sp ? `<button class="secondary-btn" data-action="open-species" data-id="${escapeAttr(sp.id)}">地图鱼种档案</button>` : ""}
        </div>
      </div>`;
    openDetail(html);
  }

  function openTaxonDetail(id) {
    const taxon = getTaxon(id);
    if (!taxon) return;
    selected = { type: "taxon", id };
    const st = taxonStatus(taxon);
    const path = taxonPath(taxon);
    const existing = speciesForTaxon(taxon);
    const otherNames = (taxon.otherNames || []).filter(Boolean);
    const tl = typeLocalityForTaxon(taxon);
    const html = `
      <div class="detail-hero" style="--hero:#4f46a5">
        <p class="hero-kicker">TOMC TAXONOMY · 鱼种索引</p>
        <h2>${escapeHtml(taxon.name)}</h2>
        <p class="hero-sub"><em>${escapeHtml(taxon.scientific)}</em></p>
        <div class="hero-badges">
          <span class="hero-badge">${escapeHtml(st.label)}</span>
          <span class="hero-badge">${escapeHtml(taxon.genus)}</span>
          <span class="hero-badge">${taxon.aNumber ? `A-No. ${escapeHtml(taxon.aNumber)}` : "无 A 编号"}</span>
        </div>
      </div>
      <div class="detail-body">
        <div class="taxon-path">
          ${path.length ? path.map((p, i) => `${i ? '<span class="path-arrow">›</span>' : ""}<span class="path-node">${escapeHtml(p)}</span>`).join("") : '<span class="path-node">未分组 / 待定</span>'}
        </div>
        <div class="meta-grid">
          <div class="meta-cell"><label>名录状态</label><strong>${escapeHtml(st.label)}</strong></div>
          <div class="meta-cell"><label>A 编号</label><strong class="mono">${escapeHtml(taxon.aNumber || "—")}</strong></div>
          <div class="meta-cell"><label>属</label><strong>${escapeHtml(taxon.genus)}</strong></div>
          <div class="meta-cell"><label>TomC 表号</label><strong>#${escapeHtml(taxon.table)}</strong></div>
        </div>
        ${tl ? `<button class="type-locality-link" data-action="open-type-locality" data-id="${escapeAttr(tl.id)}" type="button">
          <span class="tl-pin">${icon("pin")}</span>
          <span><strong>模式产地 · ${escapeHtml(tl.locality || "查看详情")}</strong><em>${escapeHtml(formatLatLng(tl.lat, tl.lng))}</em></span>
          ${icon("chevron")}
        </button>` : ""}
        <h3>分布 Distribution</h3>
        <p>${escapeHtml(taxon.distribution || "TomC 名录未给出明确分布。")}</p>
        ${otherNames.length ? `<h3>其他名称 / 商业名</h3><div class="tag-row">${otherNames.map(n => `<span class="tag">${escapeHtml(n)}</span>`).join("")}</div>` : ""}
        <div class="source-box">
          <div class="src-line">${icon("database")} TomC / Tom Christoffersen / Mike Wise · Apistogramma Species List <span>截至 ${escapeHtml(TOMC.pageUpdated)}</span></div>
          <p>分类路径按原表物种群、复合群与亚复合群整理；TomC 的分类是编者观点，不等同于正式分类学修订。本页只补充名录与分类信息，不自动生成分布坐标。 ${safeUrl(TOMC.url) ? `<a href="${escapeAttr(safeUrl(TOMC.url))}" target="_blank" rel="noopener">打开原始名录 ↗</a>` : ""}</p>
        </div>
        <div class="detail-actions">
          ${existing
            ? `<button class="primary-btn small" data-action="open-species" data-id="${escapeAttr(existing.id)}">${icon("fish")}查看地图鱼种档案</button>
               <button class="secondary-btn" data-action="add-occ-species" data-id="${escapeAttr(existing.id)}">${icon("plus")}新增分布点</button>`
            : `<button class="primary-btn small" data-action="tomc-add" data-id="${escapeAttr(taxon.id)}">${icon("plus")}新增鱼种档案</button>
               <button class="secondary-btn" data-action="tomc-add-occ" data-id="${escapeAttr(taxon.id)}">${icon("pin")}新增档案并添加分布点</button>`}
        </div>
        <p class="micro-note" style="margin-top:10px">「新增鱼种档案」只创建鱼种档案，不会伪造坐标；之后可在编辑模式中用「新增分布点」录入产地。</p>
        <div class="detail-sep"></div>
        <button class="link-btn" data-action="tomc-back" data-id="${escapeAttr(taxon.id)}">← 返回 TomC 鱼种索引</button>
      </div>`;
    openDetail(html);
  }

  function addTaxonToSpecies(taxonId, openForm = false) {
    const taxon = getTaxon(taxonId);
    if (!taxon) return null;
    let sp = speciesForTaxon(taxon);
    if (!sp) {
      const base = taxonSlug(taxon);
      let id = `tomc-sp-${base}`;
      let n = 2;
      while (getSpecies(id)) id = `tomc-sp-${base}-${n++}`;
      sp = {
        id,
        name: taxon.name,
        nameEn: "",
        scientific: taxon.scientific,
        author: "",
        family: "",
        genus: taxon.genus,
        group: taxonPath(taxon).join(" › "),
        code: taxon.aNumber || "",
        color: PALETTE[state.species.length % PALETTE.length],
        colorSoft: `${PALETTE[state.species.length % PALETTE.length]}22`,
        size: "",
        water: "",
        habitat: "",
        summary: taxon.distribution ? `TomC 名录记录：${taxon.distribution}` : "由 TomC 鱼种索引加入，待补充档案。",
        note: `TomC 分类：${taxonPath(taxon).join(" › ") || "未分组"}。状态：${taxonStatus(taxon).label}。分类为 Mike Wise / TomC 名录的编者观点，需与正式分类文献交叉核对。`,
        sourceId: TAXON_SOURCE_ID,
        status: "TomC 索引加入",
        tomcId: taxon.id,
        otherNames: parseOtherNames(taxon.otherNames || []),
        images: []
      };
      state.species.push(sp);
      state.settings.speciesVisible[sp.id] = true;
      saveState();
      buildFish();
      renderSidebar();
      buildSearchIndex();
      toast(`已新增「${taxon.name}」鱼种档案。`, "ok", 4200);
    }
    if (openForm) {
      setEditMode(true);
      openFishForm({ speciesId: sp.id, lat: map.getCenter().lat, lng: map.getCenter().lng, sourceId: TAXON_SOURCE_ID });
    } else {
      openSpeciesDetail(sp.id);
    }
    return sp;
  }

  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("请选择图片文件。"));
        return;
      }
      if (file.size > 18 * 1024 * 1024) {
        reject(new Error("图片超过 18 MB，请先压缩后再添加。"));
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("无法读取这张图片，请换一张 JPG / PNG / WebP。")); };
      img.src = url;
    });
  }

  async function compressImageFile(file) {
    const img = await loadImageFile(file);
    const maxSide = Math.max(img.naturalWidth, img.naturalHeight) || 1;
    const scale = Math.min(1, IMAGE_MAX_DIM / maxSide);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL("image/jpeg", IMAGE_QUALITY);
    // Keep individual images modest so the project still fits in localStorage.
    if (data.length > 900000) data = canvas.toDataURL("image/jpeg", 0.65);
    return { data, width: canvas.width, height: canvas.height };
  }

  function openAddImageModal(speciesId) {
    const sp = getSpecies(speciesId);
    if (!sp) return;
    const existingCount = speciesImages(sp).length;
    const room = MAX_IMAGES_PER_SPECIES - existingCount;
    if (room <= 0) {
      toast(`「${sp.name}」最多保存 ${MAX_IMAGES_PER_SPECIES} 张图片。`, "warn");
      return;
    }
    let pending = [];
    openModal({
      title: "添加鱼种图片",
      subtitle: `${sp.name} · 还可添加 ${room} 张，可一次多选；图片会压缩后保存在本机项目数据中。`,
      icon: "fish",
      size: "narrow",
      body: `
        <form id="image-form">
          <input id="image-file" type="file" accept="image/*" multiple hidden>
          <button class="image-picker" id="image-pick" type="button">
            <span class="image-picker-icon">${icon("plus")}</span>
            <strong>选择图片（可多选）</strong>
            <span>支持 JPG / PNG / WebP，单张不超过 18 MB，最多还可添加 ${room} 张</span>
          </button>
          <div class="image-selected-list" id="image-selected-list" hidden></div>
          <p class="image-status" id="image-status">可一次选择多张图片；每张会压缩到最长边 ${IMAGE_MAX_DIM}px 后保存。</p>
          <div class="form-field" style="margin-top:10px">
            <label>图片说明 <span class="micro-note">（本次所选图片共用）</span></label>
            <input name="caption" maxlength="80" placeholder="例如：成鱼公鱼 / 母鱼抱卵 / 产地生境">
          </div>
        </form>`,
      footer: `<span class="left micro-note">保存在本机 localStorage；换设备请用项目 JSON 迁移。</span>
               <button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="image-save" disabled>保存全部图片</button>`,
      onMount(backdrop) {
        const fileEl = $("#image-file", backdrop);
        const pickEl = $("#image-pick", backdrop);
        const listEl = $("#image-selected-list", backdrop);
        const statusEl = $("#image-status", backdrop);
        const saveBtn = $("#image-save", backdrop);
        const capacity = room;

        const renderPending = () => {
          listEl.hidden = pending.length === 0;
          listEl.innerHTML = pending.map((p, i) => `
            <div class="image-selected-item">
              <img src="${escapeAttr(p.data)}" alt="">
              <div class="image-selected-text">
                <strong>${escapeHtml(p.name || `图片 ${i + 1}`)}</strong>
                <span>${p.width} × ${p.height}px · 约 ${Math.round(p.data.length * 0.75 / 1024)} KB</span>
              </div>
              <button class="image-selected-remove" type="button" data-remove-pending="${i}" aria-label="移除这张图片">×</button>
            </div>`).join("");
          saveBtn.disabled = pending.length === 0;
          if (pending.length) statusEl.textContent = `已选择 ${pending.length} 张图片，点击“保存全部图片”写入档案。`;
          else statusEl.textContent = "可一次选择多张图片；每张会压缩后保存。";
        };

        pickEl.addEventListener("click", () => fileEl.click());
        listEl.addEventListener("click", e => {
          const btn = e.target.closest("[data-remove-pending]");
          if (!btn) return;
          pending.splice(Number(btn.dataset.removePending), 1);
          renderPending();
        });
        fileEl.addEventListener("change", async () => {
          const files = Array.from(fileEl.files || []);
          fileEl.value = "";
          if (!files.length) return;
          const slots = Math.max(0, capacity - pending.length);
          if (slots <= 0) {
            statusEl.textContent = `最多只能再添加 ${capacity} 张图片。`;
            return;
          }
          const chosen = files.slice(0, slots);
          if (files.length > slots) {
            toast(`最多还能添加 ${slots} 张，已选取前 ${slots} 张。`, "warn", 3200);
          }
          for (let i = 0; i < chosen.length; i++) {
            statusEl.textContent = `正在压缩 ${i + 1} / ${chosen.length}：${chosen[i].name}`;
            statusEl.classList.remove("error");
            try {
              const result = await compressImageFile(chosen[i]);
              pending.push({ ...result, name: chosen[i].name });
              renderPending();
            } catch (err) {
              statusEl.textContent = `${chosen[i].name}：${err.message || "图片处理失败。"}`;
              statusEl.classList.add("error");
            }
          }
          if (pending.length) {
            statusEl.textContent = `已选择 ${pending.length} 张图片，点击“保存全部图片”写入档案。`;
          }
        });
        saveBtn.addEventListener("click", () => {
          if (!pending.length) return;
          const captionBase = String(new FormData($("#image-form", backdrop)).get("caption") || "").trim();
          const chosen = pending.slice(0, capacity);
          if (!Array.isArray(sp.images)) sp.images = [];
          chosen.forEach((p, i) => {
            const fallback = p.name ? p.name.replace(/\.[^.]+$/, "") : "";
            const caption = captionBase
              ? (chosen.length > 1 ? `${captionBase} ${i + 1}` : captionBase)
              : fallback;
            sp.images.push({
              id: uid("img"),
              data: p.data,
              caption,
              width: p.width,
              height: p.height,
              addedAt: nowIso()
            });
          });
          if (!sp.coverId) sp.coverId = sp.images[0]?.id || null;
          saveState();
          closeModal();
          renderSidebar();
          openSpeciesDetail(sp.id);
          toast(`已将 ${chosen.length} 张图片添加到鱼种档案。`, "ok", 2800);
        });
      }
    });
  }

  function openImageLightbox(speciesId, imageId) {
    const sp = getSpecies(speciesId);
    const img = speciesImages(sp).find(x => x.id === imageId) || speciesImages(sp)[0];
    if (!img) return;
    openModal({
      title: img.caption || sp.name,
      subtitle: `${sp.name} · ${sp.scientific}`,
      icon: "fish",
      size: "wide",
      body: `<div class="image-lightbox"><img src="${escapeAttr(imageSrc(img))}" alt="${escapeAttr(img.caption || sp.name)}"></div>`,
      footer: `<span class="left micro-note">图片保存在当前项目数据中。</span>
               <button class="primary-btn small" type="button" id="image-crop-open">${icon("edit")}裁剪图片</button>
               <button class="secondary-btn" type="button" data-close>关闭</button>`,
      onMount(backdrop) {
        $("#image-crop-open", backdrop).addEventListener("click", () => {
          const speciesId = sp.id;
          const imageId = img.id;
          closeModal();
          openImageCropModal(speciesId, imageId);
        });
      }
    });
  }

  function openImageCropModal(speciesId, imageId) {
    const sp = getSpecies(speciesId);
    const image = sp ? speciesImages(sp).find(item => item.id === imageId) : null;
    if (!sp || !image) return;
    let crop = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
    openModal({
      title: "裁剪图片",
      subtitle: `${sp.name} · 保存后将替换当前图片`,
      icon: "fish",
      size: "wide",
      body: `
        <div class="crop-editor">
          <div class="crop-stage" id="crop-stage">
            <img id="crop-image" src="${escapeAttr(imageSrc(image))}" alt="${escapeAttr(image.caption || sp.name)}" draggable="false">
            <div class="crop-box" id="crop-box">
              <span class="crop-handle nw" data-handle="nw"></span>
              <span class="crop-handle ne" data-handle="ne"></span>
              <span class="crop-handle sw" data-handle="sw"></span>
              <span class="crop-handle se" data-handle="se"></span>
            </div>
          </div>
          <p class="micro-note">拖动裁剪框可移动位置，拖动四角可调整裁剪范围。</p>
        </div>`,
      footer: `<span class="left micro-note">裁剪会生成新的图片数据并替换当前图片。</span>
               <button class="secondary-btn" type="button" id="crop-reset">重置</button>
               <button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="crop-apply">保存裁剪</button>`,
      onMount(backdrop) {
        const stage = $("#crop-stage", backdrop);
        const imgEl = $("#crop-image", backdrop);
        const box = $("#crop-box", backdrop);
        const fitStage = () => {
          const nw = imgEl.naturalWidth || 1;
          const nh = imgEl.naturalHeight || 1;
          const maxW = Math.min(680, window.innerWidth - 100);
          const maxH = Math.max(240, window.innerHeight * 0.58);
          const scale = Math.min(1, maxW / nw, maxH / nh);
          stage.style.width = `${Math.round(nw * scale)}px`;
          stage.style.height = `${Math.round(nh * scale)}px`;
        };
        const paint = () => {
          box.style.left = `${crop.x * 100}%`;
          box.style.top = `${crop.y * 100}%`;
          box.style.width = `${crop.w * 100}%`;
          box.style.height = `${crop.h * 100}%`;
        };
        imgEl.addEventListener("load", fitStage);
        if (imgEl.complete) fitStage();
        paint();

        let drag = null;
        box.addEventListener("pointerdown", e => {
          e.preventDefault();
          const handle = e.target.dataset.handle || "move";
          drag = { handle, startX: e.clientX, startY: e.clientY, rect: stage.getBoundingClientRect(), box: { ...crop } };
          box.setPointerCapture(e.pointerId);
        });
        box.addEventListener("pointermove", e => {
          if (!drag) return;
          const dx = (e.clientX - drag.startX) / drag.rect.width;
          const dy = (e.clientY - drag.startY) / drag.rect.height;
          const b = drag.box;
          const minSize = 0.06;
          let { x, y, w, h } = b;
          if (drag.handle === "move") {
            x = clamp(x + dx, 0, 1 - w);
            y = clamp(y + dy, 0, 1 - h);
          } else {
            if (drag.handle.includes("w")) {
              const nx = clamp(x + dx, 0, x + w - minSize);
              w = x + w - nx;
              x = nx;
            }
            if (drag.handle.includes("e")) w = clamp(w + dx, minSize, 1 - x);
            if (drag.handle.includes("n")) {
              const ny = clamp(y + dy, 0, y + h - minSize);
              h = y + h - ny;
              y = ny;
            }
            if (drag.handle.includes("s")) h = clamp(h + dy, minSize, 1 - y);
          }
          crop = { x, y, w, h };
          paint();
        });
        const stopDrag = e => {
          drag = null;
          if (e?.pointerId != null && box.hasPointerCapture?.(e.pointerId)) box.releasePointerCapture(e.pointerId);
        };
        box.addEventListener("pointerup", stopDrag);
        box.addEventListener("pointercancel", stopDrag);
        $("#crop-reset", backdrop).addEventListener("click", () => {
          crop = { x: 0, y: 0, w: 1, h: 1 };
          paint();
        });
        $("#crop-apply", backdrop).addEventListener("click", () => {
          const probe = new Image();
          probe.onload = () => {
            try {
              const nw = probe.naturalWidth || 1;
              const nh = probe.naturalHeight || 1;
              const sx = Math.max(0, Math.round(crop.x * nw));
              const sy = Math.max(0, Math.round(crop.y * nh));
              const cw = Math.max(1, Math.round(crop.w * nw));
              const ch = Math.max(1, Math.round(crop.h * nh));
              const scale = Math.min(1, IMAGE_MAX_DIM / Math.max(cw, ch));
              const canvas = document.createElement("canvas");
              canvas.width = Math.max(1, Math.round(cw * scale));
              canvas.height = Math.max(1, Math.round(ch * scale));
              const ctx = canvas.getContext("2d");
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(probe, sx, sy, cw, ch, 0, 0, canvas.width, canvas.height);
              let data = canvas.toDataURL("image/jpeg", IMAGE_QUALITY);
              if (data.length > 900000) data = canvas.toDataURL("image/jpeg", 0.65);
              image.data = data;
              delete image.src;
              delete image.thumb;
              image.width = canvas.width;
              image.height = canvas.height;
              image.updatedAt = nowIso();
              saveState();
              closeModal();
              renderSidebar();
              openSpeciesDetail(sp.id);
              openImageLightbox(sp.id, image.id);
              toast("图片已裁剪并保存。", "ok");
            } catch (error) {
              console.error(error);
              toast("无法裁剪这张图片：图片来源可能不支持本地裁剪。", "warn", 4800);
            }
          };
          probe.onerror = () => toast("无法读取这张图片。", "warn");
          probe.src = imageSrc(image);
        });
      }
    });
  }

  function openManageImagesModal(speciesId) {
    const sp = getSpecies(speciesId);
    if (!sp) return;
    const images = speciesImages(sp);
    const cover = coverImage(sp);
    openModal({
      title: "管理鱼种图片",
      subtitle: `${sp.name} · 共 ${images.length} / ${MAX_IMAGES_PER_SPECIES} 张`,
      icon: "fish",
      size: "wide",
      body: images.length ? `<div class="image-manage-list">
        ${images.map((img, i) => {
          const isCover = img.id === cover?.id;
          return `<div class="image-manage-row ${isCover ? "is-cover-row" : ""}">
          <img src="${escapeAttr(imageThumb(img))}" alt="">
          <div class="image-manage-text"><strong>${escapeHtml(img.caption || `图片 ${i + 1}`)}${isCover ? ` <span class="cover-pill">封面</span>` : ""}</strong><span>${img.width || "?"} × ${img.height || "?"} · ${escapeHtml(formatDate(img.addedAt))}</span></div>
          <button class="secondary-btn small ${isCover ? "is-cover-btn" : ""}" data-set-cover="${escapeAttr(img.id)}" type="button" ${isCover ? "disabled" : ""}>${isCover ? "当前封面" : "设为封面"}</button>
          <button class="danger-btn small" data-delete-image="${escapeAttr(img.id)}" type="button">${icon("trash")}删除</button>
        </div>`;
        }).join("")}
      </div>` : `<p class="micro-note">还没有图片。</p>`,
      footer: `<button class="secondary-btn" type="button" id="manage-add-image">${icon("plus")}添加图片</button>
               <span class="left"></span>
               <button class="secondary-btn" type="button" data-close>关闭</button>`,
      onMount(backdrop) {
        $("#manage-add-image", backdrop).addEventListener("click", () => {
          closeModal();
          openAddImageModal(sp.id);
        });
        $$("[data-set-cover]", backdrop).forEach(btn => btn.addEventListener("click", () => {
          sp.coverId = btn.dataset.setCover;
          saveState();
          renderSidebar();
          closeModal();
          openSpeciesDetail(sp.id);
          toast("已设为鱼种封面。", "ok");
        }));
        $$("[data-delete-image]", backdrop).forEach(btn => btn.addEventListener("click", () => {
          const imageId = btn.dataset.deleteImage;
          confirmDialog({
            title: "删除这张图片？",
            message: "图片会从当前鱼种档案中移除；项目 JSON 备份中仍可能保留旧版本。",
            confirmText: "删除图片",
            onConfirm() {
              sp.images = speciesImages(sp).filter(img => img.id !== imageId);
              if (!sp.images.some(img => img.id === sp.coverId)) sp.coverId = sp.images[0]?.id || null;
              saveState();
              renderSidebar();
              closeModal();
              openSpeciesDetail(sp.id);
              toast("图片已删除。", "ok");
            }
          });
        }));
      }
    });
  }

  function openPortDetail(id) {
    const p = getPort(id);
    if (!p) return;
    markSelection("port", id);
    const html = `
      <div class="detail-hero" style="--hero:#1e3a5f">
        <p class="hero-kicker">PORT CITY · 港口城市</p>
        <h2>${escapeHtml(p.name)}</h2>
        <p class="hero-sub">${escapeHtml(p.nameEn || "")}</p>
        <div class="hero-badges">
          <span class="hero-badge">${escapeHtml(p.type || "港口")}</span>
          <span class="hero-badge">${escapeHtml(p.country || countryName(p.countryIso))}</span>
          <span class="hero-badge">${p.rank === 1 ? "主要枢纽" : p.rank === 2 ? "区域港口" : "一般港口"}</span>
        </div>
      </div>
      <div class="detail-body">
        <div class="meta-grid">
          <div class="meta-cell wide">
            <label>坐标 · WGS84</label>
            <div class="coord-row">
              <strong class="mono">${escapeHtml(formatLatLng(+p.lat, +p.lng))}</strong>
              <button class="coord-copy" data-action="copy-coord" data-lat="${p.lat}" data-lng="${p.lng}" type="button">复制</button>
            </div>
          </div>
          <div class="meta-cell"><label>所在水体</label><strong>${escapeHtml(p.water || "—")}</strong></div>
          <div class="meta-cell"><label>国家 / 地区</label><strong>${escapeHtml(p.country || countryName(p.countryIso))}</strong></div>
          <div class="meta-cell wide"><label>港口说明</label><strong>${escapeHtml(p.note || "—")}</strong></div>
        </div>
        <div class="detail-actions">
          <button class="primary-btn small" data-action="edit-port" data-id="${escapeAttr(p.id)}">${icon("edit")}编辑</button>
          <button class="secondary-btn" data-action="focus-port" data-id="${escapeAttr(p.id)}">${icon("locate")}定位</button>
          <button class="secondary-btn" data-action="gmaps" data-lat="${p.lat}" data-lng="${p.lng}">Google 地图</button>
          <button class="danger-btn" data-action="delete-port" data-id="${escapeAttr(p.id)}">${icon("trash")}删除</button>
        </div>
        ${editMode ? `<p class="micro-note" style="margin-top:10px">编辑模式下可直接拖动港口标记校正位置。</p>` : ""}
      </div>`;
    openDetail(html);
  }

  function openCountryDetail(iso) {
    const feature = findCountryFeature(iso);
    if (!feature) return;
    const info = SEED.countryInfo[iso] || {};
    const p = feature.properties;
    markSelection("country", iso);
    const ports = state.ports.filter(x => x.countryIso === iso);
    const occs = state.occurrences.filter(o => o.countryIso === iso);
    const html = `
      <div class="detail-hero" style="--hero:#24425f">
        <p class="hero-kicker">COUNTRY · 国家 / 地区</p>
        <h2>${escapeHtml(p.name_zh)}</h2>
        <p class="hero-sub">${escapeHtml(p.name_en)}</p>
        <div class="hero-badges">
          <span class="hero-badge">首都 ${escapeHtml(info.capital || "—")}</span>
          <span class="hero-badge">${escapeHtml(info.population || "—")}</span>
          <span class="hero-badge">${ports.length} 个港口 · ${occs.length} 个鱼点</span>
        </div>
      </div>
      <div class="detail-body">
        <p class="lead">${escapeHtml(info.summary || "暂无国家简介。")}</p>
        <div class="meta-grid">
          <div class="meta-cell"><label>面积</label><strong>${escapeHtml(info.area || "—")}</strong></div>
          <div class="meta-cell"><label>语言</label><strong>${escapeHtml(info.language || "—")}</strong></div>
          <div class="meta-cell"><label>货币</label><strong>${escapeHtml(info.currency || "—")}</strong></div>
          <div class="meta-cell"><label>主要河流</label><strong>${escapeHtml((info.rivers || []).slice(0, 3).join("、") || "—")}</strong></div>
        </div>
        ${info.rivers?.length ? `<h3>主要水系</h3><div class="tag-row">${info.rivers.map(r => `<span class="tag">${escapeHtml(r)}</span>`).join("")}</div>` : ""}
        <h3>重要港口 · ${ports.length}</h3>
        <div class="occ-list">
          ${ports.length ? ports.slice(0, 10).map(port => `<button class="occ-row" data-action="open-port" data-id="${escapeAttr(port.id)}" type="button">
            <span class="occ-dot" style="--oc:#1e3a5f"></span>
            <span class="occ-text"><strong>${escapeHtml(port.name)}</strong><span>${escapeHtml(port.type)} · ${escapeHtml(port.water || "")}</span></span>
            <span class="occ-pill">${escapeHtml(port.nameEn || "")}</span>
          </button>`).join("") : `<p class="micro-note">暂无港口数据。</p>`}
        </div>
        <div class="detail-sep"></div>
        <h3>鱼类记录 · ${occs.length}</h3>
        <div class="occ-list">
          ${occs.length ? occs.map(o => {
            const sp = getSpecies(o.speciesId);
            return `<button class="occ-row" data-action="open-occ" data-id="${escapeAttr(o.id)}" type="button">
              <span class="occ-dot" style="--oc:${escapeAttr(sp?.color || "#1a73e8")}"></span>
              <span class="occ-text"><strong>${escapeHtml(o.locality)}</strong><span>${escapeHtml(sp?.name || "")}</span></span>
            </button>`;
          }).join("") : `<p class="micro-note">该国还没有鱼类分布点。</p>`}
        </div>
        <div class="detail-actions">
          <button class="primary-btn small" data-action="zoom-country" data-id="${escapeAttr(iso)}">${icon("locate")}缩放到国家</button>
          <button class="secondary-btn" data-action="add-occ-country" data-id="${escapeAttr(iso)}">${icon("plus")}在该国新增鱼点</button>
        </div>
      </div>`;
    openDetail(html);
  }

  function openRiverDetail(name) {
    const f = findRiverFeature(name);
    if (!f) return;
    const p = f.properties;
    const zh = riverDisplayName(f);
    const info = SEED.riverInfo[zh] || SEED.riverInfo[p.name_zh] || {};
    selected = { type: "river", id: name };
    const html = `
      <div class="detail-hero" style="--hero:#075d78">
        <p class="hero-kicker">RIVER · 河流</p>
        <h2>${escapeHtml(zh)}</h2>
        <p class="hero-sub">${p.name !== zh ? escapeHtml(p.name) : ""}</p>
        <div class="hero-badges">
          <span class="hero-badge">${info.length || "长度待补"}</span>
          <span class="hero-badge">${escapeHtml(info.basin || "南美洲水系")}</span>
          <span class="hero-badge">河段等级 ${p.rank}</span>
        </div>
      </div>
      <div class="detail-body">
        <p class="lead">${escapeHtml(info.note || "Natural Earth 1:10m 河流中心线。点击地图上的河段可查看；也可以在编辑模式中绘制自定义河段。")}</p>
        <div class="meta-grid">
          <div class="meta-cell"><label>注入</label><strong>${escapeHtml(info.mouth || "—")}</strong></div>
          <div class="meta-cell"><label>流经</label><strong>${escapeHtml((info.countries || []).join("、") || "—")}</strong></div>
          <div class="meta-cell wide"><label>数据来源</label><strong>Natural Earth 1:10m Rivers + Lake Centerlines${p.custom ? "；本图追加河段" : ""}</strong></div>
        </div>
        ${info.note ? `<h3>水系说明</h3><p>${escapeHtml(info.note)}</p>` : ""}
        <div class="detail-actions">
          <button class="primary-btn small" data-action="flash-river" data-id="${escapeAttr(name)}">${icon("locate")}高亮河段</button>
          <button class="secondary-btn" data-action="add-occ-river" data-id="${escapeAttr(name)}">${icon("plus")}在此河系新增鱼点</button>
          <button class="secondary-btn" data-action="gmaps" data-lat="${(SEED.riverLabels.find(x => x.name === name)?.lat) || -5}" data-lng="${(SEED.riverLabels.find(x => x.name === name)?.lng) || -60}">Google 地图</button>
        </div>
      </div>`;
    openDetail(html);
  }

  function openCustomRiverDetail(id) {
    const r = state.customRivers.find(x => x.id === id);
    if (!r) return;
    selected = { type: "customRiver", id };
    const html = `
      <div class="detail-hero" style="--hero:#8a5a12">
        <p class="hero-kicker">CUSTOM RIVER · 自定义河段</p>
        <h2>${escapeHtml(r.nameZh || r.name)}</h2>
        <p class="hero-sub">${escapeHtml(r.name || "")}</p>
        <div class="hero-badges"><span class="hero-badge">用户绘制</span><span class="hero-badge">${r.coords?.length || 0} 个节点</span><span class="hero-badge">等级 ${r.rank || 7}</span></div>
      </div>
      <div class="detail-body">
        <p class="lead">这是用户绘制的自定义河段，保存在本机项目数据中；导出项目 JSON 可随鱼点一起迁移。</p>
        ${r.note ? `<p>${escapeHtml(r.note)}</p>` : ""}
        <div class="detail-actions">
          <button class="primary-btn small" data-action="edit-custom-river" data-id="${escapeAttr(id)}">${icon("edit")}编辑</button>
          <button class="secondary-btn" data-action="zoom-custom-river" data-id="${escapeAttr(id)}">${icon("locate")}定位</button>
          <button class="danger-btn" data-action="delete-custom-river" data-id="${escapeAttr(id)}">${icon("trash")}删除</button>
        </div>
      </div>`;
    openDetail(html);
  }

  /* ------------------------------------------------------------------ */
  /* forms                                                               */
  /* ------------------------------------------------------------------ */
  function countryOptions(selectedIso = "") {
    return `<option value="">— 请选择 —</option>` + GEO.countries.features
      .slice().sort((a, b) => a.properties.name_zh.localeCompare(b.properties.name_zh, "zh"))
      .map(f => `<option value="${escapeAttr(f.properties.iso)}" ${f.properties.iso === selectedIso ? "selected" : ""}>${escapeHtml(f.properties.name_zh)}</option>`)
      .join("");
  }
  function speciesOptions(selectedId = "") {
    return state.species.map(s => `<option value="${escapeAttr(s.id)}" ${s.id === selectedId ? "selected" : ""}>${escapeHtml(s.name)} · ${escapeHtml(s.scientific)}</option>`).join("");
  }
  function sourceOptions(selectedId = "") {
    return `<option value="${ATLAS_SOURCE.id}" selected>${escapeHtml(ATLAS_SOURCE.account)}</option>`;
  }

  function mergeSpeciesOptions(excludeId = "") {
    return [...state.species]
      .filter(sp => sp.id !== excludeId)
      .sort((a, b) => String(a.scientific || a.name || "").localeCompare(String(b.scientific || b.name || ""), "en", { sensitivity: "base" }))
      .map(sp => `<option value="${escapeAttr(sp.id)}">${escapeHtml(sp.name)} — ${escapeHtml(sp.scientific)}</option>`)
      .join("");
  }

  function openFishForm(options = {}) {
    const existing = options.occId ? getOccurrence(options.occId) : null;
    const draft = options.draft || {};
    const lat = Number.isFinite(+options.lat) ? +options.lat
      : existing ? +existing.lat : Number.isFinite(+draft.lat) ? +draft.lat : -3.1;
    const lng = Number.isFinite(+options.lng) ? +options.lng
      : existing ? +existing.lng : Number.isFinite(+draft.lng) ? +draft.lng : -60;
    const speciesId = draft.speciesId || existing?.speciesId || options.speciesId || state.species[0]?.id || "";
    if (!state.species.length) { toast("请先新增一个鱼种。", "warn"); openSpeciesForm(); return; }
    const sourceId = draft.sourceId || existing?.sourceId || options.sourceId || ATLAS_SOURCE.id;
    const guessedCountry = options.countryIso || draft.countryIso || existing?.countryIso || guessCountry(lat, lng);
    openModal({
      title: existing ? "编辑鱼类分布点" : "新增鱼类分布点",
      subtitle: "坐标使用 WGS84。可从 Google Maps 或其他 GIS 工具复制经纬度；南美洲经度为负，南纬为负。",
      icon: "fish",
      size: "wide",
      body: `
        <form id="fish-form" class="form-grid">
          <div class="form-field full"><label>鱼种 <em>*</em></label><select name="speciesId" required>${speciesOptions(speciesId)}</select></div>
          <div class="form-field"><label>产地 / 地名 <em>*</em></label><input name="locality" required maxlength="80" value="${escapeAttr(draft.locality ?? existing?.locality ?? "")}" placeholder="例如：特罗旺 Trovao"></div>
          <div class="form-field"><label>河流 / 水体</label><input name="river" maxlength="60" value="${escapeAttr(draft.river ?? existing?.river ?? "")}" placeholder="例如：瓦乌佩斯河下游"></div>
          <div class="form-field"><label>国家 / 地区 <em>*</em></label><select name="countryIso" required>${countryOptions(guessedCountry || "")}</select></div>
          <div class="form-field"><label>标签方位</label><select name="labelSide">
            ${[["right","右侧"],["left","左侧"],["top","上方"],["bottom","下方"]].map(([k,v]) => `<option value="${k}" ${((draft.labelSide || existing?.labelSide) || "right") === k ? "selected" : ""}>${v}</option>`).join("")}
          </select></div>
          <div class="form-field"><label>纬度 Latitude <em>*</em></label><input name="lat" type="number" step="any" min="-90" max="90" required value="${escapeAttr(lat)}"><span class="hint">南纬为负值。巴西马瑙斯约 -3.10。</span></div>
          <div class="form-field"><label>经度 Longitude <em>*</em></label><input name="lng" type="number" step="any" min="-180" max="180" required value="${escapeAttr(lng)}"><span class="hint">西经为负值。巴西马瑙斯约 -60.02。</span></div>
          <div class="form-field full form-pick-row">
            <button class="secondary-btn" type="button" id="pick-on-map">${icon("locate")}在地图上选点</button>
            <span class="hint">点击后在地图上选择位置，经纬度会自动回填；已填写的产地、鱼种等不会丢失。</span>
          </div>
          <div class="form-field full"><label>来源</label><select name="sourceId">${sourceOptions(sourceId)}</select></div>
        </form>`,
      footer: `<span class="left micro-note">${existing ? "保存后会立刻更新地图与本地数据。" : "保存后会立刻落图，并写入本机本地存储。"}</span>
               <button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="modal-submit">${existing ? "保存修改" : "添加鱼点"}</button>`,
      onMount(backdrop) {
        const form = $("#fish-form", backdrop);
        $("#pick-on-map", backdrop).addEventListener("click", () => {
          const fd = new FormData(form);
          const draft = {};
          fd.forEach((value, key) => { draft[key] = String(value); });
          draft.occId = existing?.id || "";
          pendingFishDraft = draft;
          fishPickMode = true;
          closeModal();
          setPickMode(true, true);
          toast("请在地图上点击选择分布点位置；Esc 可退出选点。", "info", 4200);
        });
        const submit = () => {
          const fd = new FormData(form);
          const locality = String(fd.get("locality") || "").trim();
          const species = getSpecies(String(fd.get("speciesId")));
          const countryIso = String(fd.get("countryIso") || "");
          const latV = parseFloat(fd.get("lat"));
          const lngV = parseFloat(fd.get("lng"));
          if (!locality) return showFormError(form, "请填写产地 / 地名。");
          if (!species) return showFormError(form, "请选择鱼种。");
          if (!countryIso) return showFormError(form, "请选择国家 / 地区。");
          if (!Number.isFinite(latV) || latV < -90 || latV > 90) return showFormError(form, "纬度应在 -90 到 90 之间。");
          if (!Number.isFinite(lngV) || lngV < -180 || lngV > 180) return showFormError(form, "经度应在 -180 到 180 之间。");
          if (latV < -58 || latV > 15 || lngV < -95 || lngV > -30) {
            return showFormError(form, "这个坐标不在南美洲范围内。若确需记录，请确认后修改范围限制，或先导出数据在外部处理。");
          }
          const sourceId = String(fd.get("sourceId") || "user");
          const rec = existing || {
            id: uid("fish"),
            addedAt: nowIso(),
            precision: "unverified"
          };
          rec.speciesId = species.id;
          rec.locality = locality;
          rec.river = String(fd.get("river") || "").trim();
          rec.countryIso = countryIso;
          rec.country = countryName(countryIso);
          rec.lat = +latV.toFixed(5);
          rec.lng = +lngV.toFixed(5);
          rec.labelSide = String(fd.get("labelSide") || "right");
          rec.sourceId = sourceId;
          rec.updatedAt = nowIso();
          if (!existing) state.occurrences.push(rec);
          if (state.settings.speciesVisible[species.id] === false) state.settings.speciesVisible[species.id] = true;
          saveState();
          closeModal();
          buildFish();
          renderSidebar();
          buildSearchIndex();
          updateFishReadout();
          openOccurrenceDetail(rec.id);
          toast(existing ? "分布点已更新。" : "分布点已添加并落图。", "ok");
        };
        $("#modal-submit", backdrop).addEventListener("click", submit);
        form.addEventListener("submit", e => { e.preventDefault(); submit(); });
      }
    });
  }

  function openPortForm(portId = null, latlng = null) {
    const existing = portId ? getPort(portId) : null;
    openModal({
      title: existing ? "编辑港口城市" : "新增港口城市",
      subtitle: "港口、河口港与内河港都使用同一套坐标；WGS84。",
      icon: "anchor",
      size: "wide",
      body: `
        <form id="port-form" class="form-grid">
          <div class="form-field"><label>中文名 <em>*</em></label><input name="name" required maxlength="50" value="${escapeAttr(existing?.name || "")}" placeholder="例如：桑托斯"></div>
          <div class="form-field"><label>英文名</label><input name="nameEn" maxlength="60" value="${escapeAttr(existing?.nameEn || "")}" placeholder="Santos"></div>
          <div class="form-field"><label>国家 / 地区 <em>*</em></label><select name="countryIso" required>${countryOptions(existing?.countryIso || "")}</select></div>
          <div class="form-field"><label>类型</label><select name="type">${["海港", "河港", "河口港", "综合港"].map(t => `<option ${existing?.type === t ? "selected" : "default"}>${t}</option>`).join("")}</select></div>
          <div class="form-field"><label>纬度 <em>*</em></label><input name="lat" type="number" step="any" required value="${escapeAttr(existing?.lat ?? latlng?.lat ?? -23.96)}"></div>
          <div class="form-field"><label>经度 <em>*</em></label><input name="lng" type="number" step="any" required value="${escapeAttr(existing?.lng ?? latlng?.lng ?? -46.33)}"></div>
          <div class="form-field"><label>重要度</label><select name="rank"><option value="1" ${existing?.rank === 1 ? "selected" : ""}>1 · 主要枢纽</option><option value="2" ${existing?.rank === 2 ? "selected" : ""}>2 · 区域港口</option><option value="3" ${existing?.rank === 3 ? "selected" : ""}>3 · 一般港口</option></select></div>
          <div class="form-field"><label>所在水体</label><input name="water" maxlength="60" value="${escapeAttr(existing?.water || "")}" placeholder="例如：大西洋 / 巴拉那河"></div>
          <div class="form-field full"><label>港口说明</label><textarea name="note" maxlength="300" placeholder="港口功能、主要货类、历史或区位说明。">${escapeHtml(existing?.note || "")}</textarea></div>
        </form>`,
      footer: `<span class="left micro-note">内置港口为公开地理资料整理，可自由校正。</span>
               <button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="modal-submit">${existing ? "保存修改" : "添加港口"}</button>`,
      onMount(backdrop) {
        const form = $("#port-form", backdrop);
        const submit = () => {
          const fd = new FormData(form);
          const name = String(fd.get("name") || "").trim();
          const countryIso = String(fd.get("countryIso") || "");
          const latV = parseFloat(fd.get("lat"));
          const lngV = parseFloat(fd.get("lng"));
          if (!name) return showFormError(form, "请填写港口名称。");
          if (!countryIso) return showFormError(form, "请选择国家 / 地区。");
          if (!Number.isFinite(latV) || !Number.isFinite(lngV)) return showFormError(form, "请填写有效坐标。");
          const rec = existing || { id: uid("port") };
          rec.name = name;
          rec.nameEn = String(fd.get("nameEn") || "").trim();
          rec.countryIso = countryIso;
          rec.country = countryName(countryIso);
          rec.type = String(fd.get("type") || "海港");
          rec.rank = parseInt(fd.get("rank"), 10) || 2;
          rec.water = String(fd.get("water") || "").trim();
          rec.lat = +latV.toFixed(5);
          rec.lng = +lngV.toFixed(5);
          rec.note = String(fd.get("note") || "").trim();
          if (!existing) state.ports.push(rec);
          saveState();
          closeModal();
          buildPorts();
          buildSearchIndex();
          renderSidebar();
          openPortDetail(rec.id);
          toast(existing ? "港口信息已更新。" : "港口已添加。", "ok");
        };
        $("#modal-submit", backdrop).addEventListener("click", submit);
        form.addEventListener("submit", e => { e.preventDefault(); submit(); });
      }
    });
  }

  function openSpeciesForm(speciesId = null) {
    const existing = speciesId ? getSpecies(speciesId) : null;
    const formImages = existing ? speciesImages(existing) : [];
    let pendingCover = existing?.coverId || formImages[0]?.id || null;
    openModal({
      title: existing ? "编辑鱼种档案" : "新增鱼种",
      subtitle: "鱼种档案与分布点分开管理；新增鱼种后可连续添加多个产地。",
      icon: "fish",
      size: "wide",
      body: `
        <form id="species-form" class="form-grid">
          <div class="form-field"><label>中文名 <em>*</em></label><input name="name" required maxlength="40" value="${escapeAttr(existing?.name || "")}" placeholder="例如：伊丽莎白短鲷"></div>
          <div class="form-field"><label>学名 <em>*</em></label><input name="scientific" required maxlength="80" value="${escapeAttr(existing?.scientific || "")}" placeholder="Apistogramma elizabethae"></div>
          <div class="form-field full"><label>曾用名 / 其他名</label><textarea name="otherNames" maxlength="700" placeholder="每行一个，或用逗号、顿号分隔">${escapeHtml(speciesOtherNames(existing).join("\n"))}</textarea></div>
          <div class="form-field"><label>属</label><input name="genus" maxlength="60" value="${escapeAttr(existing?.genus || "Apistogramma")}" placeholder="Apistogramma"></div>
          <div class="form-field"><label>类群 / 家族</label><input name="group" maxlength="80" value="${escapeAttr(existing?.group || "")}" placeholder="例如：A. elizabethae 组"></div>
          <div class="form-field"><label>图鉴 / 编号</label><input name="code" maxlength="40" value="${escapeAttr(existing?.code || "")}" placeholder="例如：A208 / CF 编号"></div>
          <div class="form-field"><label>分布国家 / 地区</label><input name="region" maxlength="100" value="${escapeAttr(existing?.region || "")}" placeholder="例如：巴西、秘鲁、哥伦比亚"></div>
          <div class="form-field full"><p class="micro-note">地图颜色与标记符号由“类群 / 家族”自动统一，不需要逐种设置颜色。</p></div>
          ${existing ? `<div class="form-field full form-images-field">
            <div class="form-images-head"><label>鱼种图片</label><span>${formImages.length} 张 · 删除在保存后生效</span></div>
            ${formImages.length ? `<div class="form-image-list">${formImages.map((img, i) => `
              <div class="form-image-item ${img.id === pendingCover ? "is-cover" : ""}" data-form-image="${escapeAttr(img.id)}">
                <img src="${escapeAttr(imageThumb(img))}" alt="${escapeAttr(img.caption || existing.name)}">
                <div class="form-image-text"><strong>${escapeHtml(img.caption || `图片 ${i + 1}`)}</strong><span>${img.id === pendingCover ? "封面图片" : "图库图片"}</span></div>
                <button class="form-cover-btn ${img.id === pendingCover ? "is-cover" : ""}" type="button" data-form-cover="${escapeAttr(img.id)}">${img.id === pendingCover ? "当前封面" : "设为封面"}</button>
                <button class="form-image-delete" type="button" data-delete-form-image="${escapeAttr(img.id)}">删除</button>
              </div>`).join("")}</div>` : `<p class="micro-note form-images-empty">暂无图片。保存后可在鱼种详情中添加图片。</p>`}
          </div>` : ""}
          <div class="form-field full"><label>简介</label><textarea name="summary" maxlength="700">${escapeHtml(existing?.summary || "")}</textarea></div>
          <div class="form-field full"><label>分类备注</label><textarea name="note" maxlength="500">${escapeHtml(existing?.note || "")}</textarea></div>
          <div class="form-field full"><label>资料来源</label><select name="sourceId">${sourceOptions(existing?.sourceId || ATLAS_SOURCE.id)}</select></div>
        </form>`,
      footer: `<span class="left micro-note">学名建议使用 FishBase / Eschmeyer 目录核对。</span>
               <button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="modal-submit">${existing ? "保存修改" : "创建鱼种"}</button>`,
      onMount(backdrop) {
        const form = $("#species-form", backdrop);
        const pendingDeletes = new Set();
        $$(".color-presets button", backdrop).forEach(btn => btn.addEventListener("click", () => {
          $('input[name="color"]', form).value = btn.dataset.color;
        }));
        $$("[data-form-cover]", form).forEach(btn => btn.addEventListener("click", () => {
          pendingCover = btn.dataset.formCover;
          $$(".form-image-item", form).forEach(item => {
            const isCover = item.dataset.formImage === pendingCover;
            item.classList.toggle("is-cover", isCover);
            const label = $(".form-image-text span", item);
            if (label) label.textContent = isCover ? "封面图片" : "图库图片";
            const coverBtn = $(".form-cover-btn", item);
            if (coverBtn) {
              coverBtn.classList.toggle("is-cover", isCover);
              coverBtn.textContent = isCover ? "当前封面" : "设为封面";
            }
          });
        }));
        $$("[data-delete-form-image]", form).forEach(btn => btn.addEventListener("click", () => {
          const id = btn.dataset.deleteFormImage;
          const item = btn.closest(".form-image-item");
          if (pendingDeletes.has(id)) {
            pendingDeletes.delete(id);
            item?.classList.remove("pending-delete");
            btn.textContent = "删除";
          } else {
            pendingDeletes.add(id);
            item?.classList.add("pending-delete");
            btn.textContent = "撤销";
          }
        }));
        const submit = () => {
          const fd = new FormData(form);
          const name = String(fd.get("name") || "").trim();
          const scientific = String(fd.get("scientific") || "").trim();
          if (!name) return showFormError(form, "请填写中文名。");
          if (!scientific) return showFormError(form, "请填写学名。");
          const duplicate = state.species.find(s => s.scientific.toLowerCase() === scientific.toLowerCase() && s.id !== existing?.id);
          if (duplicate) return showFormError(form, `学名已存在于「${duplicate.name}」。`);
          const rec = existing || {
            id: uid("species"),
            status: "用户添加",
            code: "",
            group: "",
            colorSoft: "#e8f0fe",
            images: [],
            addedAt: nowIso()
          };
          rec.name = name;
          rec.scientific = scientific;
          rec.genus = String(fd.get("genus") || "").trim();
          rec.group = String(fd.get("group") || "").trim();
          rec.code = String(fd.get("code") || "").trim();
          rec.region = String(fd.get("region") || "").trim();
          rec.color = String(fd.get("color") || PALETTE[0]);
          rec.colorSoft = `${rec.color}22`;
          rec.summary = String(fd.get("summary") || "").trim();
          rec.note = String(fd.get("note") || "").trim();
          rec.otherNames = parseOtherNames(fd.get("otherNames"));
          rec.sourceId = String(fd.get("sourceId") || ATLAS_SOURCE.id);
          if (existing && pendingDeletes.size) {
            rec.images = speciesImages(rec).filter(img => !pendingDeletes.has(img.id));
          }
          if (!rec.images.some(img => img.id === pendingCover)) pendingCover = rec.images[0]?.id || null;
          rec.coverId = pendingCover;
          delete rec.nameEn;
          delete rec.author;
          delete rec.family;
          delete rec.size;
          delete rec.water;
          delete rec.habitat;
          if (!existing) {
            state.species.push(rec);
            state.settings.speciesVisible[rec.id] = true;
          }
          saveState();
          closeModal();
          buildFish();
          renderSidebar();
          buildSearchIndex();
          openSpeciesDetail(rec.id);
          toast(existing ? "鱼种档案已更新。" : "鱼种已创建，可以添加分布点了。", "ok");
        };
        $("#modal-submit", backdrop).addEventListener("click", submit);
        form.addEventListener("submit", e => { e.preventDefault(); submit(); });
      }
    });
  }

  function openRiverForm(points, existingId = null) {
    const existing = existingId ? state.customRivers.find(r => r.id === existingId) : null;
    const coords = existing ? existing.coords : points.map(ll => [+ll.lat.toFixed(5), +ll.lng.toFixed(5)]);
    openModal({
      title: existing ? "编辑自定义河段" : "保存自定义河段",
      subtitle: `当前河段有 ${coords.length} 个节点。河段会作为独立图层保存在项目数据中。`,
      icon: "river",
      size: "narrow",
      body: `
        <form id="river-form" class="form-grid">
          <div class="form-field"><label>中文名 <em>*</em></label><input name="nameZh" required maxlength="40" value="${escapeAttr(existing?.nameZh || "")}" placeholder="例如：帕拉蒂河"></div>
          <div class="form-field"><label>原文名 / 英文名</label><input name="name" maxlength="60" value="${escapeAttr(existing?.name || "")}" placeholder="Rio Parati"></div>
          <div class="form-field"><label>河段等级</label><select name="rank">${[1,2,3,4,5,6,7,8].map(n => `<option value="${n}" ${String(existing?.rank || 7) === String(n) ? "selected" : ""}>${n}${n <= 3 ? " · 主要" : n <= 6 ? " · 支流" : " · 小溪"}</option>`).join("")}</select></div>
          <div class="form-field"><label>起点 / 终点</label><input disabled value="${escapeAttr(coords.length ? `${coords[0][0].toFixed(3)}, ${coords[0][1].toFixed(3)} → ${coords[coords.length-1][0].toFixed(3)}, ${coords[coords.length-1][1].toFixed(3)}` : "")}"></div>
          <div class="form-field full"><label>备注</label><textarea name="note" maxlength="300" placeholder="河段来源、依据或待核实说明。">${escapeHtml(existing?.note || "")}</textarea></div>
        </form>`,
      footer: `<button class="secondary-btn" type="button" data-close>取消</button>
               <button class="primary-btn" type="button" id="modal-submit">${existing ? "保存修改" : "保存河段"}</button>`,
      onClose() {
        if (!existing && drawing) clearDrawing();
      },
      onMount(backdrop) {
        const form = $("#river-form", backdrop);
        const submit = () => {
          const fd = new FormData(form);
          const nameZh = String(fd.get("nameZh") || "").trim();
          if (!nameZh) return showFormError(form, "请填写河段名称。");
          const rec = existing || { id: uid("river"), coords, createdAt: nowIso() };
          rec.nameZh = nameZh;
          rec.name = String(fd.get("name") || "").trim();
          rec.rank = parseInt(fd.get("rank"), 10) || 7;
          rec.note = String(fd.get("note") || "").trim();
          if (!existing) state.customRivers.push(rec);
          saveState();
          closeModal();
          clearDrawing();
          buildCustomRivers();
          buildSearchIndex();
          renderSidebar();
          openCustomRiverDetail(rec.id);
          toast(existing ? "河段已更新。" : "自定义河段已保存。", "ok");
        };
        $("#modal-submit", backdrop).addEventListener("click", submit);
        form.addEventListener("submit", e => { e.preventDefault(); submit(); });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* delete                                                              */
  /* ------------------------------------------------------------------ */
  function deleteOccurrence(id) {
    const occ = getOccurrence(id);
    if (!occ) return;
    confirmDialog({
      title: "删除这条分布记录？",
      message: `将删除「${escapeHtml(occ.locality)}」的坐标记录。此操作会写入本地数据，但可通过导出的项目备份恢复。`,
      confirmText: "删除记录",
      onConfirm() {
        state.occurrences = state.occurrences.filter(o => o.id !== id);
        saveState();
        buildFish();
        buildSearchIndex();
        renderSidebar();
        updateFishReadout();
        closeDetail();
        toast("分布记录已删除。", "ok");
      }
    });
  }

  function deletePort(id) {
    const p = getPort(id);
    if (!p) return;
    confirmDialog({
      title: "删除这个港口？",
      message: `将移除「${escapeHtml(p.name)}」及其坐标。内置港口可随时通过“恢复内置数据”找回。`,
      confirmText: "删除港口",
      onConfirm() {
        state.ports = state.ports.filter(x => x.id !== id);
        saveState();
        buildPorts();
        buildSearchIndex();
        renderSidebar();
        closeDetail();
        toast("港口已删除。", "ok");
      }
    });
  }

  function openMergeSpeciesModal(sourceId) {
    const source = getSpecies(sourceId);
    if (!source) return;
    const targets = state.species.filter(sp => sp.id !== sourceId);
    if (!targets.length) {
      toast("当前没有其他鱼种档案可供合并。", "warn");
      return;
    }
    openModal({
      title: "合并鱼种档案",
      subtitle: `将「${source.name}」合并到另一个鱼种`,
      icon: "layers",
      size: "narrow",
      body: `
        <form id="merge-species-form" class="form-grid">
          <div class="form-field full"><label>合并到鱼种档案 <em>*</em></label>
            <select id="merge-target-species" required>${mergeSpeciesOptions(sourceId)}</select>
          </div>
        </form>
        <p class="micro-note" style="margin-top:10px;line-height:1.6">合并后，本鱼种的名称会加入目标鱼种的“曾用名 / 其他名”，本鱼种的分布点、图片和空缺信息会转入目标档案，原档案随后删除。此操作不可撤销，建议先保存或导出项目 JSON。</p>`,
      footer: `<button class="secondary-btn" type="button" data-close>取消</button>
               <button class="danger-btn" type="button" id="merge-species-submit">确认合并</button>`,
      onMount(backdrop) {
        $("#merge-species-submit", backdrop).addEventListener("click", () => {
          const targetId = $("#merge-target-species", backdrop).value;
          if (!targetId) return;
          mergeSpeciesInto(sourceId, targetId);
        });
      }
    });
  }

  function mergeSpeciesInto(sourceId, targetId) {
    const source = getSpecies(sourceId);
    const target = getSpecies(targetId);
    if (!source || !target || source.id === target.id) {
      toast("无法合并：目标鱼种无效。", "warn");
      return;
    }
    const occs = speciesOccurrences(source.id);
    occs.forEach(occ => {
      occ.speciesId = target.id;
      occ.updatedAt = nowIso();
    });

    const mergedNames = speciesOtherNames(target);
    [source.name, source.scientific, ...speciesOtherNames(source)].forEach(candidate => {
      const value = String(candidate || "").trim();
      if (!value) return;
      if (value.toLowerCase() === target.name.toLowerCase()
        || value.toLowerCase() === target.scientific.toLowerCase()) return;
      if (!mergedNames.some(item => item.toLowerCase() === value.toLowerCase())) mergedNames.push(value);
    });
    target.otherNames = mergedNames;

    if (!Array.isArray(target.images)) target.images = [];
    let movedImages = 0;
    let skippedImages = 0;
    speciesImages(source).forEach(img => {
      if (target.images.length >= MAX_IMAGES_PER_SPECIES) { skippedImages += 1; return; }
      const duplicate = target.images.some(item => item.id === img.id || (img.src && item.src === img.src) || (img.data && item.data === img.data));
      if (duplicate) return;
      target.images.push(img);
      movedImages += 1;
    });
    if (!target.coverId || !target.images.some(img => img.id === target.coverId)) {
      const sourceCover = coverImage(source);
      target.coverId = target.images.find(img => img.id === sourceCover?.id)?.id || target.images[0]?.id || null;
    }

    ["genus", "group", "code", "region", "summary", "note", "sourceId", "tomcId"].forEach(key => {
      if (!String(target[key] || "").trim() && source[key]) target[key] = source[key];
    });

    target.updatedAt = nowIso();
    state.species = state.species.filter(sp => sp.id !== source.id);
    delete state.settings.speciesVisible[source.id];
    state.settings.speciesVisible[target.id] = true;
    saveState();
    closeModal();
    buildFish();
    renderSidebar();
    buildSearchIndex();
    updateFishReadout();
    openSpeciesDetail(target.id);
    const suffix = skippedImages ? `；另有 ${skippedImages} 张图片因目标图库已满未转入` : "";
    toast(`已将「${source.name}」合并到「${target.name}」，转入 ${occs.length} 个分布点、${movedImages} 张图片${suffix}。`, "ok", 5200);
  }

  function deleteSpecies(id) {
    const sp = getSpecies(id);
    if (!sp) return;
    const count = speciesOccurrences(id).length;
    confirmDialog({
      title: "删除这个鱼种？",
      message: `将删除「${escapeHtml(sp.name)}」的档案${count ? `，并同时删除其 ${count} 个分布点` : ""}。建议先导出项目 JSON 备份。`,
      confirmText: "删除鱼种",
      onConfirm() {
        state.species = state.species.filter(s => s.id !== id);
        state.occurrences = state.occurrences.filter(o => o.speciesId !== id);
        delete state.settings.speciesVisible[id];
        saveState();
        buildFish();
        buildSearchIndex();
        renderSidebar();
        updateFishReadout();
        closeDetail();
        toast("鱼种及其分布点已删除。", "ok");
      }
    });
  }

  function deleteCustomRiver(id) {
    const r = state.customRivers.find(x => x.id === id);
    if (!r) return;
    confirmDialog({
      title: "删除自定义河段？",
      message: `将移除「${escapeHtml(r.nameZh || r.name)}」。`,
      confirmText: "删除河段",
      onConfirm() {
        state.customRivers = state.customRivers.filter(x => x.id !== id);
        saveState();
        buildCustomRivers();
        buildSearchIndex();
        renderSidebar();
        closeDetail();
        toast("自定义河段已删除。", "ok");
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* edit mode / drawing                                                  */
  /* ------------------------------------------------------------------ */
  function setEditMode(on) {
    if (on && pickMode) {
      pickMode = false;
      mapEl.classList.remove("pick-mode");
      $("#btn-pick")?.classList.remove("active");
    }
    editMode = on;
    document.body.classList.toggle("is-editing", on);
    $("#btn-edit").classList.toggle("is-active", on);
    $("#edit-dock").hidden = !on;
    syncDragging();
    if (on) {
      dismissWelcome();
      map.doubleClickZoom.disable();
      setAddType("fish");
      toast("编辑模式：点击地图放置鱼点；拖动标记校正坐标。", "info", 4600);
    } else {
      map.doubleClickZoom.enable();
      addType = null;
      cancelDrawing();
      mapEl.classList.remove("adding", "drawing");
      $("#btn-edit").innerHTML = `${icon("edit")}<span>编辑</span>`;
      closeDetail();
    }
  }

  function setAddType(type) {
    addType = type;
    drawing = null;
    mapEl.classList.toggle("adding", editMode && !!type);
    mapEl.classList.remove("drawing");
    $$(".dock-btn[data-add]").forEach(b => b.classList.toggle("active", b.dataset.add === type));
    $$(".dock-btn[data-draw]").forEach(b => b.classList.remove("active"));
    if (type === "fish") $("#dock-hint").textContent = "点击地图放置新鱼点";
    else if (type === "port") $("#dock-hint").textContent = "点击地图放置新港口";
    else $("#dock-hint").textContent = "选择要添加的数据";
  }

  function startDrawing() {
    if (!editMode) setEditMode(true);
    drawing = { points: [], preview: null, vertices: [] };
    addType = null;
    mapEl.classList.remove("adding");
    mapEl.classList.add("drawing");
    $$(".dock-btn[data-add]").forEach(b => b.classList.remove("active"));
    $$(".dock-btn[data-draw]").forEach(b => b.classList.add("active"));
    $("#dock-hint").textContent = "单击加点，完成后点“完成绘制”";
    toast("绘制河段：在地图上依次点击节点，完成后点“完成绘制”。", "info", 5000);
    map.doubleClickZoom.disable();
  }

  function addDrawPoint(latlng) {
    if (!drawing) return;
    drawing.points.push(latlng);
    if (drawing.preview) map.removeLayer(drawing.preview);
    const latlngs = drawing.points.map(p => [p.lat, p.lng]);
    drawing.preview = L.polyline(latlngs, {
      pane: "customPane", color: "#e08a1e", weight: 3.5,
      dashArray: "7 5", opacity: 0.95, interactive: false
    }).addTo(map);
    const marker = L.circleMarker(latlng, {
      pane: "customPane", radius: 4, color: "#fff", weight: 2,
      fillColor: "#d97706", fillOpacity: 1, interactive: false
    }).addTo(map);
    drawing.vertices.push(marker);
  }

  function finishDrawing() {
    if (!drawing || drawing.points.length < 2) {
      toast("至少需要两个节点才能保存河段。", "warn");
      return;
    }
    map.doubleClickZoom.enable();
    openRiverForm(drawing.points);
    $("#dock-hint").textContent = "河段编辑中…";
  }

  function clearDrawing() {
    if (!drawing) return;
    if (drawing.preview) map.removeLayer(drawing.preview);
    drawing.vertices.forEach(v => map.removeLayer(v));
    drawing = null;
    mapEl.classList.remove("drawing");
    map.doubleClickZoom.enable();
    if (editMode) setAddType("fish");
  }

  function cancelDrawing() {
    if (!drawing) return;
    clearDrawing();
  }

  function setPickMode(on, silent = false) {
    pickMode = !!on;
    if (!pickMode) {
      fishPickMode = false;
      pendingFishDraft = null;
    }
    if (pickMode && editMode) setEditMode(false);
    mapEl.classList.toggle("pick-mode", pickMode);
    $("#btn-pick")?.classList.toggle("active", pickMode);
    if (!silent) toast(pickMode ? "取点模式：点击地图任意位置选择坐标，Esc 退出。" : "已退出取点模式。", "info", 2800);
  }

  function handlePickClick(e) {
    if (!pickMode) return;
    if (e.target.closest(".leaflet-control, .leaflet-popup, .coord-pick, .map-hint, .sidebar, .detail-panel")) return;
    const rect = map.getContainer().getBoundingClientRect();
    const latlng = map.containerPointToLatLng([e.clientX - rect.left, e.clientY - rect.top]);
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (fishPickMode) {
      const draft = pendingFishDraft || {};
      const lat = +latlng.lat.toFixed(5);
      const lng = +latlng.lng.toFixed(5);
      const countryIso = guessCountry(lat, lng) || draft.countryIso || "";
      fishPickMode = false;
      setPickMode(false, true);
      openFishForm({ ...draft, lat, lng, countryIso, draft });
      toast(`已选点：${formatLatLng(lat, lng)}，经纬度已回填。`, "ok", 3600);
      return;
    }
    showCoordinatePicker(latlng);
  }

  function showCoordinatePicker(latlng) {
    const lat = +latlng.lat.toFixed(6);
    const lng = +latlng.lng.toFixed(6);
    if (coordPickMarker) map.removeLayer(coordPickMarker);
    coordPickMarker = L.circleMarker([lat, lng], {
      pane: "fishPane", radius: 5.5, color: "#0b6e8a", weight: 2,
      fillColor: "#fff", fillOpacity: 1, interactive: false
    }).addTo(map);
    const popup = L.popup({
      className: "coord-pick-popup", closeButton: true, autoPan: true,
      maxWidth: 280, offset: [0, -7]
    }).setLatLng([lat, lng]).setContent(`
      <div class="coord-pick">
        <p>已选坐标 · WGS84</p>
        <strong class="mono">${escapeHtml(formatLatLng(lat, lng))}</strong>
        <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
        <button class="coord-pick-copy" type="button" data-copy-picked data-lat="${lat}" data-lng="${lng}">复制坐标</button>
      </div>
    `).openOn(map);
    $("#coord-readout").textContent = `已选 ${formatLatLng(lat, lng)}`;
    setTimeout(() => {
      popup.getElement()?.querySelector("[data-copy-picked]")?.addEventListener("click", e => {
        e.stopPropagation();
        copyText(`${lat}, ${lng}`);
      });
    }, 0);
  }

  function onMapClick(e) {
    if (e.originalEvent?.target?.closest?.(".leaflet-popup, .leaflet-control")) return;
    if (!editMode) {
      if (isTablet()) sidebar.classList.remove("open");
      showCoordinatePicker(e.latlng);
      return;
    }
    if (drawing) {
      addDrawPoint(e.latlng);
      return;
    }
    if (addType === "fish") openFishForm({ lat: +e.latlng.lat.toFixed(5), lng: +e.latlng.lng.toFixed(5) });
    else if (addType === "port") openPortForm(null, e.latlng);
  }

  /* ------------------------------------------------------------------ */
  /* search                                                              */
  /* ------------------------------------------------------------------ */
  let searchIndex = [];

  function buildSearchIndex() {
    const items = [];
    GEO.countries.features.forEach(f => {
      const p = f.properties;
      items.push({
        type: "country", id: p.iso,
        title: p.name_zh, sub: `${p.name_en} · 国家 / 地区`,
        icon: "globe", lat: p.label?.[1], lng: p.label?.[0],
        keywords: `${p.name_zh} ${p.name_en} ${p.iso}`.toLowerCase()
      });
    });
    (SEED.riverLabels || []).forEach(r => {
      items.push({
        type: "river", id: r.name, title: r.zh, sub: `${r.name} · 河流`,
        icon: "river", lat: r.lat, lng: r.lng,
        keywords: `${r.zh} ${r.name} ${RIVER_ALIASES[r.name] || ""} 河流 水系`.toLowerCase()
      });
    });
    const knownRivers = new Set(
      (SEED.riverLabels || []).flatMap(r => [normName(r.name), normName(r.zh)]).filter(Boolean)
    );
    const seenRiverNames = new Set();
    GEO.rivers.features.forEach(f => {
      const p = f.properties || {};
      const name = String(p.name || "").trim();
      if (!name) return;
      const key = normName(name);
      if (seenRiverNames.has(key)) return;
      seenRiverNames.add(key);
      const zh = hasChinese(p.name_zh) ? p.name_zh : (RIVER_ZH_EXTRA[name] || name);
      if (knownRivers.has(key) || knownRivers.has(normName(zh))) return;
      const coords = f.geometry?.coordinates || [];
      const mid = Array.isArray(coords[Math.floor(coords.length / 2)]) ? coords[Math.floor(coords.length / 2)] : null;
      items.push({
        type: "river", id: name, title: zh, sub: `${name} · 河流`,
        icon: "river", lat: mid?.[1], lng: mid?.[0],
        keywords: `${zh} ${name} ${RIVER_ALIASES[name] || ""} 河流 水系`.toLowerCase()
      });
    });
    state.ports.forEach(p => {
      items.push({
        type: "port", id: p.id, title: p.name,
        sub: `${p.nameEn || ""} · ${p.country} · ${p.type}`,
        icon: "anchor", lat: p.lat, lng: p.lng,
        keywords: `${p.name} ${p.nameEn || ""} ${p.country} 港口 海港 河港`.toLowerCase()
      });
    });
    state.species.forEach(s => {
      items.push({
        type: "species", id: s.id, title: s.name,
        sub: `${s.scientific} · 短鲷档案`,
        icon: "fish", lat: null, lng: null,
        keywords: `${s.name} ${s.scientific} ${s.genus || ""} ${s.code || ""} ${s.region || ""} ${speciesOtherNames(s).join(" ")}`.toLowerCase()
      });
    });
    (TOMC.taxa || []).forEach(t => {
      items.push({
        type: "taxon", id: t.id, title: t.name,
        sub: `${taxonStatus(t).label} · ${[t.group, t.complex].filter(Boolean).join(" › ")}`,
        icon: "database", lat: null, lng: null,
        keywords: taxonSearchText(t)
      });
    });
    state.occurrences.forEach(o => {
      const sp = getSpecies(o.speciesId);
      items.push({
        type: "occurrence", id: o.id, title: o.locality,
        sub: `${sp?.name || ""} · ${o.country || ""}`,
        icon: "pin", lat: o.lat, lng: o.lng,
        keywords: `${o.locality} ${o.river || ""} ${o.country || ""} ${sp?.name || ""} ${sp?.scientific || ""}`.toLowerCase()
      });
    });
    state.customRivers.forEach(r => {
      const mid = r.coords?.[Math.floor((r.coords.length || 1) / 2)];
      items.push({
        type: "customRiver", id: r.id, title: r.nameZh || r.name,
        sub: `${r.name || ""} · 自定义河段`,
        icon: "river", lat: mid?.[0], lng: mid?.[1],
        keywords: `${r.nameZh || ""} ${r.name || ""} 自定义 河段`.toLowerCase()
      });
    });
    searchIndex = items;
  }

  function renderSearch(query) {
    const box = $("#search-results");
    const q = normalizeFilterText(query);
    searchActiveIndex = -1;
    if (!q) { box.hidden = true; box.innerHTML = ""; searchItems = []; return; }
    const matches = searchIndex
      .map(item => {
        const title = foldSearchText(item.title);
        const keywords = foldSearchText(item.keywords);
        const sub = foldSearchText(item.sub);
        let score = 0;
        if (title.includes(q)) score += 4;
        if (keywords.includes(q)) score += 2;
        if (sub.includes(q)) score += 1;
        return { item, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map(x => x.item);
    searchItems = matches;
    if (!matches.length) {
      box.innerHTML = `<div class="search-empty">没有找到“${escapeHtml(query)}”。可尝试国家、河流、港口、鱼种或产地名。</div>`;
      box.hidden = false;
      return;
    }
    const groups = [
      ["鱼种 / 鱼点", matches.filter(x => x.type === "species" || x.type === "occurrence")],
      ["TomC 分类索引", matches.filter(x => x.type === "taxon")],
      ["河流", matches.filter(x => x.type === "river" || x.type === "customRiver")],
      ["港口", matches.filter(x => x.type === "port")],
      ["国家 / 地区", matches.filter(x => x.type === "country")]
    ];
    box.innerHTML = groups.filter(g => g[1].length).map(([label, list]) => `
      <div class="search-group-label">${label}</div>
      ${list.map(item => `<button class="search-result" data-type="${item.type}" data-id="${escapeAttr(item.id)}" type="button">
        <span class="sr-icon">${icon(item.icon)}</span>
        <span class="sr-text"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.sub)}</span></span>
      </button>`).join("")}
    `).join("");
    box.hidden = false;
  }

  function focusSearchItem(type, id) {
    closeSearch();
    if (type === "country") {
      openCountryDetail(id);
      const layer = countryLayers.get(id);
      if (layer) map.flyToBounds(layer.getBounds(), { padding: [50, 50], maxZoom: 5, duration: 0.9 });
    } else if (type === "river") {
      const r = SEED.riverLabels.find(x => x.name === id || x.zh === id);
      if (findRiverFeature(r?.name || id)) openRiverDetail(r?.name || id);
      highlightRiver(r?.name || id);
    } else if (type === "customRiver") {
      const r = state.customRivers.find(x => x.id === id);
      openCustomRiverDetail(id);
      if (r?.coords?.length) map.flyToBounds(L.latLngBounds(r.coords), { padding: [60, 60], maxZoom: 7, duration: 0.9 });
    } else if (type === "port") {
      const p = getPort(id);
      if (!p) return;
      openPortDetail(id);
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 6), { duration: 0.8 });
    } else if (type === "species") {
      focusSpecies(id);
    } else if (type === "taxon") {
      openTaxonDetail(id);
    } else if (type === "occurrence") {
      const o = getOccurrence(id);
      if (!o) return;
      openOccurrenceDetail(id);
      map.flyTo([o.lat, o.lng], Math.max(map.getZoom(), 6.5), { duration: 0.8 });
    }
  }

  function closeSearch() {
    $("#search-results").hidden = true;
    $("#search-results").innerHTML = "";
    $("#search-input").blur();
  }

  /* ------------------------------------------------------------------ */
  /* data management                                                     */
  /* ------------------------------------------------------------------ */
  function projectStats() {
    return {
      countries: GEO.countries.features.length,
      rivers: GEO.rivers.features.length,
      ports: state.ports.length,
      species: state.species.length,
      occurrences: state.occurrences.length,
      exact: state.occurrences.filter(o => o.precision === "exact").length
    };
  }

  function openTomcModal(initialGroup = "") {
    if (!TOMC.taxa?.length) {
      toast("TomC 鱼种索引数据未载入。", "warn");
      return;
    }
    const filter = { q: "", group: initialGroup || "", status: "all", limit: 1000 };
    const tableCount = new Set(TOMC.taxa.map(t => t.table).filter(Boolean)).size;
    const groupOptions = (TOMC.groups || []).map(g => `<option value="${escapeAttr(g.name)}" ${g.name === filter.group ? "selected" : ""}>${escapeHtml(g.name)} · ${g.count}</option>`).join("");
    const lineageOptions = (TOMC.lineages || []).map(l => `<option value="${escapeAttr(l.name)}" ${l.name === filter.group ? "selected" : ""}>${escapeHtml(l.name)} · ${l.count}</option>`).join("");
    openModal({
      title: "TomC 鱼种索引",
      subtitle: `Mike Wise 汇编 · ${TOMC.pageUpdated} · TomC 编者观点`,
      icon: "database",
      size: "xwide",
      modalClass: "tomc-modal",
      body: `
        <div class="tomc-controls">
        <div class="tomc-toolbar">
          <label class="tomc-search">${icon("search")}<input id="tomc-q" type="search" autocomplete="off" placeholder="搜索学名、异名、A 编号或分布…"></label>
          <select id="tomc-group" aria-label="按分类筛选"><option value="">全部分类 · ${TOMC.count}</option><optgroup label="谱系 / 一级分类">${lineageOptions}</optgroup><optgroup label="物种群 / Sublineage">${groupOptions}</optgroup></select>
          <select id="tomc-status" aria-label="按名录状态筛选">
            <option value="all">全部状态</option>
            <option value="described">已描述种</option>
            <option value="undescribed">未描述型</option>
            <option value="cf">近似 cf.</option>
            <option value="aff">亲缘 aff.</option>
          </select>
        </div>
        <div class="tomc-summary" id="tomc-summary"></div>
        </div>
        <div class="tomc-list" id="tomc-list"></div>
        <div class="tomc-more-wrap"><button class="secondary-btn" id="tomc-more" type="button" hidden>显示更多</button></div>`,
      footer: `<button class="secondary-btn" type="button" id="tomc-export">${icon("download")}导出筛选 CSV</button>
               <button class="secondary-btn" type="button" data-close>关闭</button>`,
      onMount(backdrop) {
        const qEl = $("#tomc-q", backdrop);
        const groupEl = $("#tomc-group", backdrop);
        const statusEl = $("#tomc-status", backdrop);
        const listEl = $("#tomc-list", backdrop);
        const summaryEl = $("#tomc-summary", backdrop);
        const moreEl = $("#tomc-more", backdrop);
        const bodyEl = $(".modal-body", backdrop);

        const currentRows = () => {
          const q = filter.q.trim().toLowerCase();
          return TOMC.taxa.filter(t =>
            (!filter.group || t.group === filter.group || t.lineage === filter.group) &&
            (filter.status === "all" || t.status === filter.status) &&
            (!q || taxonSearchText(t).includes(q))
          );
        };

        const render = () => {
          const all = currentRows();
          const rows = all.slice(0, filter.limit);
          const described = all.filter(t => t.status === "described").length;
          summaryEl.textContent = `共 ${TOMC.taxa.length} 条 · 显示 ${rows.length} / ${all.length} · 已描述 ${described} · ${(TOMC.lineages || []).length} 谱系 / ${tableCount} 表${filter.group ? ` · ${filter.group}` : ""}`;
          if (!rows.length) {
            listEl.innerHTML = `<div class="tomc-empty">没有匹配的鱼种。可清空搜索或切换分类。</div>`;
            moreEl.hidden = true;
            return;
          }
          const byLineage = new Map();
          rows.forEach(t => {
            const lineage = t.lineage || "未分类";
            if (!byLineage.has(lineage)) byLineage.set(lineage, []);
            byLineage.get(lineage).push(t);
          });
          const lineageOrder = [...(TOMC.lineages || []).map(l => l.name), ...byLineage.keys()]
            .filter((name, index, list) => list.indexOf(name) === index);
          const sections = lineageOrder.filter(name => byLineage.has(name)).map(lineage => {
            const byTable = new Map();
            byLineage.get(lineage).forEach(t => {
              const key = t.table || 0;
              if (!byTable.has(key)) byTable.set(key, []);
              byTable.get(key).push(t);
            });
            let prevGroup = null;
            let prevComplex = null;
            let prevSubcomplex = null;
            const parts = [`<h1 class="tomc-lineage-title">${escapeHtml(lineage)}</h1>`];
            [...byTable.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([table, list]) => {
              const head = list[0];
              if (head.group !== prevGroup) {
                if (head.group) parts.push(`<h2 class="tomc-group-title">${escapeHtml(head.group)}</h2>`);
                prevGroup = head.group;
                prevComplex = null;
                prevSubcomplex = null;
              }
              if (head.complex !== prevComplex) {
                if (head.complex) parts.push(`<h3 class="tomc-complex-title">${escapeHtml(head.complex)}</h3>`);
                prevComplex = head.complex;
                prevSubcomplex = null;
              }
              if (head.subcomplex !== prevSubcomplex) {
                if (head.subcomplex) parts.push(`<h4 class="tomc-subcomplex-title">${escapeHtml(head.subcomplex)}</h4>`);
                prevSubcomplex = head.subcomplex;
              }
              const body = list.map(t => {
                const nameHtml = escapeHtml(t.name).replace(/^A\.(\s+)/, "<i>A.</i>$1");
                const other = (t.otherNames || []).filter(Boolean);
                const aNumber = t.aNumber && t.aNumber !== "-" ? t.aNumber : "";
                const distribution = t.distribution && t.distribution !== "—" ? t.distribution : "";
                return `<tr class="tomc-table-row" data-taxon="${escapeAttr(t.id)}" title="打开 ${escapeAttr(t.name)} 详情">
                  <td class="tomc-td-name"><span class="tomc-name">${nameHtml}</span></td>
                  <td class="tomc-td-other${other.length ? "" : " is-empty"}" data-label="异名">${other.length ? other.map(n => `<span>${escapeHtml(n)}</span>`).join("<br>") : ""}</td>
                  <td class="tomc-td-a${aNumber ? "" : " is-empty"}" data-label="A 编号">${escapeHtml(aNumber)}</td>
                  <td class="tomc-td-dist${distribution ? "" : " is-empty"}" data-label="分布">${escapeHtml(distribution)}</td>
                </tr>`;
              }).join("");
              parts.push(`<div class="tomc-table-wrap">
                <table class="tomc-table">
                  <thead><tr><th>Name</th><th>Other Names</th><th>A-No.</th><th>Distribution</th></tr></thead>
                  <tbody>${body}</tbody>
                </table>
              </div>`);
            });
            return `<section class="tomc-lineage-section">${parts.join("")}</section>`;
          }).join("");
          listEl.innerHTML = `<div class="tomc-sections">${sections}</div>`;
          moreEl.hidden = all.length <= filter.limit;
        };

        qEl.addEventListener("input", () => { filter.q = qEl.value; filter.limit = 1000; if (bodyEl) bodyEl.scrollTop = 0; render(); });
        groupEl.addEventListener("change", () => { filter.group = groupEl.value; filter.limit = 1000; if (bodyEl) bodyEl.scrollTop = 0; render(); });
        statusEl.addEventListener("change", () => { filter.status = statusEl.value; filter.limit = 1000; if (bodyEl) bodyEl.scrollTop = 0; render(); });
        moreEl.addEventListener("click", () => { filter.limit += 250; render(); });
        listEl.addEventListener("click", e => {
          const row = e.target.closest("[data-taxon]");
          if (!row) return;
          closeModal();
          openTaxonDetail(row.dataset.taxon);
        });
        $("#tomc-export", backdrop).addEventListener("click", () => {
          const rows = currentRows();
          const header = ["lineage", "name", "scientific", "status", "group", "complex", "subcomplex", "a_number", "other_names", "distribution", "source_url"];
          const body = rows.map(t => [t.lineage, t.name, t.scientific, taxonStatus(t).label, t.group, t.complex, t.subcomplex, t.aNumber, (t.otherNames || []).join("; "), t.distribution, TOMC.url]);
          download(`TomC-Apistogramma-索引-${stamp()}.csv`, "\ufeff" + toCSV([header, ...body]), "text/csv;charset=utf-8");
        });
        render();
      }
    });
  }

  function openDataModal() {
    const s = projectStats();
    openModal({
      title: "数据管理",
      subtitle: "所有修改会自动保存在本机；建议定期导出项目备份。",
      icon: "database",
      size: "wide",
      body: `
        <div class="data-summary">
          <div><strong>${s.countries}</strong><span>国家 / 地区</span></div>
          <div><strong>${s.rivers}</strong><span>河段</span></div>
          <div><strong>${s.ports}</strong><span>港口</span></div>
          <div><strong>${s.occurrences}</strong><span>鱼类分布点</span></div>
        </div>
        <div class="data-grid">
          <button class="data-card" data-export="project" type="button"><span class="dc-icon">${icon("download")}</span><strong>导出项目 JSON</strong><span>完整备份鱼种、鱼点、港口、自定义河段与设置。推荐。</span></button>
          <button class="data-card" data-import="project" type="button"><span class="dc-icon">${icon("upload")}</span><strong>导入项目 JSON</strong><span>用备份替换当前项目；会覆盖本机数据。</span></button>
          <button class="data-card" data-export="csv" type="button"><span class="dc-icon">${icon("download")}</span><strong>导出鱼点 CSV</strong><span>适合 Excel 编辑、批量校对与论文附录。</span></button>
          <button class="data-card" data-import="csv" type="button"><span class="dc-icon">${icon("upload")}</span><strong>导入鱼点 CSV</strong><span>按坐标追加，自动创建不存在的鱼种。</span></button>
          <button class="data-card" data-export="geojson" type="button"><span class="dc-icon">${icon("globe")}</span><strong>导出 GeoJSON</strong><span>鱼点、港口与自定义河段，可直接进 QGIS / ArcGIS。</span></button>
          <button class="data-card" data-export="template" type="button"><span class="dc-icon">${icon("download")}</span><strong>下载 CSV 模板</strong><span>包含表头与两行示例，便于团队填写。</span></button>
          <button class="data-card" data-open="tomc" type="button"><span class="dc-icon">${icon("database")}</span><strong>TomC 鱼种索引</strong><span>${TOMC.count} 条 Apistogramma 物种/型记录，含分类、异名、A 编号与分布。</span></button>
          ${BUILTIN_BACKUP ? `<button class="data-card" data-restore-builtin="1" type="button"><span class="dc-icon">${icon("fish")}</span><strong>恢复内置鱼种档案</strong><span>将内置的 ${BUILTIN_BACKUP.species?.length || 0} 个鱼种、${BUILTIN_BACKUP.occurrences?.length || 0} 个鱼点和照片档案导入本应用。</span></button>` : ""}
          <button class="data-card danger" data-action="reset" type="button"><span class="dc-icon">${icon("trash")}</span><strong>恢复内置数据</strong><span>清除本机修改，回到首批「短鲷视野」数据。</span></button>
        </div>
        <p class="data-note">坐标统一为 WGS84。CSV 表头必须保留：species_name, scientific_name, locality, country, lat, lng, precision, source_id, source_note, note。精确度可选 exact / basin / city / unverified。导出的 GeoJSON 使用 EPSG:4326。TomC 分类索引是文字名录，导出 CSV 不含坐标，也不会自动生成鱼点。</p>`,
      footer: `<span class="left micro-note">最后保存：${escapeHtml(formatDateTime(state.project.updatedAt))}</span>
               <button class="secondary-btn" type="button" data-close>关闭</button>`,
      onMount(backdrop) {
        $$("[data-export]", backdrop).forEach(btn => btn.addEventListener("click", () => {
          const kind = btn.dataset.export;
          if (kind === "project") exportProject();
          if (kind === "csv") exportCSV();
          if (kind === "geojson") exportGeoJSON();
          if (kind === "template") downloadCSVTemplate();
        }));
        $$("[data-import]", backdrop).forEach(btn => btn.addEventListener("click", () => {
          fileImportMode = btn.dataset.import === "project" ? "project" : "csv";
          fileInput.accept = fileImportMode === "project" ? ".json,application/json" : ".csv,text/csv";
          fileInput.click();
        }));
        $('[data-open="tomc"]', backdrop)?.addEventListener("click", () => {
          closeModal();
          openTomcModal();
        });
        $('[data-restore-builtin="1"]', backdrop)?.addEventListener("click", () => {
          confirmDialog({
            title: "恢复内置鱼种档案？",
            message: "将用内置鱼种档案替换当前鱼种、鱼点和图片档案。当前修改会被覆盖，建议先导出项目 JSON。",
            confirmText: "导入并重新载入",
            onConfirm() {
              state = normalizeState(BUILTIN_BACKUP);
              persistState({ quiet: true }).finally(() => location.reload());
            }
          });
        });
        $('[data-action="reset"]', backdrop)?.addEventListener("click", () => {
          closeModal();
          confirmDialog({
            title: "恢复内置数据？",
            message: "当前所有本地修改（鱼点、鱼种、港口、自定义河段）都会被清除，且无法撤销。建议先导出项目 JSON。",
            confirmText: "恢复内置数据",
            onConfirm() {
              localStorage.removeItem(STORAGE_KEY);
              state = freshState();
              idbClear().catch(() => {}).then(() => persistState({ quiet: true })).finally(() => location.reload());
            }
          });
        });
      }
    });
  }

  function openAboutModal() {
    openModal({
      title: "关于与数据说明",
      icon: "info",
      size: "wide",
      body: `
        <div class="about-hero">
          <img class="about-logo" src="assets/fish-logo.webp" alt="短鲷视野鱼种水彩 logo">
          <h3>短鲷视野-南美短鲷分布图谱</h3>
          <p>南美洲水系、国家、港口与短鲷分布的只读参考地图。</p>
          <p class="about-owner">© 短鲷视野 · Vince Pao。保留所有权利。</p>
        </div>
        <div class="about-section">
          <h4>数据来源</h4>
          <p><strong>短鲷视野·Vince Pao</strong>：鱼类产地、表现型与饲养资料；<strong>TomC / Mike Wise 等</strong>：Apistogramma 分类名录与异名、A 编号、分布；<strong>Roland Kipper</strong>：已描述种模式产地地图与照片；<strong>Natural Earth + HydroRIVERS</strong>：国界、主要河流与中小支流；Esri：在线底图。</p>
          ${state.sources.filter(s => !["duan-diao-shi-ye", "duan-diao-shi-ye-2", "duan-diao-shi-ye-3"].includes(s.id)).map(s => {
            const link = safeUrl(s.url);
            return `<div class="about-source">
              <strong>${escapeHtml(s.account)} · ${escapeHtml(s.title)}</strong>
              <span>${escapeHtml(s.type || "微信公众号篇目")}${link ? ` · <a href="${escapeAttr(link)}" target="_blank" rel="noopener">原文链接</a>` : " · 暂无公开稳定链接；可在搜狗微信检索账号"}</span>
              <p>${escapeHtml(s.note || "")}</p>
            </div>`;
          }).join("")}
        </div>
        <div class="about-section">
          <h4>TomC / Tom Christoffersen 分类索引</h4>
          <p>内置 Mike Wise / TomC 的 <i>Apistogramma</i> Species List：${TOMC.count} 条物种 / 型 / 种群记录，其中 ${TOMC.describedCount} 条为已描述种；按物种群、复合群与亚复合群编排，含异名、A 编号与分布。索引条目默认不落图，避免把文字分布误当成采集坐标。</p>
          <p class="micro-note">分类与分组为 TomC 名录编者观点，不等同于正式分类学修订。索引截至 ${escapeHtml(TOMC.pageUpdated)}。</p>
        </div>
        <div class="about-section">
          <h4>模式产地</h4>
          <p>Roland Kipper 的公开 Google My Maps 收录了 ${TYPE_LOCALITIES.count} 个已描述种的模式产地（${escapeHtml(TYPE_LOCALITIES.year)}）。应用首次启动会与 TomC 名录比对，匹配成功的条目自动并入鱼种档案并写入精确模式产地坐标；模式产地文字在地图上常显，当前共 ${state.species.length} 个鱼种、${state.occurrences.length} 个鱼点。</p>
          <p class="micro-note">可获取的模式产地鱼只照片已缓存到本地并加入对应鱼种档案图库；照片版权归 Roland Kipper / 原拍摄者所有。</p>
          <p class="micro-note">模式产地是命名标本的采集地，不等同于整个分布区，也不等同于近期采集点。</p>
        </div>
        <div class="about-section">
          <h4>鱼点坐标说明</h4>
          <p>鱼点除模式产地有准确坐标外，其余坐标均为大概位置，仅作参考。</p>
        </div>
        <div class="about-section">
          <h4>底图说明</h4>
          <p>在线底图使用 Esri World Street Map 与 World Imagery；网络不可达时可使用完全离线的“极简水系”底图。</p>
          <div class="basemap-warning">${icon("warning")} 当前坐标标注与底图叠加使用 WGS84。Esri 底图坐标系与 WGS84 基本一致；不要直接混用高德、腾讯等 GCJ-02 坐标，否则鱼点会偏移。</div>
        </div>
        <div class="about-section">
          <h4>底图与地理数据</h4>
          <p>国家边界与河流来自 Natural Earth（1:50m admin-0、1:10m rivers + lake centerlines，公有领域），并追加巴拉圭河、伊卡纳河、乌阿图芒河、特费河等河段。港口城市为公开地理资料整理。</p>
        </div>
        <div class="about-section">
          <h4>联系方式</h4>
          <p>使用者可关注微信公众号“短鲷视野”后台私信联系作者。</p>
        </div>
        <div class="about-section">
          <h4>版本</h4>
          <p>v${escapeHtml(APP_VERSION)} · ${escapeHtml(APP_UPDATED)} · 纯静态离线应用，无后端、无账号、无遥测。</p>
        </div>`,
      footer: `<span class="left micro-note">用于产地记录与研究交流，不替代正式分类学文献。</span>
               <button class="secondary-btn" type="button" data-close>关闭</button>`
    });
  }

  async function download(filename, text, mime = "text/plain;charset=utf-8", options = {}) {
    if (options.backup && window.atlasBackup?.save) {
      try {
        const result = await window.atlasBackup.save(filename, text);
        if (!result?.ok) throw new Error(result?.error || "备份写入失败");
        return true;
      } catch (error) {
        console.error(error);
        if (!options.quiet) toast(`备份写入失败：${filename}`, "warn", 4200);
      }
    }
    const blob = new Blob([text], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    if (!options.quiet) toast(`已生成 ${filename}`, "ok");
    return true;
  }

  function stamp() {
    const d = new Date();
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  function exportProject(options = {}) {
    const payload = Object.assign({}, state, { project: Object.assign({}, state.project, { updatedAt: nowIso() }) });
    return download(`短鲷视野-南美短鲷分布图谱-项目备份-${stamp()}.json`, JSON.stringify(payload, null, 2), "application/json", options);
  }

  function exportCSV(options = {}) {
    const header = ["species_id", "species_name", "scientific_name", "locality", "river", "country", "country_iso", "lat", "lng", "precision", "label_side", "source_id", "source_note", "note", "updated_at"];
    const rows = state.occurrences.map(o => {
      const sp = getSpecies(o.speciesId);
      return [o.speciesId, sp?.name || "", sp?.scientific || "", o.locality, o.river || "", o.country || "", o.countryIso || "", o.lat, o.lng, o.precision, o.labelSide || "right", o.sourceId || "", o.sourceNote || "", o.note || "", o.updatedAt || ""];
    });
    return download(`南美短鲷分布点-${stamp()}.csv`, "\ufeff" + toCSV([header, ...rows]), "text/csv;charset=utf-8", options);
  }

  function downloadCSVTemplate() {
    const header = ["species_id", "species_name", "scientific_name", "locality", "river", "country", "country_iso", "lat", "lng", "precision", "label_side", "source_id", "source_note", "note"];
    const rows = [
      ["apistogramma-elizabethae", "伊丽莎白短鲷", "Apistogramma elizabethae", "特罗旺 Trovao", "瓦乌佩斯河下游", "巴西", "BRA", 0.0333, -67.4333, "exact", "right", "duan-diao-shi-ye", "原文给出 0°02′N、67°26′W", "示例行，可删除"],
      ["taeniacara-candidi", "蓝袖短鲷", "Taeniacara candidi", "马瑙斯 Manaus", "内格罗河下游", "巴西", "BRA", -3.1019, -60.025, "city", "left", "duan-diao-shi-ye-2", "城市参考点", "示例行，可删除"]
    ];
    download("南美短鲷分布点-CSV模板.csv", "\ufeff" + toCSV([header, ...rows]), "text/csv;charset=utf-8");
  }

  function toCSV(rows) {
    return rows.map(row => row.map(cell => {
      const s = String(cell ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(",")).join("\r\n");
  }

  function parseCSV(text) {
    const rows = [];
    let row = [], cell = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (ch === "\r") { /* ignore */ }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => String(c).trim() !== ""));
  }

  function exportGeoJSON(options = {}) {
    const features = [];
    state.occurrences.forEach(o => {
      const sp = getSpecies(o.speciesId);
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [+o.lng, +o.lat] },
        properties: {
          kind: "fish", species: sp?.name, scientific: sp?.scientific, species_id: o.speciesId,
          locality: o.locality, river: o.river, country: o.country, country_iso: o.countryIso,
          precision: o.precision, label_side: o.labelSide || "right", source: sourceArticle(o.sourceId), source_note: o.sourceNote, note: o.note
        }
      });
    });
    state.ports.forEach(p => {
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [+p.lng, +p.lat] },
        properties: {
          kind: "port", name: p.name, name_en: p.nameEn, country: p.country,
          country_iso: p.countryIso, type: p.type, rank: p.rank, water: p.water, note: p.note
        }
      });
    });
    state.customRivers.forEach(r => {
      features.push({
        type: "Feature",
        geometry: { type: "LineString", coordinates: (r.coords || []).map(c => [c[1], c[0]]) },
        properties: { kind: "custom_river", name: r.name, name_zh: r.nameZh, rank: r.rank, note: r.note }
      });
    });
    return download(`短鲷视野-南美短鲷分布图谱-${stamp()}.geojson`, JSON.stringify({ type: "FeatureCollection", features }, null, 2), "application/geo+json", options);
  }

  async function handleImportFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      if (fileImportMode === "project") {
        const parsed = JSON.parse(text);
        if (!parsed || !Array.isArray(parsed.species) || !Array.isArray(parsed.occurrences)) {
          throw new Error("不是有效的项目备份：缺少 species 或 occurrences 数组。");
        }
        const next = normalizeState(parsed);
        state = next;
        persistState({ quiet: true }).finally(() => setTimeout(() => location.reload(), 350));
        toast("项目已导入，正在重新载入地图…", "ok");
      } else {
        importCSV(text);
      }
    } catch (err) {
      console.error(err);
      toast(`导入失败：${err.message || err}`, "error", 6000);
    } finally {
      fileImportMode = null;
      fileInput.value = "";
    }
  }

  function importCSV(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error("CSV 为空或只有表头。");
    const header = rows[0].map(h => h.trim().toLowerCase());
    const idx = name => header.indexOf(name);
    const latI = idx("lat"), lngI = idx("lng");
    if (latI === -1 || lngI === -1) throw new Error("CSV 缺少 lat / lng 列。");
    const get = (row, name) => idx(name) === -1 ? "" : String(row[idx(name)] ?? "").trim();
    let added = 0, skipped = 0, speciesAdded = 0;
    for (const row of rows.slice(1)) {
      const lat = parseFloat(get(row, "lat")), lng = parseFloat(get(row, "lng"));
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) { skipped++; continue; }
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) { skipped++; continue; }
      const speciesId = get(row, "species_id");
      const speciesName = get(row, "species_name");
      const scientific = get(row, "scientific_name");
      let sp = (speciesId && getSpecies(speciesId)) || state.species.find(s => s.scientific.toLowerCase() === scientific.toLowerCase()) || state.species.find(s => s.name === speciesName);
      if (!sp) {
        sp = {
          id: speciesId || uid("species"), name: speciesName || scientific || "未命名鱼种",
          scientific: scientific || "sp.", nameEn: "", author: "", family: "慈鲷科 Cichlidae",
          genus: "Apistogramma", group: "", code: "",
          color: PALETTE[state.species.length % PALETTE.length], colorSoft: "#e8f0fe",
          size: "", water: "", habitat: "", summary: "由 CSV 导入自动创建，请补充档案。",
          note: "", sourceId: "user", status: "CSV 导入"
        };
        state.species.push(sp);
        state.settings.speciesVisible[sp.id] = true;
        speciesAdded++;
      }
      const locality = get(row, "locality") || "未命名产地";
      const countryIso = get(row, "country_iso").toUpperCase();
      const sourceId = get(row, "source_id") || "user";
      const sourceNote = get(row, "source_note");
      const dup = state.occurrences.find(o =>
        o.speciesId === sp.id && Math.abs(+o.lat - lat) < 0.00001 && Math.abs(+o.lng - lng) < 0.00001 &&
        String(o.locality).toLowerCase() === locality.toLowerCase()
      );
      if (dup) { skipped++; continue; }
      state.occurrences.push({
        id: uid("fish"), speciesId: sp.id, locality,
        river: get(row, "river"), country: get(row, "country") || countryName(countryIso),
        countryIso: countryIso || "", lat: +lat.toFixed(5), lng: +lng.toFixed(5),
        precision: PRECISION[get(row, "precision")] ? get(row, "precision") : "unverified",
        labelSide: ["right", "left", "top", "bottom"].includes(get(row, "label_side")) ? get(row, "label_side") : "right",
        sourceId, sourceNote, note: get(row, "note"),
        addedAt: nowIso(), updatedAt: nowIso()
      });
      added++;
    }
    saveState();
    buildFish();
    renderSidebar();
    buildSearchIndex();
    updateFishReadout();
    closeModal();
    toast(`CSV 导入完成：新增 ${added} 个点${speciesAdded ? `、${speciesAdded} 个鱼种` : ""}，跳过 ${skipped} 行。`, "ok", 6000);
  }

  /* ------------------------------------------------------------------ */
  /* copy / external links                                               */
  /* ------------------------------------------------------------------ */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("坐标已复制。", "ok", 1800);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast("坐标已复制。", "ok", 1800); }
      catch { toast("复制失败，请手动选择坐标。", "warn"); }
      ta.remove();
    }
  }

  function openGoogleMaps(lat, lng) {
    const url = `https://www.google.com/maps?q=${lat},${lng}`;
    window.open(url, "_blank", "noopener");
  }

  /* ------------------------------------------------------------------ */
  /* events                                                              */
  /* ------------------------------------------------------------------ */
  function handleDetailAction(action, el) {
    const id = el.dataset.id;
    if (action === "copy-coord") copyText(`${el.dataset.lat}, ${el.dataset.lng}`);
    else if (action === "gmaps") openGoogleMaps(el.dataset.lat, el.dataset.lng);
    else if (action === "edit-occ") openFishForm({ occId: id });
    else if (action === "delete-occ") deleteOccurrence(id);
    else if (action === "focus-occ") {
      const o = getOccurrence(id);
      if (o) map.flyTo([o.lat, o.lng], Math.max(map.getZoom(), 7), { duration: 0.8 });
    } else if (action === "open-occ") {
      openOccurrenceDetail(id);
      const o = getOccurrence(id);
      if (o) map.flyTo([o.lat, o.lng], Math.max(map.getZoom(), 6.5), { duration: 0.8 });
    } else if (action === "open-species") openSpeciesDetail(id);
    else if (action === "add-occ-species") {
      setEditMode(true);
      openFishForm({ speciesId: id, lat: map.getCenter().lat, lng: map.getCenter().lng });
    } else if (action === "edit-species") openSpeciesForm(id);
    else if (action === "merge-species") openMergeSpeciesModal(id);
    else if (action === "delete-species") deleteSpecies(id);
    else if (action === "add-image") openAddImageModal(id);
    else if (action === "manage-images") openManageImagesModal(id);
    else if (action === "view-image") openImageLightbox(el.dataset.species, el.dataset.image);
    else if (action === "gallery-pick") {
      const sp = getSpecies(el.dataset.species);
      const img = speciesImages(sp).find(x => x.id === el.dataset.image);
      if (!img) return;
      const main = $(".gallery-main");
      if (main) {
        main.dataset.image = img.id;
        const im = $("img", main);
        if (im) im.src = imageSrc(img);
        const cap = $(".gallery-caption", main);
        if (cap) cap.textContent = img.caption || sp.name;
      }
      $$(".gallery-thumb").forEach(t => t.classList.toggle("active", t.dataset.image === img.id));
    }
    else if (action === "open-port") openPortDetail(id);
    else if (action === "edit-port") openPortForm(id);
    else if (action === "delete-port") deletePort(id);
    else if (action === "focus-port") {
      const p = getPort(id);
      if (p) map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 6), { duration: 0.8 });
    } else if (action === "zoom-country") {
      const layer = countryLayers.get(id);
      if (layer) map.flyToBounds(layer.getBounds(), { padding: [50, 50], maxZoom: 5, duration: 0.9 });
    } else if (action === "add-occ-country") {
      setEditMode(true);
      openFishForm({ countryIso: id, lat: map.getCenter().lat, lng: map.getCenter().lng });
    } else if (action === "flash-river") highlightRiver(id);
    else if (action === "add-occ-river") {
      const feature = findRiverFeature(id);
      const r = SEED.riverLabels.find(x => x.name === id);
      setEditMode(true);
      openFishForm({ speciesId: state.species[0]?.id, lat: r?.lat || map.getCenter().lat, lng: r?.lng || map.getCenter().lng });
    } else if (action === "tomc-add") {
      addTaxonToSpecies(id, false);
    } else if (action === "tomc-add-occ") {
      addTaxonToSpecies(id, true);
    } else if (action === "tomc-back") {
      openTomcModal();
    } else if (action === "open-type-locality") {
      openTypeLocalityDetail(id);
    } else if (action === "open-tomc") {
      openTaxonDetail(id);
    } else if (action === "focus-tl") {
      const tl = getTypeLocality(id);
      if (!tl) return;
      map.flyTo([tl.lat, tl.lng], Math.max(map.getZoom(), 7), { duration: 0.8 });
    } else if (action === "edit-custom-river") {
      const r = state.customRivers.find(x => x.id === id);
      if (r) openRiverForm(r.coords.map(c => L.latLng(c[0], c[1])), id);
    } else if (action === "zoom-custom-river") {
      const r = state.customRivers.find(x => x.id === id);
      if (r?.coords?.length) map.flyToBounds(L.latLngBounds(r.coords), { padding: [60, 60], maxZoom: 7, duration: 0.9 });
    } else if (action === "delete-custom-river") deleteCustomRiver(id);
  }

  function clearRiverHighlight() {
    if (riverHighlightLayer) {
      map.removeLayer(riverHighlightLayer);
      riverHighlightLayer = null;
    }
  }

  function highlightRiver(name) {
    if (!map) return false;
    clearRiverHighlight();
    const key = normName(name);
    const features = (GEO.rivers?.features || []).concat(HYDRO.features || []).filter(feature => {
      const p = feature.properties || {};
      return normName(p.name) === key || normName(p.name_zh) === key;
    });
    if (!features.length) {
      toast("没有找到这条河段的几何数据。", "warn");
      return false;
    }
    const collection = { type: "FeatureCollection", features };
    riverHighlightLayer = L.layerGroup();
    const casing = L.geoJSON(collection, {
      pane: "riversPane", interactive: false,
      style: { color: "#ffffff", weight: 9, opacity: .96, lineCap: "round", lineJoin: "round" }
    });
    const core = L.geoJSON(collection, {
      pane: "riversPane", interactive: false,
      style: { color: "#1a73e8", weight: 5.2, opacity: 1, lineCap: "round", lineJoin: "round" }
    });
    riverHighlightLayer.addLayer(casing);
    riverHighlightLayer.addLayer(core);
    riverHighlightLayer.addTo(map);
    core.bringToFront();
    const bounds = core.getBounds();
    if (bounds.isValid()) map.flyToBounds(bounds, { padding: [70, 70], maxZoom: 7.5, duration: .9 });
    return true;
  }

  function bindGlobalEvents() {
    $("#btn-layers").addEventListener("click", event => {
      event.stopPropagation();
      const popover = $("#layers-popover");
      const willOpen = popover.hidden;
      if (willOpen) {
        renderBasemapGrid();
        renderLayerList();
      }
      popover.hidden = !willOpen;
      $("#btn-layers").classList.toggle("is-active", willOpen);
    });
    $("#layers-close").addEventListener("click", () => {
      $("#layers-popover").hidden = true;
      $("#btn-layers").classList.remove("is-active");
    });
    document.addEventListener("pointerdown", event => {
      const popover = $("#layers-popover");
      if (popover.hidden) return;
      if (popover.contains(event.target) || $("#btn-layers").contains(event.target)) return;
      popover.hidden = true;
      $("#btn-layers").classList.remove("is-active");
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !$("#layers-popover").hidden) {
        $("#layers-popover").hidden = true;
        $("#btn-layers").classList.remove("is-active");
      }
    });
    $("#btn-mobile-menu").addEventListener("click", () => sidebar.classList.toggle("open"));
    $("#btn-pick").addEventListener("click", () => setPickMode(!pickMode));
    $("#btn-data").addEventListener("click", openDataModal);
    $("#btn-about").addEventListener("click", openAboutModal);
    $("#btn-locale").addEventListener("click", () => {
      applyLocale(currentLocale === "zh-TW" ? "zh-CN" : "zh-TW");
    });
    $("#btn-edit").addEventListener("click", () => setEditMode(!editMode));
    $("#btn-save").addEventListener("click", saveNow);
    $("#btn-source-info").addEventListener("click", openAboutModal);
    $("#brand-link").addEventListener("click", e => {
      e.preventDefault();
      map.flyToBounds([[-56.5, -82], [12.5, -34]], { padding: [10, 10], duration: 0.9 });
      closeDetail();
      if (isTablet()) sidebar.classList.remove("open");
    });

    $("#layer-list").addEventListener("click", e => {
      const btn = e.target.closest("[data-layer]");
      if (btn) toggleLayer(btn.dataset.layer);
    });
    $("#basemap-grid").addEventListener("click", e => {
      const card = e.target.closest("[data-basemap]");
      if (!card) return;
      setBasemap(card.dataset.basemap);
      $("#basemap-note").textContent = BASEMAPS[card.dataset.basemap]?.url
        ? "已手动选择在线底图；瓦片不可达时可切换到极简水系。"
        : "极简水系不依赖在线瓦片，适合离线使用。";
    });
    const filterInput = $("#species-filter");
    const syncSpeciesFilter = () => {
      speciesFilter = filterInput.value;
      speciesPage = 1;
      renderSpeciesList();
    };
    filterInput.addEventListener("input", syncSpeciesFilter);
    filterInput.addEventListener("search", syncSpeciesFilter);
    filterInput.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        filterInput.value = "";
        speciesFilter = "";
        speciesPage = 1;
        renderSpeciesList();
        e.stopPropagation();
      }
    });
    $("#species-filter-clear").addEventListener("click", () => {
      filterInput.value = "";
      speciesFilter = "";
      speciesPage = 1;
      renderSpeciesList();
      filterInput.focus();
    });
    $("#species-list").addEventListener("click", e => {
      const pageBtn = e.target.closest("[data-species-page]");
      if (pageBtn) {
        speciesPage += pageBtn.dataset.speciesPage === "next" ? 1 : -1;
        renderSpeciesList();
        requestAnimationFrame(() => $("#species-list")?.scrollIntoView({ block: "start", behavior: "smooth" }));
        return;
      }
      const toggle = e.target.closest("[data-species-toggle]");
      if (toggle) {
        const id = toggle.dataset.speciesToggle;
        state.settings.speciesVisible[id] = state.settings.speciesVisible[id] === false;
        renderSpeciesList();
        syncFishVisibility();
        updateFishReadout();
        saveState({ quiet: true });
        return;
      }
      const card = e.target.closest("[data-species]");
      if (card) focusSpecies(card.dataset.species);
    });
    const jumpToSpeciesPage = input => {
      const page = parseInt(input.value, 10);
      if (!Number.isFinite(page)) {
        renderSpeciesList();
        return;
      }
      speciesPage = Math.min(Math.max(1, page), speciesPageCount);
      renderSpeciesList();
      requestAnimationFrame(() => $("#species-list")?.scrollIntoView({ block: "start", behavior: "smooth" }));
    };
    $("#species-list").addEventListener("change", e => {
      if (e.target.matches("[data-species-page-input]")) jumpToSpeciesPage(e.target);
    });
    $("#species-list").addEventListener("keydown", e => {
      if (e.target.matches("[data-species-page-input]") && e.key === "Enter") {
        e.preventDefault();
        jumpToSpeciesPage(e.target);
      }
    });
    $("#btn-tomc-index")?.addEventListener("click", () => openTomcModal());
    $("#btn-add-species-top").addEventListener("click", () => openSpeciesForm());
    $("#dock-add-species").addEventListener("click", () => openSpeciesForm());
    $("#dock-done").addEventListener("click", () => setEditMode(false));
    $$(".dock-btn[data-add]").forEach(btn => btn.addEventListener("click", () => {
      if (drawing) cancelDrawing();
      setAddType(btn.dataset.add);
    }));
    $$(".dock-btn[data-draw]").forEach(btn => btn.addEventListener("click", () => {
      if (drawing) { finishDrawing(); return; }
      startDrawing();
    }));

    $("#detail-close").addEventListener("click", closeDetail);
    detailScrim.addEventListener("click", closeDetail);
    $("#detail-content").addEventListener("click", e => {
      const el = e.target.closest("[data-action]");
      if (el) { e.preventDefault(); handleDetailAction(el.dataset.action, el); }
    });

    $("#hint-close").addEventListener("click", () => $("#map-hint").classList.add("is-hidden"));
    $("#welcome-close").addEventListener("click", dismissWelcome);
    $("#welcome-dismiss").addEventListener("click", dismissWelcome);
    $("#welcome-focus").addEventListener("click", () => { dismissWelcome(); focusAllFish(); });

    const searchInput = $("#search-input");
    searchInput.addEventListener("input", () => renderSearch(searchInput.value));
    searchInput.addEventListener("focus", () => { if (searchInput.value.trim()) renderSearch(searchInput.value); });
    searchInput.addEventListener("keydown", e => {
      if (e.key === "Escape") { closeSearch(); return; }
      const buttons = $$(".search-result", $("#search-results"));
      if (!buttons.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        searchActiveIndex = e.key === "ArrowDown"
          ? Math.min(buttons.length - 1, searchActiveIndex + 1)
          : Math.max(0, searchActiveIndex - 1);
        buttons.forEach((b, i) => b.classList.toggle("active", i === searchActiveIndex));
        buttons[searchActiveIndex]?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        const target = buttons[searchActiveIndex] || buttons[0];
        if (target) focusSearchItem(target.dataset.type, target.dataset.id);
      }
    });
    $("#search-results").addEventListener("click", e => {
      const btn = e.target.closest(".search-result");
      if (btn) focusSearchItem(btn.dataset.type, btn.dataset.id);
    });
    document.addEventListener("click", e => {
      if (!e.target.closest("#search-wrap")) {
        if (!$("#search-results").hidden) closeSearch();
      }
    });

    fileInput.addEventListener("change", () => handleImportFile(fileInput.files?.[0]));

    document.addEventListener("keydown", e => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable;
      if (e.key === "Escape") {
        if ($("#modal-root").firstElementChild) { closeModal(); return; }
        if (!$("#search-results").hidden) { closeSearch(); return; }
        if (pickMode) {
          const draft = fishPickMode ? pendingFishDraft : null;
          setPickMode(false);
          if (draft) openFishForm({ ...draft, draft });
          return;
        }
        if (drawing) { cancelDrawing(); return; }
        if (detailPanel.classList.contains("open")) { closeDetail(); return; }
        if (editMode) { setEditMode(false); return; }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveNow();
        return;
      }
      if (typing) return;
      if (e.key === "/") { e.preventDefault(); $("#search-input").focus(); }
      else if (e.key.toLowerCase() === "e") { e.preventDefault(); setEditMode(!editMode); }
    });

    window.addEventListener("resize", () => {
      if (!isTablet()) sidebar.classList.remove("open");
      detailScrim.hidden = !(isNarrow() && detailPanel.classList.contains("open"));
      if (map) map.invalidateSize();
    });

    window.addEventListener("online", () => toast("网络已恢复，可重新选择在线底图。", "ok"));
    window.addEventListener("offline", () => toast("网络已断开；已加载的地图仍可查看，编辑数据保存在本机。", "warn"));
    window.addEventListener("beforeunload", () => {
      clearTimeout(saveTimer);
      flushLocalStateSync();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        clearTimeout(saveTimer);
        persistState({ quiet: true });
      }
    });
  }

  function dismissWelcome() {
    $("#welcome-card").hidden = true;
    state.settings.onboarded = true;
    saveState({ quiet: true });
  }

  function maybeWelcome() {
    if (state.settings.onboarded) return;
    $("#welcome-count").textContent = state.occurrences.length;
    setTimeout(() => {
      $("#welcome-card").hidden = false;
      $("#map-hint").classList.add("is-hidden");
    }, 900);
  }

  /* ------------------------------------------------------------------ */
  /* simplified / traditional Chinese                                     */
  /* ------------------------------------------------------------------ */
  function hasChinese(value) { return /[\u3400-\u9fff]/.test(String(value || "")); }
  function convertTextNode(node, updateOriginal = false) {
    if (!node || node.nodeType !== 3 || !localeConverter) return;
    const parent = node.parentElement;
    if (parent && /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(parent.tagName)) return;
    if (!hasChinese(node.nodeValue)) return;
    if (updateOriginal || node.__zhOriginal === undefined) node.__zhOriginal = node.nodeValue;
    const converted = localeConverter(node.__zhOriginal);
    if (converted !== node.nodeValue) {
      const prev = convertingLocale;
      convertingLocale = true;
      node.nodeValue = converted;
      convertingLocale = prev;
    }
  }
  function convertAttrs(el, updateOriginal = false) {
    if (!el || el.nodeType !== 1) return;
    ["placeholder", "title", "aria-label", "alt"].forEach(attr => {
      const value = el.getAttribute(attr);
      if (!hasChinese(value)) return;
      if (!el.__zhAttrs) el.__zhAttrs = {};
      if (updateOriginal || el.__zhAttrs[attr] === undefined) el.__zhAttrs[attr] = value;
      const converted = localeConverter(el.__zhAttrs[attr]);
      if (converted !== value) el.setAttribute(attr, converted);
    });
  }
  function convertDom(root, updateOriginal = false) {
    if (!root || !localeConverter) return;
    if (root.nodeType === 3) { convertTextNode(root, updateOriginal); return; }
    if (root.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(root.tagName)) return;
    convertAttrs(root, updateOriginal);
    for (const child of Array.from(root.childNodes)) convertDom(child, updateOriginal);
  }
  function restoreDom(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.__zhOriginal !== undefined) root.nodeValue = root.__zhOriginal;
      return;
    }
    if (root.nodeType !== 1) return;
    if (root.__zhAttrs) {
      Object.entries(root.__zhAttrs).forEach(([attr, value]) => root.setAttribute(attr, value));
    }
    for (const child of Array.from(root.childNodes)) restoreDom(child);
  }
  function observeLocaleDom() {
    if (!localeObserver) return;
    localeObserver.observe(document.body, {
      subtree: true, childList: true, characterData: true
    });
  }
  function ensureLocaleObserver() {
    if (localeObserver || !localeConverter) return;
    localeObserver = new MutationObserver(mutations => {
      if (currentLocale !== "zh-TW" || convertingLocale) return;
      convertingLocale = true;
      mutations.forEach(m => {
        if (m.type === "characterData") convertTextNode(m.target, true);
        else if (m.type === "childList") m.addedNodes.forEach(node => convertDom(node));
      });
      convertingLocale = false;
    });
    observeLocaleDom();
  }
  function applyLocale(locale, opts = {}) {
    locale = locale === "zh-TW" ? "zh-TW" : "zh-CN";
    if (locale === "zh-TW" && !localeConverter) {
      if (!opts.silent) toast("繁体转换库未载入，暂时保留简体。", "warn");
      locale = "zh-CN";
    }
    currentLocale = locale;
    if (localeObserver) {
      localeObserver.disconnect();
      localeObserver.takeRecords();
    }
    convertingLocale = true;
    if (locale === "zh-TW") convertDom(document.body, true);
    else restoreDom(document.body);
    convertingLocale = false;
    observeLocaleDom();
    document.documentElement.lang = locale === "zh-TW" ? "zh-Hant" : "zh-Hans";
    const brandLogo = $(".brand-mark img");
    if (brandLogo) brandLogo.setAttribute("src", "assets/fish-logo.webp");
    const aboutLogo = $(".about-logo");
    if (aboutLogo) aboutLogo.setAttribute("src", "assets/fish-logo.webp");
    $$("#btn-locale [data-locale]").forEach(el => {
      el.classList.toggle("active", el.dataset.locale === locale);
    });
    state.settings.locale = locale;
    if (!opts.silent) saveState({ quiet: true });
  }
  function initLocale() {
    try {
      if (window.OpenCC?.Converter) {
        localeConverter = window.OpenCC.Converter({ from: "cn", to: "tw" });
        localeSimplifier = window.OpenCC.Converter({ from: "tw", to: "cn" });
      }
    } catch (error) {
      console.warn("OpenCC init failed", error);
    }
    ensureLocaleObserver();
    applyLocale(state.settings.locale === "zh-TW" ? "zh-TW" : "zh-CN", { silent: true });
  }

  /* ------------------------------------------------------------------ */
  /* init                                                                */
  /* ------------------------------------------------------------------ */
  function importTypeLocalitiesIntoAtlas() {
    if (state.settings.typeLocalityImportVersion === TYPE_IMPORT_VERSION) return { matched: 0, created: 0, points: 0 };
    if (!TYPE_LOCALITIES.taxa?.length || !TOMC.taxa?.length) return { matched: 0, created: 0, points: 0 };

    let matched = 0, created = 0, points = 0;
    TYPE_LOCALITIES.taxa.forEach(tl => {
      const taxon = TOMC.taxa.find(t =>
        sameTaxonName(t.name, tl.name) || sameTaxonName(t.scientific, tl.scientific)
      );
      if (!taxon) return;
      matched += 1;
      const countryHit = COUNTRY_WORDS.find(([en]) =>
        `${tl.locality} ${tl.description}`.toLowerCase().includes(en.toLowerCase())
      );
      let sp = state.species.find(s => sameTaxonName(s.scientific, tl.scientific));
      if (!sp) {
        const base = taxonSlug(taxon);
        let id = `tl-sp-${base}`;
        let n = 2;
        while (getSpecies(id)) id = `tl-sp-${base}-${n++}`;
        const color = /^#[0-9a-f]{6}$/i.test(tl.color || "") ? tl.color : PALETTE[state.species.length % PALETTE.length];
        sp = {
          id,
          name: tl.name,
          scientific: tl.scientific,
          genus: taxon.genus || "Apistogramma",
          group: taxonPath(taxon).join(" › "),
          code: taxon.aNumber || "",
          region: countryHit ? countryHit[2] : "",
          color,
          colorSoft: `${color}22`,
          summary: `模式产地：${tl.locality || "未提供描述"}。TomC 记录：${taxon.distribution || "暂无分布说明"}`,
          note: `TomC 分类：${taxonPath(taxon).join(" › ") || "未分组"}；名录状态：${taxonStatus(taxon).label}。模式产地来自 Roland Kipper 公开地图（${TYPE_LOCALITIES.year}），模式产地不等于分布区。`,
          sourceId: TYPE_SOURCE_ID,
          status: "模式产地导入",
          tomcId: taxon.id,
          typeLocalityId: tl.id,
          images: []
        };
        state.species.push(sp);
        created += 1;
      } else {
        if (!sp.tomcId) sp.tomcId = taxon.id;
        if (!sp.typeLocalityId) sp.typeLocalityId = tl.id;
        if (!sp.group) sp.group = taxonPath(taxon).join(" › ");
        if (!sp.region && countryHit) sp.region = countryHit[2];
      }
      state.settings.speciesVisible[sp.id] = true;

      const exists = state.occurrences.find(o =>
        o.typeLocalityId === tl.id ||
        (o.speciesId === sp.id && Math.abs(+o.lat - tl.lat) < 0.0001 && Math.abs(+o.lng - tl.lng) < 0.0001)
      );
      if (!exists) {
        state.occurrences.push({
          id: `tl-occ-${tl.id}`,
          speciesId: sp.id,
          locality: `${tl.name} 模式产地`,
          river: tl.locality || "",
          country: countryHit ? countryHit[2] : "",
          countryIso: countryHit ? countryHit[1] : "",
          lat: tl.lat,
          lng: tl.lng,
          precision: "exact",
          labelSide: state.occurrences.length % 2 ? "left" : "right",
          sourceId: TYPE_SOURCE_ID,
          sourceNote: `Roland Kipper 模式产地：${tl.locality || "未提供描述"}`,
          note: "模式产地（type locality），不是完整分布区；数据来自 2017 年公开地图。",
          typeLocalityId: tl.id,
          addedAt: nowIso(),
          updatedAt: nowIso()
        });
        points += 1;
      }
    });
    state.settings.typeLocalityImportVersion = TYPE_IMPORT_VERSION;
    saveState({ quiet: true });
    console.info(`Type localities matched: ${matched}, new species: ${created}, new points: ${points}`);
    return { matched, created, points };
  }

  function attachTypeLocalityPhotos() {
    if (state.settings.typePhotoVersion === TYPE_PHOTO_VERSION) return 0;
    const photos = TYPE_PHOTOS.photos || {};
    let attached = 0;
    TYPE_LOCALITIES.taxa.forEach(tl => {
      const photo = photos[tl.id];
      if (!photo?.src) return;
      const sp = state.species.find(s => sameTaxonName(s.scientific, tl.scientific));
      if (!sp) return;
      if (!Array.isArray(sp.images)) sp.images = [];
      const imageId = `tl-photo-${tl.id}`;
      if (sp.images.some(img => img.id === imageId || img.src === photo.src)) return;
      if (sp.images.length >= MAX_IMAGES_PER_SPECIES) return;
      sp.images.push({
        id: imageId,
        src: photo.src,
        thumb: photo.thumb || photo.src,
        width: photo.width,
        height: photo.height,
        caption: `模式产地照片 · ${tl.name}`,
        source: "Roland Kipper / Apistogramma.com",
        addedAt: "2017-01-01T00:00:00.000Z"
      });
      attached += 1;
    });
    state.settings.typePhotoVersion = TYPE_PHOTO_VERSION;
    saveState({ quiet: true });
    console.info(`Type locality photos attached: ${attached}`);
    return attached;
  }

  function stateTime(value) {
    return Date.parse(value?.project?.updatedAt || value?.meta?.updatedAt || "") || 0;
  }

  async function bootstrap() {
    let localState = loadState();
    let backup = null;
    try {
      backup = await Promise.race([
        idbGet(),
        new Promise(resolve => setTimeout(() => resolve(null), 1800))
      ]);
    } catch (err) {
      console.warn("IndexedDB 备份读取失败", err);
    }
    const backupState = backup?.state?.schemaVersion === 1 ? normalizeState(backup.state) : null;
    if (backupState && (!localState || stateTime(backupState) > stateTime(localState))) {
      localState = backupState;
      try { state = localState; writeLocalState(); } catch { /* local quota may still fail */ }
    }
    const bundledState = BUILTIN_BACKUP?.schemaVersion === 1 ? normalizeState(BUILTIN_BACKUP) : null;
    const bundleId = BUILTIN_BACKUP?.bundleId || "";
    let appliedBundle = "";
    try { appliedBundle = localStorage.getItem(MOBILE_BUNDLE_KEY) || ""; } catch { /* ignore */ }
    if (document.body.classList.contains("mobile-readonly") && bundledState && bundleId && appliedBundle !== bundleId) {
      localState = bundledState;
      state = localState;
      const localOk = writeLocalState();
      idbPut(localState).catch(() => {});
      if (localOk) {
        try { localStorage.setItem(MOBILE_BUNDLE_KEY, bundleId); } catch { /* ignore */ }
      }
      console.info(`手机版内置数据已更新：${bundleId}`);
    } else if (!localState && bundledState) {
      localState = bundledState;
      try { state = localState; writeLocalState(); } catch { /* local quota may still fail */ }
      console.info("Loaded bundled built-in backup data");
    }
    state = localState || freshState();
    activeBasemap = state.settings.basemap || "esri-street";
    init();
  }

  function init() {
    importTypeLocalitiesIntoAtlas();
    attachTypeLocalityPhotos();
    renderBasemapGrid();
    renderSidebar();
    bindGlobalEvents();
    initMap();
    initBasemap();
    buildSearchIndex();
    updateStatusBar();
    initLocale();
    maybeWelcome();
    setTimeout(() => {
      if (!state.settings.onboarded) return;
      $("#welcome-card").hidden = true;
    }, 100);
  }

  function updateStatusBar() {
    $("#update-stamp").textContent = formatDateTime(state.project.updatedAt);
    $("#fish-readout").textContent = `${state.occurrences.length} 个鱼点`;
    setSaveState("", "已载入本地数据");
  }

  bootstrap().catch(err => {
    console.error("应用初始化失败", err);
    state = freshState();
    activeBasemap = state.settings.basemap || "esri-street";
    init();
  });
})();
