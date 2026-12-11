import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  errorText,
  getSetting,
  listCustomers,
  listHistory,
  listZones,
  requestRoute,
  saveSetting,
  updateCustomer,
} from "./api";
import { useLang } from "./i18n";
import {
  assignZone,
  haversineKm,
  isOpen,
  isShown,
  parseTodayZone,
  restoreSavedPosition,
  syncPlanToOpenCustomers,
  todayKey,
  type Coords,
  type Customer,
  type HistoryRow,
  type RouteMode,
  type RoutePlan,
  type TodayZone,
  type Zone,
  applyTimeWindows,
} from "./types";

export type ZoneFilter = "all" | "none" | "custom" | number;

interface Ctx {
  customers: Customer[];
  base: Base | null;
  reloadBase: () => Promise<void>;
  history: HistoryRow[];
  offline: boolean;
  zones: Zone[];
  reloadZones: () => Promise<void>;
  zoneFilter: ZoneFilter;
  setZoneFilter: (z: ZoneFilter) => void;
  zoneFilteredOpen: Customer[];
  customIds: number[];
  setCustomIds: (ids: number[]) => void;
  todayZone: TodayZone | null;
  reclassifyAll: () => Promise<void>;
  loading: boolean;
  position: Coords | null;
  positionLabel: string;
  positionError: string | null;
  locating: boolean;
  plan: RoutePlan | null;
  planning: boolean;
  planError: string | null;
  mode: RouteMode;
  setMode: (m: RouteMode) => void;
  orderedOpen: Customer[];
  nearby: Array<{ customer: Customer; km: number }>;
  refresh: () => Promise<void>;
  locate: () => Promise<void>;
  setManualPosition: (c: Coords, label?: string) => void;
  planRoute: () => Promise<void>;
  endDay: () => Promise<void>;
  reorderManually: (ids: number[]) => Promise<void>;
  hideCustomer: (id: number) => Promise<void>;
  unhideCustomer: (id: number) => Promise<void>;
  hiddenCustomers: Customer[];
}

import { BASE_KEY, parseBase, type Base } from "@/components/collection/BaseDialog";

const CollectionContext = createContext<Ctx | null>(null);

// 位置图钉是设备私有的，存本地；路线计划与今日目标区存服务器，所有同事共享
const POS_KEY = "collection_last_position";
const SHARED_PLAN_KEY = "collection_route_plan";
const SHARED_TZ_KEY = "collection_today_zone";
const CUSTOM_KEY = "collection_custom_list";

export function CollectionProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const ms = lang === "ms";
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [position, setPosition] = useState<Coords | null>(null);
  const [positionLabel, setPositionLabel] = useState(ms ? "Lokasi belum diperoleh" : "尚未获取位置");
  const [positionError, setPositionError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [plan, setPlan] = useState<RoutePlan | null>(null);
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [mode, setMode] = useState<RouteMode>("fastest");
  const [base, setBase] = useState<Base | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>("all");
  const [customIds, setCustomIdsState] = useState<number[]>([]);
  const setCustomIds = useCallback((ids: number[]) => {
    setCustomIdsState(ids);
    void saveSetting(CUSTOM_KEY, JSON.stringify(ids)).catch(() => {});
  }, []);
  useEffect(() => {
    void getSetting(CUSTOM_KEY).then((raw) => {
      try { if (raw) setCustomIdsState(JSON.parse(raw) as number[]); } catch { /* ignore */ }
    }).catch(() => {});
  }, []);
  const [todayZone, setTodayZone] = useState<TodayZone | null>(null);

  const reloadZones = useCallback(async () => {
    try {
      setZones(await listZones());
    } catch {
      setZones([]);
    }
  }, []);

  const reloadBase = useCallback(async () => {
    try {
      setBase(parseBase(await getSetting(BASE_KEY)));
    } catch {
      setBase(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [c, h] = await Promise.all([listCustomers(), listHistory()]);
      try { localStorage.setItem("collection_cache", JSON.stringify({ c, h })); } catch { /* ignore */ }
      setOffline(false);
      setCustomers(c);
      setHistory(h);
    } catch (e) {
      setOffline(true);
      try {
        const raw = localStorage.getItem("collection_cache");
        if (raw) {
          const d = JSON.parse(raw) as { c: Customer[]; h: HistoryRow[] };
          setCustomers((cur) => (cur.length ? cur : d.c));
          setHistory((cur) => (cur.length ? cur : d.h));
        } else toast.error(`${ms ? "Gagal memuatkan data: " : "读取数据失败："}${errorText(e)}`);
      } catch { /* ignore */ }
    } finally {
      setLoading(false);
    }
  }, []);

  // 从服务器读共享的路线计划：同事优化好的路线这里自动拿到
  const loadSharedPlan = useCallback(async () => {
    try {
      const raw = await getSetting(SHARED_PLAN_KEY);
      if (!raw) {
        setPlan((cur) => (cur === null ? cur : null));
        return;
      }
      const p = JSON.parse(raw) as RoutePlan;
      // 只有服务器上的版本比本地新（createdAt 不同）才替换，避免覆盖刚规划的结果
      setPlan((cur) => (cur?.createdAt === p.createdAt ? cur : p));
    } catch {
      /* ignore */
    }
  }, []);

  const loadSharedTodayZone = useCallback(async () => {
    try {
      const raw = await getSetting(SHARED_TZ_KEY);
      const tz = parseTodayZone(raw, todayKey());
      setTodayZone((cur) => {
        if (tz && cur?.date === tz.date && cur?.zoneId === tz.zoneId) return cur;
        if (!tz && cur === null) return cur;
        if (tz) setZoneFilter(tz.zoneId);
        return tz;
      });
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void refresh();
    void reloadBase();
    void reloadZones();
    void loadSharedPlan();
    void loadSharedTodayZone();
    try {
      const savedPos = localStorage.getItem(POS_KEY);
      const restored = restoreSavedPosition(savedPos);
      if (restored) {
        setPosition({ lat: restored.lat, lng: restored.lng });
        setPositionLabel(restored.label);
      } else if (savedPos) {
        // 上次定位已过期（超过 3 小时）：丢弃，不再显示旧图钉
        localStorage.removeItem(POS_KEY);
      }
    } catch {
      /* ignore */
    }
  }, [refresh, reloadBase, reloadZones, loadSharedPlan, loadSharedTodayZone]);

  // 自动同步：每 10 秒拉一次共享数据，切回手机页面时也立即刷，同事的改动几秒内就能看到
  useEffect(() => {
    const sync = () => {
      void refresh();
      void reloadBase();
      void reloadZones();
      void loadSharedPlan();
      void loadSharedTodayZone();
    };
    const timer = setInterval(sync, 10_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refresh, reloadBase, reloadZones, loadSharedPlan, loadSharedTodayZone]);

  // 路线计划存服务器：任何同事优化好路线，其他人几秒内自动同步
  const persistPlan = useCallback((p: RoutePlan | null) => {
    setPlan(p);
    void saveSetting(SHARED_PLAN_KEY, p ? JSON.stringify(p) : "").catch(() => {
      /* 忽略共享保存失败，本地仍可继续用 */
    });
  }, []);

  const persistPosition = useCallback((c: Coords, label: string) => {
    setPosition(c);
    setPositionLabel(label);
    localStorage.setItem(POS_KEY, JSON.stringify({ ...c, label, ts: Date.now() }));
  }, []);

  const clearPosition = useCallback(() => {
    setPosition(null);
    setPositionLabel(ms ? "Lokasi dimatikan" : "定位已关闭");
    localStorage.removeItem(POS_KEY);
  }, []);

  const setManualPosition = useCallback(
    (c: Coords, label?: string) => {
      setPositionError(null);
      persistPosition(c, label ?? `${ms ? "Titik mula manual" : "手动起点"} ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`);
    },
    [persistPosition, ms],
  );

  const locate = useCallback(async () => {
    if (!("geolocation" in navigator)) {
      setPositionError(ms ? "Peranti ini tidak menyokong lokasi, sila masukkan titik mula secara manual." : "此设备不支持定位，请手动输入起点。");
      return;
    }
    setLocating(true);
    setPositionError(null);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }),
      );
      persistPosition(
        { lat: pos.coords.latitude, lng: pos.coords.longitude },
        `GPS ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
      );
      toast.success(ms ? "Lokasi semasa diperoleh" : "已获取当前位置");
    } catch (e) {
      const err = e as GeolocationPositionError;
      if (err?.code === 1) {
        // 权限被拒：立即清除旧图钉，不再显示可能过期的位置
        clearPosition();
        setPositionError(
          ms
            ? "Kebenaran lokasi ditolak, pin lokasi dipadam. Boleh masukkan titik mula secara manual atau guna pangkalan untuk perancangan."
            : "定位权限被拒绝，已清除位置图钉。可手动输入起点或使用大本营规划。",
        );
        toast.error(ms ? "Kebenaran lokasi ditolak, pin lokasi dipadam." : "定位权限被拒绝，已清除位置图钉。");
      } else {
        const msg =
          err?.code === 3
            ? ms
              ? "Lokasi tamat masa, cuba di tempat terbuka atau masukkan titik mula secara manual."
              : "定位超时，请到空旷处重试或手动输入起点。"
            : `${ms ? "GPS gagal: " : "GPS 获取失败："}${err?.message ?? String(e)}`;
        setPositionError(msg);
        toast.error(msg);
      }
    } finally {
      setLocating(false);
    }
  }, [clearPosition, persistPosition, ms]);

  // 待收客户 = 待处理且未被隐藏：隐藏的不进路线/统计/地图
  const openCustomers = useMemo(() => customers.filter(isShown), [customers]);

  // 已隐藏（今天不去）的客户：任务页可查看并一键恢复
  const hiddenCustomers = useMemo(
    () => customers.filter((c) => c.hidden === 1 && isOpen(c)),
    [customers],
  );

  // 按区筛选后的待收账客户：选了区后任务页与路线都只看这个区
  const zoneFilteredOpen = useMemo(
    () =>
      zoneFilter === "all"
        ? openCustomers
        : zoneFilter === "custom"
          ? openCustomers.filter((c) => customIds.includes(c._row_id))
          : openCustomers.filter((c) =>
              zoneFilter === "none" ? c.zone_id == null : c.zone_id === zoneFilter,
            ),
    [openCustomers, zoneFilter, customIds],
  );

  // 一键重新自动分区：先按地址地名对号，再按坐标归入最近的区
  const reclassifyAll = useCallback(async () => {
    if (zones.length === 0) {
      toast.info(ms ? "Tambah zon dahulu (cth. Timur, Selatan), kemudian zon semula automatik." : "请先添加区（如东区、南区），再自动分区。");
      return;
    }
    const targets = customers.filter((c) => c.lat != null && c.lng != null);
    const updates = targets
      .map((c) => ({
        c,
        z: assignZone(zones, c.address, c.lat as number, c.lng as number),
      }))
      .filter(({ c, z }) => (z?._row_id ?? null) !== (c.zone_id ?? null));
    if (updates.length > 0) {
      await Promise.all(
        updates.map(({ c, z }) => updateCustomer(c._row_id, { zone_id: z?._row_id ?? null })),
      );
      await refresh();
      toast.success(ms ? `${updates.length} pelanggan di-zon automatik.` : `已自动分区 ${updates.length} 位客户。`);
    } else {
      toast.info(ms ? "Zon sudah terkini, tiada perubahan diperlukan." : "分区已是最新，无需调整。");
    }
  }, [customers, refresh, zones, ms]);

  // 路线计划自动跟随任务清单：客户完成/删除/收工归档后，
  // 剔除对应路段并重算总量；一个不剩则清空计划（首页预计距离/时间归零）。
  useEffect(() => {
    if (!plan) return;
    const synced = syncPlanToOpenCustomers(plan, openCustomers.map((c) => c._row_id));
    if (synced !== plan) persistPlan(synced);
  }, [openCustomers, plan, persistPlan]);

  const planRoute = useCallback(async () => {
    const start = position ?? base;
    if (!start) {
      setPlanError(ms ? "Dapatkan lokasi semasa, tetapkan pangkalan atau masukkan titik mula dahulu." : "请先获取当前位置、设置大本营或手动输入起点。");
      toast.error(ms ? "Dapatkan lokasi semasa atau tetapkan pangkalan dahulu." : "请先获取当前位置或设置大本营。");
      return;
    }
    const stops = zoneFilteredOpen.filter((c) => c.lat != null && c.lng != null);
    if (stops.length === 0) {
      setPlanError(
        zoneFilter === "all"
          ? ms
            ? "Tiada pelanggan belum selesai yang berlokasi, tidak boleh rancang laluan."
            : "没有已定位的未完成客户，无法规划路线。"
          : ms
            ? "Zon ini tiada pelanggan belum selesai yang berlokasi."
            : "这个区没有已定位的待收账客户。",
      );
      toast.error(
        zoneFilter === "all"
          ? ms
            ? "Tiada pelanggan belum selesai yang berlokasi."
            : "没有已定位的未完成客户。"
          : ms
            ? "Zon ini tiada pelanggan untuk kutipan."
            : "这个区没有待收账客户。",
      );
      return;
    }
    setPlanning(true);
    setPlanError(null);
    try {
      const pinned = stops.find((c) => c.pinned_next === 1);
      const res = await requestRoute({
        start,
        stops: stops.map((c) => ({
          id: c._row_id,
          lat: c.lat as number,
          lng: c.lng as number,
          priority: c.priority,
          amount: c.amount,
        })),
        mode,
        pinnedFirstId: pinned?._row_id,
        returnTo: base ? { lat: base.lat, lng: base.lng } : undefined,
      });
      const ordered = applyTimeWindows(res.legs, stops, new Date().getHours() * 60 + new Date().getMinutes());
      const newPlan: RoutePlan = {
        provider: res.provider,
        mode,
        legs: ordered,
        total_distance_m: res.total_distance_m,
        total_duration_s: res.total_duration_s,
        return_leg: res.return_leg ?? null,
        manual: false,
        createdAt: Date.now(),
      };
      persistPlan(newPlan);
      // 记住今天的收账目标区（存服务器，同事同步）：路线页按区规划后，首页显示「今日目标」
      if (zoneFilter === "all" || zoneFilter === "custom") {
        setTodayZone(null);
        void saveSetting(SHARED_TZ_KEY, "").catch(() => {});
      } else {
        const tz: TodayZone = {
          zoneId: zoneFilter as number | "none",
          name:
            zoneFilter === "none"
              ? ms ? "Tiada zon" : "未分区"
              : zones.find((z) => z._row_id === zoneFilter)?.name ?? (ms ? "Zon pilihan" : "所选区"),
          date: todayKey(),
        };
        setTodayZone(tz);
        void saveSetting(SHARED_TZ_KEY, JSON.stringify(tz)).catch(() => {});
      }
      await Promise.all(
        ordered.map((leg, i) => updateCustomer(leg.id, { route_order: i + 1 })),
      );
      await refresh();
      toast.success(ms ? "Laluan telah dirancang" : "路线已规划");
    } catch (e) {
      const msg = errorText(e);
      setPlanError(msg);
      toast.error(msg);
    } finally {
      setPlanning(false);
    }
  }, [base, mode, zoneFilteredOpen, persistPlan, position, refresh, zoneFilter, zones, ms]);

  const endDay = useCallback(async () => {
    const finished = customers.filter((c) => !isOpen(c));
    if (finished.length === 0) {
      toast.info(ms ? "Belum ada tugasan selesai, tidak perlu tutup hari." : "还没有已完成的任务，无需收工。");
      return;
    }
    try {
      await Promise.all(finished.map((c) => updateCustomer(c._row_id, { archived: 1 })));
      persistPlan(null);
      await refresh();
      toast.success(
        ms
          ? `Hari ditutup: ${finished.length} tugasan selesai diarkib, rekod sejarah dikekalkan.`
          : `已收工：${finished.length} 个已完成任务已归档，历史记录保留。`,
      );
    } catch (e) {
      toast.error(`${ms ? "Tutup hari gagal: " : "收工失败："}${errorText(e)}`);
    }
  }, [customers, persistPlan, refresh, ms]);

  const orderedOpen = useMemo(() => {
    if (!plan) {
      return [...openCustomers].sort(
        (a, b) => (a.route_order ?? 9999) - (b.route_order ?? 9999) || a._row_id - b._row_id,
      );
    }
    const byId = new Map(openCustomers.map((c) => [c._row_id, c]));
    const ordered: Customer[] = [];
    for (const leg of plan.legs) {
      const c = byId.get(leg.id);
      if (c) {
        ordered.push(c);
        byId.delete(leg.id);
      }
    }
    return [...ordered, ...byId.values()];
  }, [openCustomers, plan]);

  const nearby = useMemo(() => {
    if (!position) return [];
    return openCustomers
      .filter((c) => c.lat != null && c.lng != null)
      .map((c) => ({
        customer: c,
        km: haversineKm(position, { lat: c.lat as number, lng: c.lng as number }),
      }))
      .filter((x) => x.km <= 3)
      .sort((a, b) => a.km - b.km)
      .slice(0, 5);
  }, [openCustomers, position]);

  const reorderManually = useCallback(
    async (ids: number[]) => {
      const legMap = new Map((plan?.legs ?? []).map((l) => [l.id, l]));
      const legs = ids.map((id) => legMap.get(id)).filter(Boolean) as RoutePlan["legs"];
      persistPlan({
        provider: plan?.provider ?? "manual",
        mode: plan?.mode ?? mode,
        legs: ids.map((id) => legMap.get(id) ?? { id, distance_m: 0, duration_s: 0 }),
        total_distance_m: legs.reduce((a, l) => a + l.distance_m, 0),
        total_duration_s: legs.reduce((a, l) => a + l.duration_s, 0),
        manual: true,
        createdAt: Date.now(),
      });
      await Promise.all(ids.map((id, i) => updateCustomer(id, { route_order: i + 1 })));
      await refresh();
    },
    [mode, persistPlan, plan, refresh],
  );

  const hideCustomer = useCallback(
    async (id: number) => {
      await updateCustomer(id, { hidden: 1, pinned_next: 0 });
      await refresh();
      toast.success(ms ? "Disembunyikan: hari ini tidak pergi, boleh dipulihkan bila-bila masa di halaman tugasan." : "已隐藏：今天不去这家，任务页可随时恢复。");
    },
    [refresh, ms],
  );

  const unhideCustomer = useCallback(
    async (id: number) => {
      await updateCustomer(id, { hidden: 0 });
      await refresh();
      toast.success(ms ? "Dipulihkan ke tugasan hari ini." : "已恢复到今日任务。");
    },
    [refresh, ms],
  );

  const value: Ctx = {
    customers,
    base,
    reloadBase,
    history,
    offline,
    zones,
    reloadZones,
    zoneFilter,
    setZoneFilter,
    zoneFilteredOpen,
    customIds,
    setCustomIds,
    todayZone,
    reclassifyAll,
    loading,
    position,
    positionLabel,
    positionError,
    locating,
    plan,
    planning,
    planError,
    mode,
    setMode,
    orderedOpen,
    nearby,
    refresh,
    locate,
    setManualPosition,
    planRoute,
    endDay,
    reorderManually,
    hideCustomer,
    unhideCustomer,
    hiddenCustomers,
  };

  return <CollectionContext.Provider value={value}>{children}</CollectionContext.Provider>;
}

export function useCollection() {
  const ctx = useContext(CollectionContext);
  if (!ctx) throw new Error("useCollection must be used inside CollectionProvider");
  return ctx;
}
