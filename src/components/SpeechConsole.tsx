import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Search, Sparkles, X, Volume2, Globe2, Loader2, AlertCircle } from "lucide-react";
import { ConflictLocation, GeolocationCorrectionResponse } from "../types";

interface SpeechConsoleProps {
  onSearchResult: (allLocs: ConflictLocation[], matchedId: string) => void;
}

export default function SpeechConsole({ onSearchResult }: SpeechConsoleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [sysLog, setSysLog] = useState<string | null>(null);
  const [correctionNote, setCorrectionNote] = useState<{ original: string; corrected: string; lat: number; lng: number } | null>(null);

  const recognitionRef = useRef<any>(null);
  const listenTimeoutRef = useRef<number | null>(null);
  const ignoreNextAbortErrorRef = useRef(false);
  const isManuallyStoppingRef = useRef(false);

  const clearListenTimeout = () => {
    if (listenTimeoutRef.current !== null) {
      window.clearTimeout(listenTimeoutRef.current);
      listenTimeoutRef.current = null;
    }
  };

  // Create a fresh HTML5 speech recognition instance for each listening session.
  const createSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser environment.");
      return null;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.lang = "zh-CN"; // set language to Chinese Standard
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        if (recognitionRef.current !== rec) return;
        setIsListening(true);
        setTranscript("正在努力倾听您的呼唤...");
        clearListenTimeout();
        listenTimeoutRef.current = window.setTimeout(() => {
          ignoreNextAbortErrorRef.current = true;
          try {
            rec.abort();
          } catch (e) {}
          setIsListening(false);
          setTranscript("这次没有听到有效语音。可以再点一次麦克风，或直接输入拼音/地名搜索。");
        }, 10000);
      };

      rec.onresult = (e: any) => {
        if (recognitionRef.current !== rec) return;
        clearListenTimeout();
        const textSum = e.results[0][0].transcript;
        setTranscript(textSum);
        setIsListening(false);
        // Automatically upload result to backend solver
        triggerGeotagCorrection(textSum);
      };

      rec.onerror = (e: any) => {
        const isCurrentRecognition = recognitionRef.current === rec;
        if (!isCurrentRecognition && e.error !== "aborted") return;
        clearListenTimeout();
        console.error("Speech Recognition error:", e);
        if (e.error === "aborted") {
          if (ignoreNextAbortErrorRef.current) {
            ignoreNextAbortErrorRef.current = false;
            if (isCurrentRecognition || isManuallyStoppingRef.current) {
              setIsListening(false);
            }
            if (isCurrentRecognition) {
              recognitionRef.current = null;
            }
            if (isManuallyStoppingRef.current) {
              isManuallyStoppingRef.current = false;
              setTranscript("已停止收音。可以再点一次麦克风，或直接输入拼音/地名搜索。");
            }
            return;
          }
          setIsListening(false);
          recognitionRef.current = null;
          setTranscript("已停止收音。可以再点一次麦克风，或直接输入拼音/地名搜索。");
          return;
        }
        if (e.error === "not-allowed") {
          setTranscript("麦克风权限被拒绝，请使用下方的【智慧文本解算】体验智能纠错功能。");
        } else {
          setTranscript(`未侦听到声音 (错误码: ${e.error})。您可在下方输入框内手动输入同音错字测试纠错！`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        if (recognitionRef.current !== rec && !isManuallyStoppingRef.current) return;
        clearListenTimeout();
        ignoreNextAbortErrorRef.current = false;
        isManuallyStoppingRef.current = false;
        setIsListening(false);
        recognitionRef.current = null;
      };

      return rec;
    } catch (e) {
      console.error("Failed to construct SpeechRecognition:", e);
      return null;
    }
  };

  useEffect(() => {
    return () => {
      clearListenTimeout();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, []);

  const handleMicClick = () => {
    setIsOpen(true);
    setCorrectionNote(null);
    setTranscript("");
    setManualInput("");
    setSysLog(null);

    // Warm-up and physically launch voice recognition if available
    if (recognitionRef.current) {
      ignoreNextAbortErrorRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }

    const nextRecognition = createSpeechRecognition();
    recognitionRef.current = nextRecognition;

    if (nextRecognition) {
      try {
        nextRecognition.start();
      } catch (err) {
        console.error("Failed to start SpeechRecognition:", err);
        recognitionRef.current = null;
        setIsListening(false);
        setTranscript("语音识别启动失败。可以再点一次麦克风，或直接输入拼音/地名搜索。");
      }
    } else {
      setTranscript("宿主环境未检测到原生的麦克风识别支持（或您处于加密沙箱中）。没关系！请在下方输入【袈裟】、【jiasha】或【wu ke lan】，立即体验本地拼音匹配定位！");
    }
  };

  const stopListening = () => {
    clearListenTimeout();
    if (recognitionRef.current) {
      isManuallyStoppingRef.current = true;
      ignoreNextAbortErrorRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setTranscript("已停止收音。可以再点一次麦克风，或直接输入拼音/地名搜索。");
  };

  // POST result to express backend solver
  const triggerGeotagCorrection = async (textToSolve: string) => {
    if (!textToSolve.trim()) return;
    
    setIsProcessing(true);
    setSysLog("正在启动本地拼音地名匹配...");
    setCorrectionNote(null);

    try {
      setSysLog("正在对语音内容进行中文、英文及拼音别名匹配...");
      const res = await fetch("/api/locations/voice-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSolve }),
      });

      if (!res.ok) {
        throw new Error("后端定位处理器返回错误代号。");
      }

      const data = await res.json();
      if (data.success && data.result) {
        const result: GeolocationCorrectionResponse = data.result;

        setSysLog(`成功解算坐标！`);
        setCorrectionNote({
          original: textToSolve,
          corrected: result.correctedName,
          lat: result.lat,
          lng: result.lng
        });

        // Trigger parent state mapping and zoom animation
        if (result.matchedPredefinedId) {
          setTimeout(() => {
            onSearchResult(data.allLocations, result.matchedPredefinedId!);
            setIsOpen(false); // auto Close modal on success!
            setCorrectionNote(null);
          }, 1800);
        }
      } else {
        setSysLog("对不起，未能充分解读该地名纠错。请务必核对输入的完整地标名称！");
      }
    } catch (err: any) {
      console.error(err);
      setSysLog(`本地匹配故障: ${err.message || "未知响应错误"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      triggerGeotagCorrection(manualInput);
    }
  };

  return (
    <div className="relative font-sans" id="speech-console-root">
      
      {/* Primary Floating Action button */}
      <button
        onClick={handleMicClick}
        className="px-3.5 py-2.5 bg-sky-500/10 hover:bg-sky-500/25 text-sky-400 hover:text-sky-300 border border-sky-400/25 hover:border-sky-400/50 rounded-xl flex items-center gap-1.5 shadow-lg hover:shadow-sky-500/10 active:scale-95 transition-all outline-none cursor-pointer backdrop-blur-md font-sans font-bold text-[11px]"
        id="floating-speech-search-activation-btn"
      >
        <div className="relative flex items-center justify-center">
          <Mic className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="absolute -inset-1 border border-sky-400 rounded-full animate-ping opacity-30 pointer-events-none" />
        </div>
        <span>语音纠错呼唤</span>
      </button>

      {/* Screen Covering Modal overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div 
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative flex flex-col gap-5 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            id="speech-modal-card"
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3" id="speech-modal-header">
              <div className="flex items-center gap-2">
                <span className="p-1 px-1.5 bg-sky-500/10 border border-sky-500/20 rounded text-[10px] font-mono text-sky-400">
                  LOCAL PINYIN
                </span>
                <h3 className="font-sans font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  本地拼音语音定位
                </h3>
              </div>
              <button
                onClick={() => { stopListening(); setIsOpen(false); }}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg hover:bg-slate-800"
                id="close-speech-modal-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Micro listening indicator with ripples */}
            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center relative min-h-[140px]" id="modal-mic-zone">
              
              {isListening ? (
                <div className="relative w-16 h-16 flex items-center justify-center mb-4">
                  <div className="absolute inset-0 bg-sky-500/10 border border-sky-400/30 rounded-full animate-ping pointer-events-none" />
                  <div className="absolute -inset-3 border border-sky-500/15 rounded-full animate-pulse pointer-events-none" />
                  <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center shadow-lg shadow-sky-500/30">
                    <Mic className="w-5 h-5 text-slate-950 animate-bounce" />
                  </div>
                </div>
              ) : (
                <div className="w-12 h-12 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center mb-4">
                  <MicOff className="w-5 h-5 text-slate-500" />
                </div>
              )}

              {/* Transcript Display */}
              <p className="text-xs text-center text-slate-200 px-4 leading-relaxed font-sans min-h-[40px]">
                {transcript || "点击麦克风说出想定位的地区名字，如“加沙地带”、“也门”、“乌克兰”..."}
              </p>

              {isListening && (
                <button
                  onClick={stopListening}
                  className="mt-3 text-[10px] uppercase font-mono text-cyan-400 border border-cyan-400/20 px-2.5 py-1 bg-cyan-500/5 hover:bg-cyan-500/10 rounded-full"
                  id="stop-stt-active-btn"
                >
                  停止收音
                </button>
              )}
            </div>

            {/* STT fallback / Manual typo search */}
            <form onSubmit={handleManualSearch} className="space-y-2.5" id="speech-modal-form">
              <div className="flex items-center gap-1.5 pl-0.5">
                <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
                <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                  麦克风无声？输入中文、英文或拼音测试匹配
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="试试手输：袈裟、jiasha、wu ke lan、xuliya、mianbei..."
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-sky-500/40 text-slate-200 placeholder-slate-650 rounded-xl px-3.5 py-2.5 text-xs outline-none outline-0"
                  id="manual-STT-typo-input"
                  disabled={isProcessing}
                />
                <button
                  type="submit"
                  disabled={isProcessing || !manualInput.trim()}
                  className="px-4 bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 text-xs font-bold rounded-xl transition-all flex items-center gap-1 border border-sky-400/10 cursor-pointer"
                  id="manual-STT-typo-submit"
                >
                  {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  解算
                </button>
              </div>
            </form>

            {/* Systelog status tracking log */}
            {sysLog && (
              <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 flex items-center gap-2.5 text-xs text-sky-400 font-mono animate-pulse" id="syslog-feedback">
                <Loader2 className="w-4 h-4 animate-spin text-sky-400 flex-shrink-0" />
                <span>{sysLog}</span>
              </div>
            )}

            {/* Local correction display layout */}
            {correctionNote && (
              <div className="bg-emerald-950/30 border border-emerald-500/20 p-4.5 rounded-2xl animate-in slide-in-from-bottom-3 duration-150 space-y-2.5" id="gemini-correction-billbox">
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                  <Sparkles className="w-4 h-4 font-bold animate-bounce" />
                  <h4>本地拼音匹配及地理映射成功</h4>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs" id="billbox-meta">
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
                    <p className="text-[10px] text-slate-500 font-mono">输入的音/词</p>
                    <p className="text-slate-300 font-sans mt-0.5 line-through decoration-red-500/70">{correctionNote.original}</p>
                  </div>
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-emerald-900/40">
                    <p className="text-[10px] text-emerald-500 font-mono">纠正后的地标</p>
                    <p className="text-emerald-400 font-bold font-sans mt-0.5">✦ {correctionNote.corrected}</p>
                  </div>
                </div>
                <p className="text-[10px] font-mono text-slate-500 text-center pt-1.5" id="coordinate-lock-tag">
                  正驾驶 3D 摄像机飞往经纬点：({correctionNote.lat.toFixed(4)}°N, {correctionNote.lng.toFixed(4)}°E) ...
                </p>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
