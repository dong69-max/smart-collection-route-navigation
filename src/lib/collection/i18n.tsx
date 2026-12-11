import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Lang = "zh" | "ms";

const STRINGS = {
  // 导航
  home: { zh: "首页", ms: "Utama" },
  route: { zh: "路线", ms: "Laluan" },
  tasks: { zh: "任务", ms: "Tugasan" },
  history: { zh: "历史", ms: "Sejarah" },
  offline: {
    zh: "无网络：显示的是上次保存的名单，恢复网络后自动同步",
    ms: "Tiada rangkaian: senarai terakhir dipaparkan, akan segerak semula selepas rangkaian kembali",
  },
  language: { zh: "语言", ms: "Bahasa" },
  notLocatedYet: { zh: "尚未获取位置", ms: "Lokasi belum didapat" },

  // 任务页
  todayTasks: { zh: "今日任务", ms: "Tugasan Hari Ini" },
  doneProgress: { zh: "完成进度", ms: "Kemajuan" },
  multiSelect: { zh: "多选", ms: "Pilih" },
  exitMulti: { zh: "退出多选", ms: "Keluar pilihan" },
  add: { zh: "添加", ms: "Tambah" },
  addManually: { zh: "手动添加客户", ms: "Tambah pelanggan" },
  importExcel: { zh: "批量导入（Excel）", ms: "Import pukal (Excel)" },
  addPhoto: { zh: "拍照添加（信件）", ms: "Tambah gambar (surat)" },
  searchCustomer: { zh: "搜索姓名 / 编号 / 电话 / 地址", ms: "Cari nama / nombor / telefon / alamat" },
  selectAll: { zh: "全选本页结果", ms: "Pilih semua" },
  unselectAll: { zh: "取消全选", ms: "Batalkan pilihan" },
  selectedCount: { zh: "已选", ms: "Dipilih" },
  allZones: { zh: "全部地区", ms: "Semua kawasan" },
  unzoned: { zh: "未分区", ms: "Tiada zon" },
  noMatch: { zh: "没有匹配的客户。", ms: "Tiada pelanggan sepadan." },
  showMore: { zh: "再显示 30 位（还有", ms: "Papar 30 lagi (tinggal" },
  more: { zh: "位）", ms: "orang)" },
  hidden: { zh: "已隐藏", ms: "Disembunyikan" },
  hiddenToday: { zh: "位客户（今天不去）", ms: "pelanggan (tidak pergi hari ini)" },
  hiddenHint: {
    zh: "点客户名字可查看和修改详情，想去了随时恢复显示。",
    ms: "Klik nama pelanggan untuk lihat & ubah, boleh mula semula bila-bila.",
  },
  restore: { zh: "恢复显示", ms: "Mula semula" },
  cancel: { zh: "取消", ms: "Batal" },
  deleteSelected: { zh: "删除所选", ms: "Padam pilihan" },
  deleteConfirmTitle: { zh: "删除所选的客户？", ms: "Padam pelanggan dipilih?" },
  deleteConfirmDesc: {
    zh: "将永久删除这些客户及其任务信息，删除后无法恢复。",
    ms: "Pelanggan ini dan maklumat tugasan akan dipadam kekal, tidak boleh dipulihkan.",
  },
  confirmDelete: { zh: "确认删除", ms: "Sahkan padam" },
  deleted: { zh: "已删除", ms: "Telah dipadam" },
  deletedCustomers: { zh: "位客户", ms: "pelanggan" },
  deleteFailed: { zh: "删除失败", ms: "Padam gagal" },
  deletedRecords: { zh: "条记录", ms: "rekod" },
  filterAll: { zh: "全部", ms: "Semua" },
  filterPending: { zh: "待处理", ms: "Belum selesai" },
  filterInProgress: { zh: "进行中", ms: "Sedang proses" },
  filterDone: { zh: "已完成", ms: "Selesai" },
  filterUnpaid: { zh: "未收款", ms: "Belum bayar" },
  filterPartial: { zh: "部分收款", ms: "Bayar sebahagian" },
  filterNotFound: { zh: "找不到人", ms: "Tiada di rumah" },

  // 状态
  statusDone: { zh: "已完成", ms: "Selesai" },
  statusPending: { zh: "待处理", ms: "Belum selesai" },
  statusInProgress: { zh: "进行中", ms: "Sedang proses" },
  statusUnpaid: { zh: "未收款", ms: "Belum bayar" },
  statusPartial: { zh: "部分收款", ms: "Bayar sebahagian" },
  statusNotFound: { zh: "找不到人", ms: "Tiada di rumah" },
  nextStop: { zh: "下一站", ms: "Seterusnya" },
  coords: { zh: "坐标", ms: "Koordinat" },
  notLocated: { zh: "未定位", ms: "Tiada lokasi" },
  timeWindow: { zh: "方便时段", ms: "Masa sesuai" },
  visits: { zh: "已上门", ms: "Lawatan" },
  times: { zh: "次", ms: "kali" },
  totalCollectedShort: { zh: "累计收", ms: "Jumlah kutip" },
  lastVisit: { zh: "上次", ms: "Kali terakhir" },
  collectedShort: { zh: "收", ms: "Kutip" },
  notes: { zh: "备注", ms: "Nota" },
  addresses: { zh: "共", ms: "Jumlah" },
  addressUnit: { zh: "个地址", ms: "alamat" },
  current: { zh: "当前", ms: "Sekarang" },
  startNav: { zh: "开始导航", ms: "Mula navigasi" },
  completeTask: { zh: "完成任务", ms: "Selesai tugasan" },
  callPhone: { zh: "拨打电话", ms: "Telefon" },
  call: { zh: "打电话", ms: "Telefon" },
  editFix: { zh: "编辑 / 修正位置", ms: "Ubah / betulkan lokasi" },
  hideCustomer: { zh: "隐藏此客户", ms: "Sembunyi pelanggan" },
  deleteCustomer: { zh: "删除客户", ms: "Padam pelanggan" },
  deleteCustomerTitle: { zh: "删除这位客户？", ms: "Padam pelanggan ini?" },
  deleteCustomerDesc: {
    zh: "将永久删除该客户及其任务信息，无法恢复。",
    ms: "Pelanggan ini dan maklumat tugasan akan dipadam kekal, tidak boleh dipulihkan.",
  },
  delete: { zh: "删除", ms: "Padam" },
  select: { zh: "选择", ms: "Pilih" },
  navByAddress: {
    zh: "按地址导航（与你自己往 Google Maps 输入地址一致，最准）。",
    ms: "Navigasi ikut alamat (sama seperti anda taip alamat di Google Maps, paling tepat).",
  },
  navByCoords: { zh: "地址找不到？改用图钉坐标导航", ms: "Alamat tidak jumpa? Guna koordinat pin" },
  camp: { zh: "大本营", ms: "Pusat" },

  // 首页
  appName: { zh: "智能收账路线导航", ms: "Navigasi Laluan Kutipan" },
  navToCamp: { zh: "导航到大本营", ms: "Navigasi ke pusat" },
  todayTarget: { zh: "今日目标", ms: "Sasaran hari ini" },
  remaining: { zh: "剩余", ms: "Tinggal" },
  unitHouseholds: { zh: "家", ms: "orang" },
  todayTaskZone: { zh: "今日任务", ms: "Tugasan hari ini" },
  doneLabel: { zh: "已完成", ms: "Selesai" },
  remainLabel: { zh: "剩余", ms: "Tinggal" },
  estDistance: { zh: "预计驾驶距离", ms: "Jarak memandu" },
  estTime: { zh: "预计驾驶时间", ms: "Masa memandu" },
  locating: { zh: "定位中…", ms: "Sedang GPS…" },
  getLocation: { zh: "获取当前位置", ms: "Dapatkan lokasi semasa" },
  calculating: { zh: "计算真实道路路线中…", ms: "Mengira laluan jalan sebenar…" },
  planRoute: { zh: "智能规划路线", ms: "Rancang laluan pintar" },
  manualStart: { zh: "手动起点：纬度,经度", ms: "Titik mula manual: latitud,longitud" },
  use: { zh: "使用", ms: "Guna" },
  ungeocoded: {
    zh: "位客户地址未能定位，路线不会包含他们。请到「任务」页检查地址。",
    ms: "alamat pelanggan tidak dapat dikesan, laluan tidak termasuk mereka. Semak alamat di halaman Tugasan.",
  },
  photoAdd: { zh: "拍照添加", ms: "Tambah gambar" },
  addCustomer: { zh: "添加客户", ms: "Tambah pelanggan" },
  bulkImport: { zh: "批量导入", ms: "Import pukal" },
  setCamp: { zh: "设置大本营", ms: "Tetapkan pusat" },
  zoneManage: { zh: "分区管理", ms: "Urus zon" },
  zoneOverviewTitle: {
    zh: "📊 分区总览（还剩多少家 / 欠款合计）",
    ms: "📊 Ringkasan zon (tinggal / jumlah hutang)",
  },
  pendingFix: { zh: "📍 待校正", ms: "📍 Perlu pembetulan" },
  pendingFixDesc: { zh: "位置不准或手动定位的客户", ms: "Pelanggan lokasi tidak tepat atau manual" },
  manualGeo: { zh: "手动", ms: "Manual" },
  approxGeo: { zh: "大概", ms: "Anggaran" },
  fix: { zh: "校正", ms: "Betulkan" },
  nearbyTasks: { zh: "附近还有", ms: "Tugasan berdekatan" },
  replan: { zh: "重新规划路线", ms: "Rancang semula" },
  viewFullRoute: { zh: "查看完整路线", ms: "Lihat laluan penuh" },
  emptyToday: {
    zh: "今天还没有待处理客户，先添加或导入客户吧。",
    ms: "Tiada pelanggan hari ini. Tambah atau import pelanggan dahulu.",
  },
  collectedToday: { zh: "今日已收", ms: "Kutipan hari ini" },
  outstandingDebt: { zh: "剩余欠款", ms: "Hutang berbaki" },
  endDay: { zh: "今日收工，重置任务", ms: "Tamat hari, set semula tugasan" },
  endDayTitle: { zh: "今日收工，重置任务？", ms: "Tamat hari, set semula tugasan?" },
  endDayDesc: {
    zh: "将把已完成的任务从今日列表归档，进度重新归零，方便明天开始新任务。收账历史记录会完整保留。",
    ms: "Tugasan selesai akan diarkibkan, kemajuan bermula sifar untuk esok. Sejarah kutipan kekal sepenuhnya.",
  },
  shareReport: { zh: "📤 分享今日日报", ms: "📤 Kongsi laporan hari ini" },
  confirmEndDay: { zh: "确认收工", ms: "Sahkan tamat" },
  reportCopied: { zh: "日报已复制，可粘贴发送", ms: "Laporan disalin, boleh tampal & hantar" },
  reportTitle: { zh: "收工日报", ms: "Laporan harian" },
  doneCount: { zh: "已完成", ms: "Selesai" },
  collectedTotal: { zh: "收款总额", ms: "Jumlah kutipan" },
  uncollected: { zh: "未收", ms: "Belum kutip" },
  debt: { zh: "欠款", ms: "hutang" },
  estRoute: { zh: "预计路程", ms: "Jangkaan laluan" },
  returnToCamp: { zh: "返回大本营", ms: "Balik ke pusat" },
  returnToCampShort: { zh: "返回大本营", ms: "Balik ke pusat" },
  navBackCamp: { zh: "导航回大本营", ms: "Navigasi balik pusat" },
  approx: { zh: "约", ms: "~" },

  // 路线页
  todayRoute: { zh: "今日路线", ms: "Laluan Hari Ini" },
  totalDistance: { zh: "总距离", ms: "Jumlah jarak" },
  estDriving: { zh: "预计驾驶", ms: "Jangkaan memandu" },
  zoneFocus: { zh: "今日专收", ms: "Fokus zon hari ini" },
  routeAdjusted: { zh: "路线已手动调整", ms: "Laluan telah diubah manual" },
  notPlannedYet: { zh: "尚未规划路线", ms: "Belum rancang laluan" },
  notPlannedZone: { zh: "尚未规划路线", ms: "Belum rancang laluan" },
  modeFastest: { zh: "⚡ 最快", ms: "⚡ Terpantas" },
  modeShortest: { zh: "🛣️ 最短距离", ms: "🛣️ Paling dekat" },
  modePriority: { zh: "⭐ 自定义优先", ms: "⭐ Susunan sendiri" },
  customRoute: { zh: "自定义路线", ms: "Laluan sendiri" },
  customPick: { zh: "✋ 自定义", ms: "✋ Sendiri" },
  pickCustom: { zh: "✋ 选择客户放进自定义路线（已选", ms: "✋ Pilih pelanggan untuk laluan sendiri (dipilih" },
  pickCustomEnd: { zh: "）", ms: ")" },
  updateLocation: { zh: "更新位置", ms: "Kemaskini lokasi" },
  smartPlan: { zh: "智能规划", ms: "Rancang pintar" },
  restoreSmart: { zh: "恢复智能路线", ms: "Pulihkan laluan pintar" },
  noCustomerZone: { zh: "这个区没有待处理客户。", ms: "Zon ini tiada pelanggan belum selesai." },
  noCustomer: { zh: "没有待处理客户。", ms: "Tiada pelanggan belum selesai." },
  nextLeg: { zh: "下一程", ms: "Seterusnya" },
  moveUp: { zh: "上移", ms: "Naik" },
  moveDown: { zh: "下移", ms: "Turun" },

  // 历史页
  historyTitle: { zh: "收账历史", ms: "Sejarah Kutipan" },
  recordsTotal: { zh: "笔记录", ms: "rekod" },
  totalCollectedLabel: { zh: "累计收款", ms: "Jumlah kutipan" },
  searchHistory: { zh: "搜索客户 / 结果 / 备注", ms: "Cari pelanggan / hasil / nota" },
  selectedUnits: { zh: "条", ms: "" },
  noRecords: { zh: "还没有记录。", ms: "Belum ada rekod." },
  recordDeleted: { zh: "记录已删除", ms: "Rekod dipadam" },
  deleteRecordTitle: { zh: "删除这条记录？", ms: "Padam rekod ini?" },
  deleteRecordDesc: {
    zh: "将删除该客户的这条收账记录，删除后无法恢复。",
    ms: "Rekod kutipan pelanggan ini akan dipadam, tidak boleh dipulihkan.",
  },
  deleteRecordsTitle: { zh: "删除所选的记录？", ms: "Padam rekod dipilih?" },
  deleteRecordsDesc: {
    zh: "将永久删除这些收账记录，删除后无法恢复，累计收款金额也会相应减少。",
    ms: "Rekod ini akan dipadam kekal, tidak boleh dipulihkan, jumlah kutipan turut berkurang.",
  },
  recordOf: { zh: "在", ms: "pada" },
  photo: { zh: "照片", ms: "Gambar" },
} as const;

export type StringKey = keyof typeof STRINGS;

export function t(lang: Lang, key: StringKey): string {
  const entry = STRINGS[key];
  return entry ? entry[lang] : String(key);
}

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey) => string;
}

const Ctx = createContext<LangCtx>({
  lang: "zh",
  setLang: () => {},
  t: (k: StringKey) => {
    const entry = STRINGS[k];
    return entry ? entry.zh : String(k);
  },
});

const STORAGE_KEY = "app-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "ms" ? "ms" : "zh";
    } catch {
      return "zh";
    }
  });
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* 私密模式下存不了就算了 */
    }
  };
  useEffect(() => {
    document.documentElement.lang = lang === "ms" ? "ms" : "zh-CN";
  }, [lang]);
  const value = {
    lang,
    setLang,
    t: (k: StringKey) => {
      const entry = STRINGS[k];
      return entry ? entry[lang] : String(k);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
