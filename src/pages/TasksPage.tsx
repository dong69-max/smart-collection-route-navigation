import { useMemo, useState } from "react";
import { Camera, Check, ChevronDown, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CustomerCard } from "@/components/collection/CustomerCard";
import { CompleteTaskDialog } from "@/components/collection/CompleteTaskDialog";
import { CustomerFormDialog } from "@/components/collection/CustomerFormDialog";
import { ImportDialog } from "@/components/collection/ImportDialog";
import { LetterScanDialog } from "@/components/collection/LetterScanDialog";
import { useCollection } from "@/lib/collection/store";
import { deleteCustomer, errorText } from "@/lib/collection/api";
import { isOpen, money, type Customer, type TaskStatus } from "@/lib/collection/types";
import { useLang } from "@/lib/collection/i18n";
import { zoneDisplayName } from "@/lib/collection/zones";
import type { StringKey } from "@/lib/collection/i18n";

const FILTERS: Array<{ id: string; label: StringKey }> = [
  { id: "all", label: "filterAll" },
  { id: "pending", label: "filterPending" },
  { id: "in_progress", label: "filterInProgress" },
  { id: "done", label: "filterDone" },
  { id: "unpaid", label: "filterUnpaid" },
  { id: "partial", label: "filterPartial" },
  { id: "not_found", label: "filterNotFound" },
];

export default function TasksPage() {
  const { customers, refresh, hideCustomer, unhideCustomer, hiddenCustomers, zones, zoneFilter, setZoneFilter } = useCollection();
  const { t, lang } = useLang();
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [complete, setComplete] = useState<Customer | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [shown, setShown] = useState(30);
  const [importOpen, setImportOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  // 多选批量删除
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [batchConfirm, setBatchConfirm] = useState(false);

  // 隐藏的客户不算在今天的任务里（进度、清单都不含）
  const active = useMemo(() => customers.filter((c) => c.hidden !== 1), [customers]);
  const done = active.filter((c) => !isOpen(c)).length;
  const hasUnzoned = customers.some((c) => c.zone_id == null);
  // 每个区有多少客户：只数今天在任务里的（不含隐藏）
  const zoneCount = (zoneId: number | "none") =>
    zoneId === "none"
      ? active.filter((c) => c.zone_id == null).length
      : active.filter((c) => c.zone_id === zoneId).length;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return active.filter((c) => {
      const zn = (zones.find((z) => z._row_id === c.zone_id)?.name ?? "").toLowerCase();
      const zt = term.replace(/区$/, "");
      const zoneHit = !!zt && !!zn && (zn === zt || zn === term || zn.replace(/区$/, "") === zt);
      const looksZone = zones.some((z) => {
        const n = z.name.toLowerCase();
        return !!zt && (n === term || n.replace(/区$/, "") === zt);
      });
      if (looksZone) return zoneHit && (filter === "all" ? true : filter === "done" ? c.status === "done" : c.status === (filter as TaskStatus)) && (zoneFilter === "all" || zoneFilter === "custom" || (zoneFilter === "none" ? c.zone_id == null : c.zone_id === zoneFilter));
      const matchQ =
        !term ||
        c.name.toLowerCase().includes(term) ||
        (c.code ?? "").toLowerCase().includes(term) ||
        (c.phone ?? "").toLowerCase().includes(term) ||
        c.address.toLowerCase().includes(term);
      if (!matchQ) return false;
      const inZone =
        zoneFilter === "all" || zoneFilter === "custom"
          ? true
          : zoneFilter === "none"
            ? c.zone_id == null
            : c.zone_id === zoneFilter;
      if (!inZone) return false;
      if (filter === "all") return true;
      if (filter === "done") return c.status === "done";
      return c.status === (filter as TaskStatus);
    });
  }, [active, filter, q, zoneFilter, zones]);

  const remove = async (id: number) => {
    try {
      await deleteCustomer(id);
      await refresh();
      toast.success(t("deleted"));
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  const listIds = list.map((c) => c._row_id);
  const allSelected = listIds.length > 0 && listIds.every((id) => selected.has(id));

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) listIds.forEach((id) => next.delete(id));
      else listIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected(new Set());
  };

  const removeBatch = async () => {
    if (selected.size === 0) return;
    try {
      await Promise.all([...selected].map((id) => deleteCustomer(id)));
      await refresh();
      toast.success(`${t("deleted")} ${selected.size} ${t("deletedCustomers")}`);
      exitSelectMode();
    } catch (e) {
      toast.error(`${t("deleteFailed")}：${errorText(e)}`);
    } finally {
      setBatchConfirm(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 px-4 pb-5 pt-9 text-white">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("todayTasks")}</h1>
          <div className="flex gap-2">
            {active.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-9 border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
              >
                {selectMode ? t("exitMulti") : t("multiSelect")}
              </Button>
            )}
            {!selectMode && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    className="h-9 bg-white px-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    {t("add")}
                    <ChevronDown className="ml-0.5 h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => setAddOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("addManually")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setImportOpen(true)}>
                    <Upload className="mr-2 h-4 w-4" />
                    {t("importExcel")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setScanOpen(true)}>
                    <Camera className="mr-2 h-4 w-4" />
                    {t("addPhoto")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        <p className="mt-1 text-sm text-slate-300">
          {t("doneProgress")} {done} / {active.length}
        </p>
        <Progress
          value={active.length ? (done / active.length) * 100 : 0}
          className="mt-2 h-1.5 bg-white/20"
        />
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchCustomer")}
            className="h-12 border-0 bg-white/10 pl-9 text-white placeholder:text-slate-400"
          />
        </div>
        {selectMode && (
          <div className="mt-3 flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 border-white/30 bg-white/10 text-white hover:bg-white/20"
              onClick={toggleAll}
            >
              {allSelected ? t("unselectAll") : t("selectAll")}
            </Button>
            <span className="text-xs text-slate-300">{t("selectedCount")} {selected.size} </span>
          </div>
        )}
      </header>

      <div className="border-b border-slate-200/70 bg-white">
        <div className="flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                filter === f.id
                  ? "bg-sky-600 text-white shadow-sm shadow-sky-600/30"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t(f.label)}
            </button>
          ))}
        </div>
        {zones.length > 0 && (
          <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 pb-3 pt-2.5 [scrollbar-width:none]">
            <button
              onClick={() => setZoneFilter("all")}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                zoneFilter === "all"
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
              }`}
            >
              {t("allZones")}-{active.length}
            </button>
            {zones.map((z) => (
              <button
                key={z._row_id}
                onClick={() => setZoneFilter(z._row_id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  zoneFilter === z._row_id
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                }`}
              >
                {zoneDisplayName(z.name, lang)}-{zoneCount(z._row_id)}
              </button>
            ))}
            {hasUnzoned && (
              <button
                onClick={() => setZoneFilter("none")}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  zoneFilter === "none"
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                }`}
              >
                {t("unzoned")}-{zoneCount("none")}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3 px-4 pb-8 pt-4">
        {!selectMode && list.length === 0 && (
          <p className="rounded-2xl border border-slate-200/70 bg-white p-6 text-center text-sm text-slate-500">{t("noMatch")}</p>
        )}
        {list.slice(0, selectMode ? list.length : shown).map((c) =>
          selectMode ? (
            <div
              key={c._row_id}
              onClick={() => toggle(c._row_id)}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 transition-colors ${
                selected.has(c._row_id) ? "border-rose-400 bg-rose-50" : "border-slate-200"
              }`}
            >
              <button
                type="button"
                aria-label={`选择 ${c.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(c._row_id);
                }}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected.has(c._row_id)
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-slate-300 bg-white"
                }`}
              >
                {selected.has(c._row_id) && <Check className="h-4 w-4" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-slate-900">{c.name}</p>
                <p className="truncate text-sm text-slate-500">{c.address}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold text-rose-600">{money(c.amount)}</span>
            </div>
          ) : (
            <CustomerCard
              key={c._row_id}
              customer={c}
              zoneName={c.zone_id != null ? zoneDisplayName(zones.find((z) => z._row_id === c.zone_id)?.name, lang) || null : null}
              onComplete={setComplete}
              onEdit={(x) => setEditCustomer(x)}
              onHide={(x) => void hideCustomer(x._row_id)}
              onDelete={(x) => void remove(x._row_id)}
            />
          ),
        )}

        {!selectMode && list.length > shown && (
          <Button variant="outline" className="h-12 w-full" onClick={() => setShown((n) => n + 30)}>
            {t("showMore")} {list.length - shown} {t("more")}
          </Button>
        )}

        {hiddenCustomers.length > 0 && (
          <section className="rounded-2xl border border-slate-400 bg-slate-50 p-4">
            <h2 className="text-sm font-bold text-slate-700">
              🙈 {t("hidden")} {hiddenCustomers.length} {t("hiddenToday")}
            </h2>
            <p className="mt-0.5 text-xs text-stone-950">{t("hiddenHint")}</p>
            <ul className="mt-3 space-y-2">
              {hiddenCustomers.map((c) => (
                <li key={c._row_id} className="flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    aria-label={`查看 ${c.name} 详情`}
                    onClick={() => setEditCustomer(c)}
                    className="min-w-0 flex-1 truncate rounded text-left font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 active:text-sky-700"
                  >
                    {c.code ? `#${c.code} ` : ""}
                    {c.name} · {money(c.amount)}
                  </button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 shrink-0"
                    onClick={() => void unhideCustomer(c._row_id)}
                  >
                    {t("restore")}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {selectMode && (
        <div className="fixed bottom-20 left-4 right-4 z-[900] flex gap-2">
          <Button
            variant="outline"
            className="h-13 flex-1 bg-white py-3.5 text-base"
            onClick={exitSelectMode}
          >
            <X className="mr-1 h-4 w-4" />
            {t("cancel")}
          </Button>
          <Button
            className="flex-[2] bg-rose-600 py-3.5 text-base hover:bg-rose-700"
            disabled={selected.size === 0}
            onClick={() => setBatchConfirm(true)}
          >
            <Trash2 className="mr-1 h-4 w-4" />
            {t("deleteSelected")}（{selected.size}）
          </Button>
        </div>
      )}

      <AlertDialog open={batchConfirm} onOpenChange={setBatchConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{lang === "ms" ? `Padam ${selected.size} pelanggan dipilih?` : t("deleteConfirmTitle").replace("？", `（${selected.size}）？`)}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700"
              onClick={() => void removeBatch()}
            >
              {t("confirmDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CustomerFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <CustomerFormDialog
        open={editCustomer !== null}
        onOpenChange={(v) => !v && setEditCustomer(null)}
        editCustomer={editCustomer}
      />
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <LetterScanDialog open={scanOpen} onOpenChange={setScanOpen} />
      <CompleteTaskDialog
        customer={complete}
        open={complete !== null}
        onOpenChange={(v) => !v && setComplete(null)}
      />
    </div>
  );
}
