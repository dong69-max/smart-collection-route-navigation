import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, Camera, Crosshair, MapPin, PartyPopper, Plus, Star, Upload, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CustomerFormDialog } from "@/components/collection/CustomerFormDialog";
import { ImportDialog } from "@/components/collection/ImportDialog";
import { CompleteTaskDialog } from "@/components/collection/CompleteTaskDialog";
import { NavigationChooserDialog } from "@/components/collection/navigation";
import { BaseDialog } from "@/components/collection/BaseDialog";
import { ZoneDialog } from "@/components/collection/ZoneDialog";
import { LetterScanDialog } from "@/components/collection/LetterScanDialog";
import { zoneDisplayName } from "@/lib/collection/zones";
import { useLang } from "@/lib/collection/i18n";
import { useCollection } from "@/lib/collection/store";
import { toast } from "sonner";
import { isOpen, km, mins, money, zoneOverview, type Customer } from "@/lib/collection/types";

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3">
      <p className="text-xs text-sky-100">{label}</p>
      <p className={`mt-1 text-xl font-bold ${tone ?? "text-white"}`}>{value}</p>
    </div>
  );
}

export default function Index() {
  const {
    customers,
    positionLabel,
    positionError,
    locating,
    locate,
    setManualPosition,
    plan,
    planning,
    planError,
    planRoute,
    nearby,
    todayZone,
    zones,
    setZoneFilter,
    orderedOpen,
    base,
    reloadBase,
    endDay,
  } = useCollection();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const [addOpen, setAddOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [complete, setComplete] = useState<Customer | null>(null);
  const [navCustomer, setNavCustomer] = useState<Customer | null>(null);
  const [baseOpen, setBaseOpen] = useState(false);
  const [navBaseOpen, setNavBaseOpen] = useState(false);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [endDayOpen, setEndDayOpen] = useState(false);
  const [fixCustomer, setFixCustomer] = useState<Customer | null>(null);
  const [fixOpen, setFixOpen] = useState(false);
  const [manual, setManual] = useState("");

  // 隐藏的客户不进首页统计；定了今日目标区后只看这个区
  const active = customers.filter((c) => c.hidden !== 1);
  const scoped = todayZone
    ? active.filter((c) =>
        todayZone.zoneId === "none" ? c.zone_id == null : c.zone_id === todayZone.zoneId,
      )
    : active;
  const total = scoped.length;
  const openCount = scoped.filter(isOpen).length;
  const doneCount = total - openCount;
  const collected = scoped.reduce((a, c) => a + (c.collected_amount ?? 0), 0);
  const outstanding = scoped.filter(isOpen).reduce((a, c) => a + c.amount, 0);
  const progress = total === 0 ? 0 : Math.round((doneCount / total) * 100);
  const returnText = base && plan?.return_leg
    ? `${t("returnToCamp")}：${km(plan.return_leg.distance_m)} · ${t("approx")} ${mins(plan.return_leg.duration_s, lang === "ms")}`
    : null;
  const buildReport = () => {
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return [
      `📋 ${t("reportTitle")} ${date}${todayZone ? `（${todayZone.name}）` : ""}`,
      `✅ ${t("doneCount")}：${doneCount} / ${total} ${t("unitHouseholds")}`,
      `💰 ${t("collectedTotal")}：${money(collected)}`,
      `⏳ ${t("uncollected")}：${openCount} ${t("unitHouseholds")}，${t("debt")} ${money(outstanding)}`,
      plan ? `🚗 ${t("estRoute")}：${km(plan.total_distance_m)} · ${mins(plan.total_duration_s, lang === "ms")}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };
  const ungeocoded = useMemo(
    () => active.filter((c) => isOpen(c) && c.lat == null).length,
    [active],
  );

  return (
    <div className="min-h-screen">
      <header className="rounded-b-3xl bg-gradient-to-br from-sky-700 via-sky-600 to-cyan-500 px-4 pb-6 pt-8 text-white shadow-lg">
        <p className="text-xs uppercase tracking-widest text-sky-100">{t("appName")}</p>
        <p className="mt-2 flex items-center gap-2 text-sm">
          <MapPin className="h-4 w-4" />
          <span className="truncate">{positionLabel === "尚未获取位置" || positionLabel === "Lokasi belum diperoleh" ? t("notLocatedYet") : positionLabel}</span>
        </p>
        {base && (
          <button
            onClick={() => setNavBaseOpen(true)}
            className="mt-1 flex items-center gap-1 text-left text-xs font-semibold text-sky-50 underline underline-offset-2"
          >
            🏠 {t("navToCamp")}：{base.address}
          </button>
        )}
        {todayZone && (
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/15 px-3 py-2">
            <p className="text-sm font-bold">🎯 {t("todayTarget")}：{zoneDisplayName(todayZone.name, lang)}</p>
            <p className="text-xs text-sky-100">{t("remaining")} {openCount} {t("unitHouseholds")}</p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat label={todayZone ? `${t("todayTaskZone")}·${zoneDisplayName(todayZone.name, lang)}` : t("todayTaskZone")} value={`${total}`} />
          <Stat label={t("doneLabel")} value={`${doneCount}`} tone="text-emerald-200" />
          <Stat label={t("remainLabel")} value={`${openCount}`} tone="text-amber-200" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label={t("estDistance")} value={plan ? km(plan.total_distance_m) : "—"} />
          <Stat label={t("estTime")} value={plan ? mins(plan.total_duration_s, lang === "ms") : "—"} />
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-sky-100">
            <span>{t("doneProgress")}</span>
            <span>
              {doneCount} / {total}
            </span>
          </div>
          <Progress value={progress} className="mt-1 h-2 bg-white/20" />
        </div>
        {returnText && <p className="mt-2 text-xs text-sky-100">{returnText}</p>}
      </header>

      <main className="space-y-4 px-4 pt-5">
        <div className="grid gap-2">
          <Button className="h-14 text-lg" onClick={() => void locate()} disabled={locating}>
            <Crosshair className="mr-2 h-5 w-5" />
            {locating ? t("locating") : t("getLocation")}
          </Button>
          <Button
            className="h-14 bg-slate-900 text-lg text-white hover:bg-slate-800"
            onClick={() => void planRoute()}
            disabled={planning}
          >
            <Brain className="mr-2 h-5 w-5" />
            {planning ? t("calculating") : t("planRoute")}
          </Button>
        </div>

        {positionError && (
          <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {positionError}
            </p>
            <div className="flex gap-2">
              <Input
                placeholder={t("manualStart")}
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                className="h-11"
              />
              <Button
                className="h-11"
                onClick={() => {
                  const [a, b] = manual.split(",").map((s) => Number(s.trim()));
                  if (Number.isNaN(a) || Number.isNaN(b)) return;
                  setManualPosition({ lat: a, lng: b });
                  setManual("");
                }}
              >
                {t("use")}
              </Button>
            </div>
          </div>
        )}

        {planError && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
            {planError}
          </div>
        )}

        {ungeocoded > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            {ungeocoded} {t("ungeocoded")}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <Button
            variant="outline"
            className="h-16 flex-col gap-1 rounded-2xl px-1 text-xs font-semibold leading-tight"
            onClick={() => setScanOpen(true)}
          >
            <Camera className="h-6 w-6 text-sky-600" />
            {t("photoAdd")}
          </Button>
          <Button
            variant="outline"
            className="h-16 flex-col gap-1 rounded-2xl px-1 text-xs font-semibold leading-tight"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-6 w-6 text-sky-600" />
            {t("addCustomer")}
          </Button>
          <Button
            variant="outline"
            className="h-16 flex-col gap-1 rounded-2xl px-1 text-xs font-semibold leading-tight"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-6 w-6 text-sky-600" />
            {t("bulkImport")}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" className="h-12 text-base font-semibold" onClick={() => setBaseOpen(true)}>
            🏠 {t("setCamp")}
          </Button>
          <Button
            variant="outline"
            className="h-12 text-base font-semibold text-indigo-700 hover:text-indigo-700"
            onClick={() => setZoneOpen(true)}
          >
            🗺️ {t("zoneManage")}
          </Button>
        </div>

        <section className="rounded-2xl border border-slate-300 bg-white p-4">
          <p className="text-sm font-bold text-slate-800">{t("zoneOverviewTitle")}</p>
          <ul className="mt-2 divide-y divide-slate-100">
            {zoneOverview(customers, zones).map((s) => (
              <li key={String(s.zoneId)}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between py-2.5 text-left"
                  onClick={() => { setZoneFilter(s.zoneId); navigate("/tasks"); }}
                >
                  <span className="font-semibold text-slate-900">{zoneDisplayName(s.name, lang)}</span>
                  <span className="text-sm text-slate-600">{s.remaining} {t("unitHouseholds")} · <b className="text-rose-600">{money(s.owed)}</b></span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {(() => {
          const fix = customers.filter((c) => c.hidden !== 1 && c.archived !== 1 && (c.geo_status === "manual" || c.geo_status === "approximate" || c.lat == null));
          if (fix.length === 0) return null;
          return (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-900">{t("pendingFix")}（{fix.length}）：{t("pendingFixDesc")}</p>
              <ul className="mt-2 space-y-1">
                {fix.map((c) => (
                  <li key={c._row_id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">{c.name} <span className="text-xs text-amber-700">{c.lat == null ? t("notLocated") : c.geo_status === "manual" ? t("manualGeo") : t("approxGeo")}</span></span>
                    <Button size="sm" variant="outline" className="h-8 shrink-0" onClick={() => { setFixCustomer(c); setFixOpen(true); }}>{t("fix")}</Button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })()}

        {nearby.length > 0 && (
          <section className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-sm font-semibold text-sky-900">{t("nearbyTasks")} {nearby.length} </p>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {nearby.map(({ customer, km: d }) => (
                <li key={customer._row_id} className="flex justify-between">
                  <span className="truncate">{customer.name}</span>
                  <span className="text-slate-500">{d.toFixed(1)} km</span>
                </li>
              ))}
            </ul>
            <Button variant="outline" className="mt-3 h-12 w-full" onClick={() => void planRoute()}>
              {t("replan")}
            </Button>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-bold text-cyan-200">{t("nextStop")}</h2>
            <Button variant="ghost" size="sm" className="text-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-200" onClick={() => navigate("/route")}>
              {t("viewFullRoute")}
            </Button>
          </div>
          {orderedOpen.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">
              {t("emptyToday")}
            </p>
          ) : (
            <div className="rounded-2xl border border-slate-400 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-start gap-2">
                {orderedOpen[0].code && (
                  <span className="mt-0.5 shrink-0 rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[13px] font-bold tracking-wide text-white">
                    #{orderedOpen[0].code}
                  </span>
                )}
                <p className="line-clamp-2 break-words text-lg font-extrabold leading-snug tracking-tight text-slate-900">
                  {orderedOpen[0].name}
                </p>
                {orderedOpen[0].priority === 1 && (
                  <Star className="mt-1 h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                )}
              </div>
              <p className="mt-1.5 flex items-start gap-1.5 text-[15px] font-medium leading-snug text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span className="line-clamp-2">{orderedOpen[0].address}</span>
              </p>
              <p className="mt-2 text-base font-extrabold tabular-nums text-rose-600">
                {money(orderedOpen[0].amount)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Button className="h-12 text-base font-semibold" onClick={() => setNavCustomer(orderedOpen[0])}>
                  {t("startNav")}
                </Button>
                <Button
                  variant="outline"
                  className="h-12 text-base font-semibold"
                  onClick={() => setComplete(orderedOpen[0])}
                >
                  {t("completeTask")}
                </Button>
              </div>
            </div>
          )}
        </section>

        <div className="rounded-2xl bg-white p-4 text-sm text-slate-600">
          <div className="flex justify-between">
            <span>{t("collectedToday")}</span>
            <span className="font-semibold text-emerald-600">{money(collected)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>{t("outstandingDebt")}</span>
            <span className="font-semibold text-rose-600">{money(outstanding)}</span>
          </div>
          {doneCount > 0 && (
            <Button
              variant="outline"
              className="mt-3 h-12 w-full text-indigo-700"
              onClick={() => setEndDayOpen(true)}
            >
              <PartyPopper className="mr-1 h-4 w-4" />
              {t("endDay")}
            </Button>
          )}
        </div>
      </main>

      <CustomerFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <LetterScanDialog open={scanOpen} onOpenChange={setScanOpen} />
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <NavigationChooserDialog
        customer={navCustomer}
        open={navCustomer !== null}
        onOpenChange={(v) => !v && setNavCustomer(null)}
      />
      <BaseDialog open={baseOpen} onOpenChange={setBaseOpen} onSaved={() => void reloadBase()} />
      <NavigationChooserDialog
        customer={base ? { name: t("camp"), address: base.address, lat: base.lat, lng: base.lng } : null}
        open={navBaseOpen}
        onOpenChange={setNavBaseOpen}
      />
      <ZoneDialog open={zoneOpen} onOpenChange={setZoneOpen} />
      <CustomerFormDialog open={fixOpen} onOpenChange={setFixOpen} editCustomer={fixCustomer} />
      <AlertDialog open={endDayOpen} onOpenChange={setEndDayOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("endDayTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("endDayDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={async () => {
                const text = buildReport();
                try {
                  if (navigator.share) await navigator.share({ text });
                  else {
                    await navigator.clipboard.writeText(text);
                    toast.success(t("reportCopied"));
                  }
                } catch {
                  /* 取消分享 */
                }
              }}
            >
              📤 {t("shareReport")}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(buildReport())}`, "_blank")}
            >
              💬 WhatsApp
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setEndDayOpen(false);
                void endDay();
              }}
            >
              {t("confirmEndDay")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <CompleteTaskDialog
        customer={complete}
        open={complete !== null}
        onOpenChange={(v) => !v && setComplete(null)}
      />
    </div>
  );
}
