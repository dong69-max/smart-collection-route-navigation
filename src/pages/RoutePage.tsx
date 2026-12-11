import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Brain, Crosshair, Home, PartyPopper, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerCard } from "@/components/collection/CustomerCard";
import { CompleteTaskDialog } from "@/components/collection/CompleteTaskDialog";
import { CustomerFormDialog } from "@/components/collection/CustomerFormDialog";
import { RouteMap } from "@/components/collection/RouteMap";
import { CustomPickDialog } from "@/components/collection/CustomPickDialog";
import { deleteCustomer, errorText } from "@/lib/collection/api";
import { useCollection } from "@/lib/collection/store";
import { km, mins, displaySeq, zonePolygon, type Customer, type RouteMode } from "@/lib/collection/types";
import { useLang } from "@/lib/collection/i18n";
import { zoneDisplayName } from "@/lib/collection/zones";

const MODES: Array<{ id: RouteMode; key: "modeFastest" | "modeShortest" | "modePriority" }> = [
  { id: "fastest", key: "modeFastest" },
  { id: "shortest", key: "modeShortest" },
  { id: "priority", key: "modePriority" },
];

export default function RoutePage() {
  const {
    orderedOpen,
    customers,
    position,
    plan,
    planning,
    planError,
    planRoute,
    mode,
    setMode,
    locate,
    locating,
    reorderManually,
    hideCustomer,
    base,
    refresh,
    endDay,
    zones,
    zoneFilter,
    customIds,
    setCustomIds,
    setZoneFilter,
  } = useCollection();
  const [complete, setComplete] = useState<Customer | null>(null);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [picking, setPicking] = useState(false);
  const { t, lang } = useLang();

  const customCount = orderedOpen.filter((c) => customIds.includes(c._row_id)).length;
  const legById = new Map((plan?.legs ?? []).map((l) => [l.id, l]));

  // 选了区就只看/只规划这个区的客户（保持规划顺序）
  const visible =
    zoneFilter === "all"
      ? orderedOpen
      : zoneFilter === "custom"
      ? orderedOpen.filter((c) => customIds.includes(c._row_id))
      : orderedOpen.filter((c) =>
          zoneFilter === "none" ? c.zone_id == null : c.zone_id === zoneFilter,
        );
  const zoneName =
    zoneFilter === "all" ? null : zoneFilter === "custom" ? t("customRoute") : zoneFilter === "none" ? t("unzoned") : zoneDisplayName(zones.find((z) => z._row_id === zoneFilter)?.name, lang);
  const hasUnzoned = customers.some((c) => c.zone_id == null);
  // 每个区还有多少待收客户（含各区剩余量，隐藏的不算）
  const zoneOpenCount = (zoneId: number | "none") => {
    const inZone =
      zoneId === "none"
        ? customers.filter((c) => c.zone_id == null)
        : customers.filter((c) => c.zone_id === zoneId);
    return inZone.filter((c) => c.hidden !== 1 && ["pending", "in_progress"].includes(c.status)).length;
  };
  // 地图不显示隐藏的客户
  const mapCustomers = zoneFilter === "all" ? customers.filter((c) => c.hidden !== 1) : visible;

  const move = async (index: number, dir: -1 | 1) => {
    const ids = visible.map((c) => c._row_id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await reorderManually(ids);
  };

  const remove = async (c: Customer) => {
    try {
      await deleteCustomer(c._row_id);
      await refresh();
      toast.success(`${t("deleted")} ${c.name}`);
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 px-4 pb-5 pt-9 text-white">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("todayRoute")}</h1>
        <p className="mt-2 text-sm text-slate-300">
          {plan
            ? `${t("totalDistance")} ${km(plan.total_distance_m)} · ${t("estDriving")} ${mins(plan.total_duration_s, lang === "ms")}${zoneName ? ` · ${t("zoneFocus")}：${zoneName}` : ""}${plan.manual ? ` · ${t("routeAdjusted")}` : ""}`
            : zoneName
              ? `${t("zoneFocus")}：${zoneName} · ${t("notPlannedYet")}`
              : t("notPlannedYet")}
        </p>
        <div className="mt-3 flex gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`flex-1 rounded-xl px-2 py-2.5 text-sm font-semibold transition-colors ${
                mode === m.id
                  ? "bg-sky-500 text-white shadow-sm shadow-sky-500/40"
                  : "bg-white/10 text-slate-300 hover:bg-white/15"
              }`}
            >
              {t(m.key)}
            </button>
          ))}
        </div>
        {(
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <button
              onClick={() => setZoneFilter("all")}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                zoneFilter === "all"
                  ? "border-sky-400 bg-sky-500 text-white"
                  : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              {t("allZones")}-{customers.filter((c) => c.hidden !== 1).length}
            </button>
            <button
              onClick={() => { setZoneFilter("custom"); if (customCount === 0) setPicking(true); }}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                zoneFilter === "custom"
                  ? "border-amber-300 bg-amber-500 text-white"
                  : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/15"
              }`}
            >
              {t("customPick")}-{customCount}
            </button>
            {zones.map((z) => (
              <button
                key={z._row_id}
                onClick={() => setZoneFilter(z._row_id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  zoneFilter === z._row_id
                    ? "border-sky-400 bg-sky-500 text-white"
                    : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/15"
                }`}
              >
                {zoneDisplayName(z.name, lang)}-{zoneOpenCount(z._row_id)}
              </button>
            ))}
            {hasUnzoned && (
              <button
                onClick={() => setZoneFilter("none")}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  zoneFilter === "none"
                    ? "border-sky-400 bg-sky-500 text-white"
                    : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/15"
                }`}
              >
                {t("unzoned")}-{zoneOpenCount("none")}
              </button>
            )}
          </div>
        )}
      </header>

      {zoneFilter === "custom" && (
        <div className="px-4 pt-4">
          <Button variant="outline" className="h-12 w-full border-foreground text-base font-semibold text-amber-700 m-1" onClick={() => setPicking(true)}>
            {t("pickCustom")} {customCount}{t("pickCustomEnd")}
          </Button>
        </div>
      )}
      <CustomPickDialog open={picking} onOpenChange={setPicking} candidates={orderedOpen} selected={customIds} onSave={setCustomIds} />
      <div className="px-4 pt-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm">
          <RouteMap
          customers={mapCustomers}
          position={position}
          nextId={visible[0]?._row_id}
          base={base}
          orderedIds={visible.map((c) => c._row_id)}
          zoneOverlays={zones
            .map((z) => ({ name: z.name, poly: zonePolygon(z) }))
            .filter((o) => o.poly.length >= 3)}
          height={280}
          onSelect={() => undefined}
        />
        </div>
      </div>

      <div className="space-y-2 px-4 pt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="outline"
            className="h-12 text-base font-semibold"
            onClick={() => void locate()}
            disabled={locating}
          >
            <Crosshair className="mr-1.5 h-5 w-5" />
            {locating ? t("locating") : t("updateLocation")}
          </Button>
          <Button
            className="h-12 bg-slate-900 text-base font-semibold text-white hover:bg-slate-800"
            onClick={() => void planRoute()}
            disabled={planning}
          >
            <Brain className="mr-1.5 h-5 w-5" />
            {planning ? t("calculating") : t("smartPlan")}
          </Button>
        </div>
        {plan?.manual && (
          <Button variant="ghost" className="h-11 w-full text-slate-600" onClick={() => void planRoute()}>
            <RotateCcw className="mr-1 h-4 w-4" />
            {t("restoreSmart")}
          </Button>
        )}
        {orderedOpen.length === 0 && customers.length > 0 && (
          <Button variant="outline" className="h-12 w-full" onClick={() => void endDay()}>
            <PartyPopper className="mr-1 h-4 w-4" />
            {t("endDay")}
          </Button>
        )}
        {planError && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
            {planError}
          </div>
        )}
      </div>

      <div className="space-y-3 px-4 py-4     ">
        {visible.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">
            {zoneName ? t("noCustomerZone") : t("noCustomer")}
          </p>
        )}
        {visible.map((c, i) => {
          const leg = legById.get(c._row_id);
          return (
            <div key={c._row_id} className="space-y-1">
              <CustomerCard
                customer={c}
                index={displaySeq(c, i + 1) ?? undefined}
                legText={leg ? `${t("nextLeg")} ${km(leg.distance_m)} · ${t("approx")} ${mins(leg.duration_s, lang === "ms")}` : undefined}
                zoneName={c.zone_id != null ? zoneDisplayName(zones.find((z) => z._row_id === c.zone_id)?.name, lang) || null : null}
                onComplete={setComplete}
                onEdit={(x) => setEditCustomer(x)}
                onHide={(x) => void hideCustomer(x._row_id)}
                onDelete={(x) => void remove(x)}
              />
              <div className="flex justify-end gap-1 text-stone-950  text-sm">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs text-slate-500"
                  onClick={() => void move(i, -1)}
                  disabled={i === 0}
                >
                  <ArrowUp className="mr-0.5 h-3.5 w-3.5" />
                  {t("moveUp")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs text-slate-500"
                  onClick={() => void move(i, 1)}
                  disabled={i === visible.length - 1}
                >
                  <ArrowDown className="mr-0.5 h-3.5 w-3.5" />
                  {t("moveDown")}
                </Button>
              </div>
            </div>
          );
        })}
        {base && plan?.return_leg && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm text-white">
                <Home className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-slate-900">{t("returnToCamp")}</h3>
                <p className="mt-0.5 text-sm text-slate-500">{base.address}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {km(plan.return_leg.distance_m)} · {t("approx")} {mins(plan.return_leg.duration_s, lang === "ms")}
                </p>
                <Button
                  variant="outline"
                  className="mt-2.5 h-12 w-full text-base font-semibold"
                  onClick={() =>
                    window.open(
                      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(base.address)}&travelmode=driving`,
                      "_blank",
                    )
                  }
                >
                  {t("navBackCamp")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CompleteTaskDialog
        customer={complete}
        open={complete !== null}
        onOpenChange={(v) => !v && setComplete(null)}
      />
      <CustomerFormDialog
        open={editCustomer !== null}
        onOpenChange={(v) => !v && setEditCustomer(null)}
        editCustomer={editCustomer}
      />
    </div>
  );
}
