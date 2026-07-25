import React from "react";
import { ConflictLocation } from "../types";
import { Flame, Flower2, MapPin, Sparkles, AlertCircle, X } from "lucide-react";

interface DirectoryPanelProps {
  locations: ConflictLocation[];
  selectedLocationId: string | null;
  onSelect: (location: ConflictLocation) => void;
  onReset: () => void;
  isResetting: boolean;
  onClose?: () => void;
}

export default function DirectoryPanel({
  locations,
  selectedLocationId,
  onSelect,
  onReset,
  isResetting,
  onClose,
}: DirectoryPanelProps) {
  const activeCount = locations.filter((l) => l.status === "active").length;
  const peacefulCount = locations.filter((l) => l.status === "peaceful").length;

  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-800/40 bg-slate-950/65 font-sans shadow-2xl backdrop-blur-xl"
      id="directory-panel-root"
    >
      <div className="border-b border-slate-800/60 bg-slate-950/45 p-5" id="hud-header">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded-md border border-sky-500/20 bg-sky-500/10 px-1.5 py-1 font-mono text-xs text-sky-400">
              HUD STATE
            </span>
            <span className="hidden font-mono text-[11px] text-slate-500 sm:inline">WORLD STATUS</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onReset}
              disabled={isResetting}
              className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-rose-400 transition-colors hover:text-rose-300 disabled:text-slate-600"
              id="reset-simulation-btn"
            >
              <Flame className={`h-3.5 w-3.5 ${isResetting ? "animate-spin" : ""}`} />
              重置沙盘
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="rounded-lg border border-slate-800/70 bg-slate-900/70 p-1.5 text-slate-500 transition-colors hover:border-slate-700 hover:text-slate-200"
                title="退出局势列表"
                id="close-directory-btn"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3" id="hud-metrics">
          <div className="flex flex-col justify-between rounded-xl border border-red-500/10 bg-red-950/20 p-3" id="metric-conflict">
            <span className="flex items-center gap-1 font-mono text-[10px] text-red-400">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
              正在发生冲突
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-bold text-red-500">{activeCount}</span>
              <span className="text-xs text-slate-500">处</span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-emerald-500/10 bg-emerald-950/20 p-3" id="metric-peace">
            <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
              <Flower2 className="h-3 w-3 text-emerald-400" />
              已迎来和平
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-bold text-emerald-400">{peacefulCount}</span>
              <span className="text-xs text-slate-500">处</span>
            </div>
          </div>
        </div>
      </div>

      <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4" id="location-directory-list">
        <h3 className="mb-2 pl-1 font-mono text-xs uppercase tracking-widest text-slate-500">
          全球危机关注列表 ({locations.length})
        </h3>

        {locations.map((loc) => {
          const isSelected = loc.id === selectedLocationId;
          const isActive = loc.status === "active";

          return (
            <button
              key={loc.id}
              onClick={() => onSelect(loc)}
              className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all duration-150 ${
                isSelected
                  ? "border-sky-500/50 bg-slate-900 shadow-md shadow-sky-500/5"
                  : "border-slate-900/80 bg-slate-950/40 hover:border-slate-800 hover:bg-slate-900/30"
              }`}
              id={`loc-item-${loc.id}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <MapPin className={`h-3.5 w-3.5 flex-shrink-0 ${isSelected ? "text-sky-400 animate-bounce" : "text-slate-500"}`} />
                  <h4 className={`truncate font-sans text-[13px] font-semibold ${isSelected ? "text-sky-400" : "text-slate-200"}`}>
                    {loc.name.split(" (")[0]}
                  </h4>
                  {loc.id.startsWith("dyn-") && (
                    <span className="flex items-center gap-0.5 rounded border border-amber-500/20 bg-amber-500/10 px-1 text-[9px] text-amber-400">
                      <Sparkles className="h-2 w-2" />
                      Gemini 解析
                    </span>
                  )}
                </div>
                <p className="mt-1.5 line-clamp-1 font-sans text-xs leading-snug text-slate-400">
                  {loc.description}
                </p>
                <div className="mt-2 flex items-center gap-3" id={`loc-specs-${loc.id}`}>
                  <span className="font-mono text-[10px] text-slate-500">
                    LAT: {loc.lat.toFixed(2)}° | LNG: {loc.lng.toFixed(2)}°
                  </span>
                  {loc.peaceMessageCount > 0 && (
                    <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                      {loc.peaceMessageCount} 条声波
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                {isActive ? (
                  <span className="flex items-center gap-1 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-red-500 animate-pulse">
                    危机中
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                    和平花
                  </span>
                )}
                <span className="font-mono text-[9px] text-slate-500">
                  级：{loc.severity}/10
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-900 bg-slate-950/60 p-4" id="directory-footer">
        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-slate-600" />
        <p className="text-[10px] leading-normal text-slate-500">
          本展示聚焦面向远方同胞的真实声音呼唤，旨在提醒和平、理性与守护家园安全的共同倡议。
        </p>
      </div>
    </div>
  );
}
