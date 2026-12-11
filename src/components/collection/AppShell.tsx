import { Home, Map, ListChecks, History, Languages } from "lucide-react";
import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useCollection } from "@/lib/collection/store";
import { useLang } from "@/lib/collection/i18n";

export function AppShell({ children }: { children: ReactNode }) {
  const { offline } = useCollection();
  const { lang, setLang, t } = useLang();
  const NAV = [
    { to: "/", label: t("home"), icon: Home },
    { to: "/route", label: t("route"), icon: Map },
    { to: "/tasks", label: t("tasks"), icon: ListChecks },
    { to: "/history", label: t("history"), icon: History },
  ];
  return (
    <div className="tech-bg min-h-screen w-full">
      {offline && <div className="bg-amber-500 px-3 py-1.5 text-center text-xs font-semibold text-slate-950">{t("offline")}</div>}
      <div className="mx-auto w-full max-w-md pb-28">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-[1000] border-t border-cyan-400/30 bg-slate-950/90 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-md">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-1 flex-col items-center gap-0.5 pb-2.5 pt-2 text-[11px] transition-colors",
                  isActive ? "font-semibold text-cyan-300" : "font-medium text-slate-500",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                      isActive && "bg-cyan-400/15",
                    )}
                  >
                    <Icon className="h-[22px] w-[22px]" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-md items-center justify-center border-t border-white/10 py-1.5">
          <button
            type="button"
            onClick={() => setLang(lang === "zh" ? "ms" : "zh")}
            className="flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-slate-300"
          >
            <Languages className="h-3.5 w-3.5" />
            {lang === "zh" ? "中文 / Bahasa Melayu" : "Bahasa Melayu / 中文"}
          </button>
        </div>
      </nav>
    </div>
  );
}
