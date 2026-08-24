import React, { useEffect, useState, Suspense, lazy } from "react";

const Globe = lazy(() => import("./components/Globe"));
const DirectoryPanel = lazy(() => import("./components/DirectoryPanel"));
const ConsolePanel = lazy(() => import("./components/ConsolePanel"));
const SpeechConsole = lazy(() => import("./components/SpeechConsole"));
import { ConflictLocation } from "./types";
import { Globe2, Heart, RefreshCw, Layers, Radio } from "lucide-react";

export default function App() {
  const [locations, setLocations] = useState<ConflictLocation[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileActiveView, setMobileActiveView] = useState<"globe" | "directory" | "console">("globe");
  const [showDirectory, setShowDirectory] = useState(false);

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/locations");
      if (!res.ok) throw new Error("获取冲突状态局势失败");
      const data = await res.json();
      setLocations(data);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "无法拉取全球和平局势地理数据");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectLocation = (location: ConflictLocation) => {
    setSelectedLocationId(location.id);
    setMobileActiveView("console");
  };

  const handlePostPeaceMessage = async (
    locationId: string,
    author: string,
    text: string,
    audioDataUrl?: string
  ) => {
    try {
      const res = await fetch(`/api/locations/${locationId}/peace-message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, text, audioData: audioDataUrl }),
      });

      if (!res.ok) throw new Error("发送和平声波失败");

      const resData = await res.json();
      if (resData.success) {
        setLocations(prev =>
          prev.map(loc => (loc.id === locationId ? resData.location : loc))
        );
      }
    } catch (err: any) {
      alert(`发送声波发生故障：${err.message}`);
    }
  };

  const closeDirectory = () => {
    setShowDirectory(false);
    setMobileActiveView("globe");
  };

  const handleResetSandbox = async () => {
    if (!window.confirm("确定要重置所有局势点，重新用和平声音与立体鲜花点亮世界吗？")) {
      return;
    }

    try {
      setIsResetting(true);
      const res = await fetch("/api/locations/reset", { method: "POST" });
      if (!res.ok) throw new Error("重置局势失败");
      const resData = await res.json();
      if (resData.success) {
        setLocations(resData.data);
        setSelectedLocationId(null);
        setShowDirectory(false);
        setMobileActiveView("globe");
      }
    } catch (err: any) {
      alert(`重置局势出错：${err.message}`);
    } finally {
      setIsResetting(false);
    }
  };

  const handleSearchResult = (allLocs: ConflictLocation[], matchedId: string) => {
    setLocations(allLocs);
    setSelectedLocationId(matchedId);
    setMobileActiveView("console");
  };

  const selectedLocation = locations.find(l => l.id === selectedLocationId) || null;
  const activeCount = locations.filter(l => l.status === "active").length;
  const bloomCount = locations.reduce((acc, current) => acc + (current.status === "peaceful" ? 18 : 0), 0) + 24;

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100" id="applet-viewport">
      <div className="absolute inset-0 z-0 h-full w-full" id="globe-rendering-background">
        <Suspense fallback={null}>
          <Globe
            locations={locations}
            selectedLocationId={selectedLocationId}
            onSelectLocation={handleSelectLocation}
          />
        </Suspense>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-0 z-10 h-44 w-[70%] -translate-x-1/2 rounded-full bg-sky-500/5 blur-3xl" />

      <div
        className="pointer-events-auto absolute left-6 top-6 z-40 hidden max-w-[290px] select-none flex-col gap-2 md:flex"
        id="app-header-bar"
      >
        <div className="flex flex-col gap-1 rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 shadow-xl backdrop-blur-md transition-all hover:bg-slate-950/90">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/10 text-sky-300">
              <Radio className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 className="whitespace-nowrap font-sans text-[15px] font-black leading-tight tracking-wide text-slate-100 lg:text-base">
                今天我们呼唤和平
              </h1>
              <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-sky-400">
                Voice for Peace
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-0.5 font-sans text-[10px] text-slate-300">
            <span className="font-medium text-emerald-400">
              {bloomCount} 朵生命花正在盛开
            </span>
            {activeCount > 0 ? (
              <span className="flex items-center gap-1 font-mono font-bold text-rose-400 animate-pulse">
                <span className="h-1 w-1 rounded-full bg-rose-500" />
                剩 {activeCount} 处危机
              </span>
            ) : (
              <span className="font-mono font-bold text-emerald-400">
                地球重归花香
              </span>
            )}
          </div>
        </div>

        <div className="flex w-full flex-col gap-1.5">
          <button
            onClick={() => setShowDirectory(!showDirectory)}
            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[10.5px] font-semibold shadow-md backdrop-blur-md transition-all duration-200 ${
              showDirectory
                ? "border-sky-400/40 bg-sky-500/15 text-sky-400"
                : "border-slate-800/80 bg-slate-900/90 text-slate-200 hover:border-slate-700"
            }`}
            id="desktop-toggle-dir-btn"
          >
            <div className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              <span>{showDirectory ? "收起局势" : "局势列表"}</span>
            </div>
            <span className="rounded border border-red-500/25 bg-red-400/15 px-1 font-mono text-[9px] font-bold text-red-400">
              {activeCount}
            </span>
          </button>
          <button
            onClick={handleResetSandbox}
            disabled={isResetting}
            className="flex w-full cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-[10.5px] font-medium text-slate-300 shadow-md backdrop-blur-md transition-all hover:border-slate-700 hover:bg-slate-800 hover:text-rose-300 disabled:opacity-50"
            id="desktop-reset-btn"
          >
            <RefreshCw className={`h-3 w-3 ${isResetting ? "animate-spin" : ""}`} />
            <span>重置和平沙盘</span>
          </button>
        </div>
      </div>

      <div className="pointer-events-auto absolute right-6 top-6 z-40 hidden md:block" id="desktop-floating-speech-console">
        <Suspense fallback={null}>
          <SpeechConsole onSearchResult={handleSearchResult} />
        </Suspense>
      </div>

      {isLoading && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/80 p-6 text-center backdrop-blur-md" id="loading-overlay">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-2 border-sky-500/20 border-t-sky-400" />
          <h3 className="font-sans text-sm font-bold text-slate-200">正在进入 3D 蔚蓝和平沙盘...</h3>
          <p className="mt-2 max-w-[280px] text-xs text-slate-500">
            构建多维地球表面、加载立体战场模型与声波呼唤系统
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="absolute bottom-5 right-5 z-50 max-w-sm rounded-xl border border-red-500/30 bg-red-950/90 p-4 text-xs shadow-lg" id="error-toast">
          <p className="flex items-center gap-1 font-bold text-red-500">
            地图初始化失败
          </p>
          <p className="mt-1 text-slate-300">{errorMessage}</p>
          <button
            onClick={fetchLocations}
            className="mt-2 flex items-center gap-1 font-semibold text-rose-300 underline transition-colors hover:text-rose-200"
          >
            刷新网络重试
          </button>
        </div>
      )}

      <main className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between overflow-hidden p-4 pb-28 md:p-6" id="main-overlay-stage">
        <div className="flex h-full w-full flex-1 flex-col justify-between gap-4 overflow-hidden md:flex-row md:gap-6" id="sidebars-container">
          <div
            className={`w-full flex-shrink-0 flex-col transition-all duration-300 md:static md:w-96 md:max-h-full ${
              mobileActiveView === "directory" ? "pointer-events-auto fixed inset-x-4 bottom-28 top-4 z-40 flex" : "hidden"
            } ${showDirectory ? "md:pointer-events-auto md:flex" : "md:hidden"}`}
            id="directory-wrapper-cell"
          >
            <Suspense fallback={<div className="flex h-full w-full items-center justify-center bg-slate-900/50 rounded-2xl"><div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-500/20 border-t-sky-400" /></div>}>
              <DirectoryPanel
                locations={locations}
                selectedLocationId={selectedLocationId}
                onSelect={handleSelectLocation}
                onReset={handleResetSandbox}
                isResetting={isResetting}
                onClose={closeDirectory}
              />
            </Suspense>
          </div>

          <div className="relative flex flex-1 flex-col items-center justify-center pointer-events-none" id="center-globe-hud-area" />

          {(selectedLocation || mobileActiveView === "console") && (
            <div
              className={`w-full flex-shrink-0 flex-col transition-all duration-300 md:static md:w-96 md:max-h-full ${
                mobileActiveView === "console" ? "pointer-events-auto fixed inset-x-4 bottom-28 top-4 z-40 flex" : "hidden"
              } ${selectedLocation ? "md:pointer-events-auto md:flex" : "md:hidden"}`}
              id="console-wrapper-cell"
            >
              <Suspense fallback={<div className="flex h-full w-full items-center justify-center bg-slate-900/50 rounded-2xl"><div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-500/20 border-t-sky-400" /></div>}>
                <ConsolePanel
                  location={selectedLocation}
                  onPostMessage={handlePostPeaceMessage}
                  onClose={() => {
                    setSelectedLocationId(null);
                    setMobileActiveView("globe");
                  }}
                />
              </Suspense>
            </div>
          )}
        </div>
      </main>

      <div className="pointer-events-auto fixed bottom-5 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-[340px] -translate-x-1/2 md:hidden" id="bottom-bar-wrapper">
        <div className="flex w-full rounded-[1.65rem] border border-slate-700/70 bg-slate-950/90 p-1.5 shadow-2xl backdrop-blur-xl" id="mobile-tabs-deck">
          <button
            onClick={() => setMobileActiveView("directory")}
            className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1.25rem] py-3 text-xs font-bold transition-all ${
              mobileActiveView === "directory" ? "bg-slate-900 text-sky-400 shadow-lg shadow-sky-950/30" : "text-slate-500"
            }`}
            id="mobile-tab-dir"
          >
            <Layers className="h-5 w-5" />
            <span>局势</span>
            {activeCount > 0 && (
              <span className="absolute right-6 top-3 h-2 w-2 rounded-full bg-red-500" />
            )}
          </button>
          <button
            onClick={() => setMobileActiveView("globe")}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1.25rem] py-3 text-xs font-bold transition-all ${
              mobileActiveView === "globe" ? "bg-slate-900 text-sky-400 shadow-lg shadow-sky-950/30" : "text-slate-500"
            }`}
            id="mobile-tab-globe"
          >
            <Globe2 className="h-5 w-5" />
            <span>3D 地球</span>
          </button>
          <button
            onClick={() => setMobileActiveView("console")}
            className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1.25rem] py-3 text-xs font-bold transition-all ${
              mobileActiveView === "console" ? "bg-slate-900 text-sky-400 shadow-lg shadow-sky-950/30" : "text-slate-500"
            }`}
            id="mobile-tab-console"
          >
            <Heart className="h-5 w-5" />
            <span>声波舱</span>
            {selectedLocation && selectedLocation.status === "active" && (
              <span className="absolute right-7 top-3 h-2 w-2 animate-ping rounded-full bg-red-500" />
            )}
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-5 left-1/2 z-30 hidden -translate-x-1/2 font-mono text-[10px] tracking-wider text-slate-500 md:block" id="applet-copyright-banner">
        每一段真实声波都在为远方的人们留下可被感知的呼唤。3D Low-poly 立体花丛程序化增长引擎由 Three.js 支持驱动
      </div>
    </div>
  );
}
