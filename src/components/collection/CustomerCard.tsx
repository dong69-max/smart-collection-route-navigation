import { CheckCircle2, EyeOff, MapPin, Navigation, Pencil, Phone, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { NavigationChooserDialog } from "./navigation";
import { money, summarizeVisits, timeWindowLabel, type Customer, type TaskStatus } from "@/lib/collection/types";
import { useCollection } from "@/lib/collection/store";
import { useLang, type StringKey } from "@/lib/collection/i18n";

const STATUS_KEY: Record<TaskStatus, StringKey> = {
  pending: "statusPending",
  in_progress: "statusInProgress",
  done: "statusDone",
  partial: "statusPartial",
  unpaid: "statusUnpaid",
  not_found: "statusNotFound",
  bad_address: "statusPending",
  refused: "statusPending",
  other: "statusPending",
};

export function CustomerCard({
  customer,
  index,
  legText,
  zoneName,
  onComplete,
  onHide,
  onDelete,
  onEdit,
}: {
  customer: Customer;
  index?: number;
  legText?: string;
  zoneName?: string | null;
  onComplete?: (c: Customer) => void;
  onHide?: (c: Customer) => void;
  onDelete?: (c: Customer) => void;
  onEdit?: (c: Customer) => void;
}) {
  const { customers: allCustomers, history } = useCollection();
  const { t } = useLang();
  const visits = summarizeVisits(history, customer._row_id);
  const [visitOpen, setVisitOpen] = useState(false);
  const tw = timeWindowLabel(customer);
  const addrCount = allCustomers.filter((x) => x.name.trim().toLowerCase() === customer.name.trim().toLowerCase()).length;
  const [navOpen, setNavOpen] = useState(false);
  const [addrOpen, setAddrOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const open = ["pending", "in_progress"].includes(customer.status);
  return (
    <div className="rounded-2xl border border-slate-400 bg-white p-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ">
      <div className="flex items-start gap-3">
        {index != null && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-sm font-extrabold text-white shadow-sm shadow-sky-600/30">
            {String(index).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0 flex-1   ">
          {/* 编号 + 名字：最醒目的一行 */}
          <div className="flex items-start gap-2">
            {customer.code && (
              <span className="mt-0.5 shrink-0 rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[13px] font-bold tracking-wide text-white">
                #{customer.code}
              </span>
            )}
            <h3 className="line-clamp-2 break-words text-lg font-extrabold leading-snug tracking-tight text-slate-900">
              {customer.name}
            </h3>
            {customer.priority === 1 && <Star className="mt-1 h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />}
          </div>
          <p className="mt-1.5 flex items-start gap-1.5 text-[15px] font-medium leading-snug text-slate-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span className="line-clamp-2">{customer.address}</span>
          </p>

          {/* 金额等次要信息收进分隔线下方，不抢视线 */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-slate-100 pt-2.5">
            <span className="text-base font-extrabold tabular-nums text-rose-600">{money(customer.amount)}</span>
            {addrCount > 1 && (
              <button type="button" onClick={() => setAddrOpen((v) => !v)}>
                <Badge className="cursor-pointer bg-violet-100 text-violet-700">{t("addresses")} {addrCount} {t("addressUnit")} {addrOpen ? "▲" : "▼"}</Badge>
              </button>
            )}
            {customer.pinned_next === 1 && <Badge className="bg-sky-100 text-sky-700">{t("nextStop")}</Badge>}
            {zoneName && <Badge variant="outline" className="border-slate-200 text-slate-50 bg-primary">{zoneName}</Badge>}
            {customer.geo_status === "approximate" && (
              <Badge
                variant="outline"
                className="border-amber-200 bg-amber-50 text-amber-700"
                title={t("coords")}
              >
                {t("coords")}
              </Badge>
            )}
            {legText && <span className="text-[13px] text-slate-400">{legText}</span>}
            {!open && <Badge variant="secondary">{t(STATUS_KEY[customer.status])}</Badge>}
            {customer.lat == null && <Badge variant="destructive">{t("notLocated")}</Badge>}
          </div>
          {addrOpen && (
            <ol className="mt-2 space-y-1 rounded-lg bg-violet-50 p-2 text-sm text-slate-700">
              {allCustomers
                .filter((x) => x.name.trim().toLowerCase() === customer.name.trim().toLowerCase())
                .map((x, i) => (
                  <li key={x._row_id} className={x._row_id === customer._row_id ? "font-bold" : ""}>
                    {i + 1}. {x.address}
                    {x._row_id === customer._row_id ? `（${t("current")}）` : ""}
                  </li>
                ))}
            </ol>
          )}
          {tw && <p className="mt-2 text-sm font-semibold text-sky-700">🕒 {t("timeWindow")}：{tw}</p>}
          {visits.count > 0 && (
            <div className="mt-2">
              <button type="button" className="text-sm font-semibold text-indigo-700" onClick={() => setVisitOpen((v) => !v)}>
                {t("visits")} {visits.count} {t("times")} · {t("totalCollectedShort")} {money(visits.totalCollected)} {visitOpen ? "▲" : "▼"}
              </button>
              {!visitOpen && visits.last && <span className="ml-2 text-xs text-slate-500">{t("lastVisit")}：{visits.last.result}</span>}
              {visitOpen && (
                <ul className="mt-1 space-y-1 rounded-lg bg-indigo-50 p-2 text-sm text-slate-700">
                  {visits.rows.map((h) => (
                    <li key={h._row_id}>
                      {h.recorded_at ? new Date(h.recorded_at * 1000).toLocaleDateString() : ""} · {h.result}
                      {Number(h.collected_amount ?? 0) > 0 ? ` · ${t("collectedShort")} ${money(h.collected_amount)}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {customer.notes && <p className="mt-2 line-clamp-2 text-base text-amber-500">{t("notes")}：{customer.notes}</p>}
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <Button className="h-12 text-base font-semibold" onClick={() => setNavOpen(true)}>
          <Navigation className="mr-1.5 h-5 w-5" />
          {t("startNav")}
        </Button>
        {open && onComplete ? (
          <Button
            className="h-12 bg-emerald-600 text-base font-semibold text-white shadow-sm shadow-emerald-600/30 hover:bg-emerald-700"
            onClick={() => onComplete(customer)}
          >
            <CheckCircle2 className="mr-1.5 h-5 w-5" />
            {t("completeTask")}
          </Button>
        ) : (
          <Button
            variant="outline"
            className="h-12 text-base font-semibold"
            disabled={!customer.phone}
            onClick={() => customer.phone && window.open(`tel:${customer.phone}`)}
          >
            <Phone className="mr-1.5 h-5 w-5" />
            {t("callPhone")}
          </Button>
        )}
      </div>
      {/* 低频操作收成一行小字 */}
      <div className="mt-1.5 flex flex-wrap gap-1">
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 min-w-0 flex-1 whitespace-nowrap px-1 text-xs text-slate-500"
            onClick={() => onEdit(customer)}
          >
            <Pencil className="mr-1 h-3.5 w-3.5" />
            {t("editFix")}
          </Button>
        )}
        {open && onHide && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 min-w-0 flex-1 whitespace-nowrap px-1 text-xs text-slate-500"
            onClick={() => onHide(customer)}
          >
            <EyeOff className="mr-1 h-3.5 w-3.5" />
            {t("hideCustomer")}
          </Button>
        )}
        {customer.phone && open && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 min-w-0 flex-1 whitespace-nowrap px-1 text-xs text-slate-500"
            onClick={() => window.open(`tel:${customer.phone}`)}
          >
            {t("call")}
          </Button>
        )}
        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 min-w-0 flex-1 whitespace-nowrap px-1 text-xs text-rose-400 hover:text-rose-600"
            onClick={() => setDelOpen(true)}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" />
            {t("deleteCustomer")}
          </Button>
        )}
      </div>
      <NavigationChooserDialog customer={customer} open={navOpen} onOpenChange={setNavOpen} />
      <AlertDialog open={delOpen} onOpenChange={setDelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteCustomerTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              「{customer.name}」— {t("deleteCustomerDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700"
              onClick={() => {
                setDelOpen(false);
                onDelete?.(customer);
              }}
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
