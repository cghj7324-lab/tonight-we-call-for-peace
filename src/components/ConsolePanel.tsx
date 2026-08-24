import React, { useState, useRef, useEffect } from "react";
import { ConflictLocation, PeaceMessage } from "../types";
import { 
  Heart, Mic, MicOff, Send, Volume2, VolumeX, Archive, Sparkles, 
  HelpCircle, CheckCircle2, ChevronRight, X, Play, Square, RefreshCcw 
} from "lucide-react";

interface ConsolePanelProps {
  location: ConflictLocation | null;
  onPostMessage: (locationId: string, author: string, text: string, audioDataUrl?: string) => Promise<void>;
  onClose: () => void;
}

const VOICE_TRANSCRIPT_TEXTS = [
  "愿远方的人们平安归来。",
  "May peace reach this land.",
  "あなたの明日が静かでありますように。",
  "평화가 당신에게 닿기를.",
  "Que la paix revienne ici.",
  "愿孩子们在没有警报的清晨醒来。",
  "May every home hear quiet again.",
  "この声が、誰かの夜を少し照らしますように。",
  "우리의 목소리가 평화로 이어지기를.",
  "Let flowers grow where fear once lived.",
];

const pickVoiceTranscript = (locationId: string) => {
  const seed = Array.from(locationId).reduce((acc, char) => acc + char.charCodeAt(0), Date.now());
  return VOICE_TRANSCRIPT_TEXTS[Math.abs(seed) % VOICE_TRANSCRIPT_TEXTS.length];
};

export default function ConsolePanel({ location, onPostMessage, onClose }: ConsolePanelProps) {
  // Audio state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBlendPlaying, setIsBlendPlaying] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  // References
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  
  // Web Audio Nodes
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Playback reference
  const audioPlaybackRef = useRef<HTMLAudioElement | null>(null);
  const blendAudiosRef = useRef<HTMLAudioElement[]>([]);
  // Stop playback when location shifts
  useEffect(() => {
    resetRecordingStates();
    return () => {
      stopAllBlendPlaying();
    };
  }, [location?.id]);

  const stopAllBlendPlaying = () => {
    if (blendAudiosRef.current.length > 0) {
      blendAudiosRef.current.forEach(aud => {
        try {
          aud.pause();
        } catch (e) {}
      });
      blendAudiosRef.current = [];
    }
    setIsBlendPlaying(false);
  };

  const resetRecordingStates = () => {
    stopRecording(true); // abort current recording safely
    setAudioBlobUrl(null);
    setAudioBase64(null);
    setIsEncoding(false);
    setIsPlaying(false);
    setRecordingSeconds(0);
    if (audioPlaybackRef.current) {
      audioPlaybackRef.current.pause();
    }
    stopAllBlendPlaying();
  };

  // Keep a ref in sync with isRecording so the RAF loop can read it without closures
  const isRecordingRef = useRef(false);
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Canvas Web Audio visualizer loop — runs once, driven by refs (never restarts on state changes)
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let phase = 0;
    let rafId: number;

    const renderWave = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;

      if (isRecordingRef.current && analyserRef.current) {
        const localDataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(localDataArray);

        ctx.beginPath();
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.5;
        ctx.lineJoin = "round";

        const sliceWidth = w / 30;
        ctx.moveTo(0, h / 2);
        for (let i = 0; i < 30; i++) {
          const val = localDataArray[Math.floor(i * (localDataArray.length / 30))] || 0;
          const amplitude = (val / 255) * (h / 2.2);
          const x = i * sliceWidth;
          const y = h / 2 + (i % 2 === 0 ? amplitude : -amplitude);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.quadraticCurveTo(x - sliceWidth / 2, y + (i % 2 === 0 ? -10 : 10), x, y);
        }
        ctx.stroke();

        ctx.fillStyle = "rgba(34, 211, 238, 0.15)";
        for (let i = 0; i < w; i += 6) {
          const val = localDataArray[Math.floor((i / w) * localDataArray.length)] || 0;
          const barHeight = (val / 255) * h;
          ctx.fillRect(i, h / 2 - barHeight / 2, 4, barHeight);
        }
      } else {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
        ctx.lineWidth = 1.5;
        phase += 0.05;
        for (let x = 0; x < w; x++) {
          const y = h / 2 + Math.sin(x * 0.03 + phase) * 8 * Math.cos(x * 0.01);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(renderWave);
    };

    renderWave();

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []); // empty deps — runs once, reads state via refs


  // Handle timer during record
  useEffect(() => {
    if (isRecording) {
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 60) { // Limit 60 seconds recording
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    }
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    };
  }, [isRecording]);

  // HTML5 Media Recording Mechanics
  const startRecording = async () => {
    setAudioBlobUrl(null);
    setAudioBase64(null);
    setIsEncoding(false);
    setMicError(null); // clear any previous mic error
    audioChunksRef.current = [];
    setRecordingSeconds(0);

    try {
      // Check if getUserMedia is available at all
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicError("此浏览器不支持麦克风录音（需要 HTTPS 或 Chrome/Firefox）。");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup audio graph for real-time visualiser
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Select supported MIME type for cross-browser/device coverage (e.g. Safari on Apple products)
      let options = {};
      if (typeof MediaRecorder.isTypeSupported === "function") {
        if (MediaRecorder.isTypeSupported("audio/webm")) {
          options = { mimeType: "audio/webm" };
        } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
          options = { mimeType: "audio/mp4" };
        } else if (MediaRecorder.isTypeSupported("audio/ogg")) {
          options = { mimeType: "audio/ogg" };
        }
      }
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const recordedType = mediaRecorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: recordedType });
        const url = URL.createObjectURL(audioBlob);
        setAudioBlobUrl(url);
        setIsEncoding(true);

        // Convert Blob to Base64 to transmit dynamically to Express server!
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          setAudioBase64(base64data);
          setIsEncoding(false);
        };
        reader.onerror = () => {
          console.error("FileReader failed to convert audio recording.");
          setIsEncoding(false);
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Failed to access system microphone:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setMicError("麦克风权限被拒绝，请在浏览器地址栏左侧点击🔒允许麦克风，然后刷新页面重试。");
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setMicError("未检测到麦克风设备，请确认麦克风已插入并被系统识别。");
      } else {
        setMicError(`麦克风启动失败：${err.message || "未知错误"}。请检查设备设置后重试。`);
      }
    }
  };

  const stopRecording = (isAborted = false) => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);

    // Stop all media streams physically
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (isAborted) {
      setAudioBlobUrl(null);
      setAudioBase64(null);
    }
  };

  // Playback preview logic
  const togglePlayPreview = () => {
    if (!audioBlobUrl) return;
    
    if (!audioPlaybackRef.current) {
      const audio = new Audio(audioBlobUrl);
      audio.onended = () => setIsPlaying(false);
      audioPlaybackRef.current = audio;
    }

    if (isPlaying) {
      audioPlaybackRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlaybackRef.current.play();
      setIsPlaying(true);
    }
  };
  const handleSubmit = async () => {
    if (!location) return;

    if (!audioBase64) {
      alert("请先录下一段真实的声音呼唤。");
      return;
    }

    setIsSubmitting(true);
    try {
      await onPostMessage(
        location.id,
        "声波呼唤者",
        pickVoiceTranscript(location.id),
        audioBase64
      );
      resetRecordingStates();
    } catch (e) {
      console.error("Submit error:", e);
      alert("声波发送失败，请重试。");
    } finally {
      setIsSubmitting(false);
    }
  };
  // Render individual recorded voice items with audio players
  const handleBlendPlay = () => {
    if (isBlendPlaying) {
      stopAllBlendPlaying();
      return;
    }

    const voiceMessages = location.messages.filter(msg => msg.audioData);
    if (voiceMessages.length === 0) return;

    const loadedAudios: HTMLAudioElement[] = [];
    let finishedCount = 0;

    const checkAllFinished = () => {
      finishedCount++;
      if (finishedCount >= loadedAudios.length) {
        setIsBlendPlaying(false);
        blendAudiosRef.current = [];
      }
    };

    voiceMessages.forEach(msg => {
      if (!msg.audioData) return;
      const aud = new Audio(msg.audioData);
      aud.addEventListener("ended", checkAllFinished);
      aud.addEventListener("error", checkAllFinished);
      loadedAudios.push(aud);
    });

    blendAudiosRef.current = loadedAudios;
    setIsBlendPlaying(true);

    loadedAudios.forEach(aud => {
      aud.play().catch(e => {
        console.error("Parallel play sound failed:", e);
        checkAllFinished();
      });
    });
  };

  const renderMessageRow = (msg: PeaceMessage) => {
    const isVoice = msg.audioData;
    return (
      <div 
        key={msg.id} 
        className="bg-slate-900/60 border border-slate-800/60 hover:border-slate-800 p-3 rounded-xl transition-all flex flex-col gap-2 relative group"
        id={`msg-row-${msg.id}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold text-sky-400 font-sans">
            {msg.author}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            {new Date(msg.timestamp).toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed font-sans">{msg.text}</p>

        {isVoice && (
          <button
            onClick={() => {
              // Create transient dynamic playback element
              const aud = new Audio(msg.audioData);
              aud.play().catch(e => console.error("Dynamic voice play block:", e));
            }}
            className="mt-1 self-start flex items-center gap-1.5 px-2.5 py-1 bg-sky-500/10 border border-sky-400/20 text-sky-300 rounded-lg text-[10px] hover:bg-sky-400/20 transition-all font-mono"
            id={`msg-play-btn-${msg.id}`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>播放声波录音</span>
          </button>
        )}
      </div>
    );
  };

  if (!location) {
    return (
      <div 
        className="flex flex-col items-center justify-center p-6 h-full text-center bg-slate-950/40 border border-slate-800/20 backdrop-blur-md rounded-2xl md:min-h-[500px]"
        id="empty-console-state"
      >
        <div className="w-14 h-14 bg-sky-500/10 border border-sky-500/20 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <Heart className="w-6 h-6 text-sky-400" />
        </div>
        <h2 className="text-[15px] font-bold text-slate-200">尚未选择呼唤地点</h2>
        <p className="text-xs text-slate-500 mt-2 max-w-[220px] leading-relaxed">
          请在左侧状态列表中选择，或点击地球上的战场坐标，用真实声音向远方的人们发出呼唤。
        </p>
      </div>
    );
  }

  const isActive = location.status === "active";

  return (
    <div
      className="flex flex-col h-full bg-slate-950/60 border border-slate-800/40 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl font-sans"
      id="console-panel-root"
    >
      {/* Header Info card */}
      <div className="p-5 border-b border-slate-800/60 bg-gradient-to-b from-slate-950/50 to-slate-950/30 flex items-start justify-between" id="console-header">
        <div className="flex-1 min-w-0">
          <span className="text-[10px] text-sky-400 font-mono tracking-widest block uppercase mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-400" />
            呼唤坐标已锁定
          </span>
          <h2 className="text-base font-bold text-slate-100 truncate flex items-center gap-2">
            {location.name}
          </h2>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            地球位置：{location.lat.toFixed(4)}°N, {location.lng.toFixed(4)}°E
          </p>
        </div>
        <button 
          onClick={onClose}
          className="text-slate-500 hover:text-slate-300 p-1.5 bg-slate-900/50 hover:bg-slate-900 rounded-lg transition-colors border border-slate-800/50"
          id="close-console-btn"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main interactive area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar" id="console-scrollable-area">
        
        {/* State Descriptor Bubble */}
        <div 
          className={`p-4 rounded-xl border relative overflow-hidden ${
            isActive 
              ? "bg-red-950/10 border-red-500/20" 
              : "bg-emerald-950/10 border-emerald-500/20"
          }`}
          id="crisis-state-card"
        >
          <div className="absolute top-0 right-0 w-24 h-24 transform translate-x-8 -translate-y-8 opacity-10">
            {isActive ? (
              <div className="w-full h-full bg-red-400 rounded-full blur-2xl" />
            ) : (
              <div className="w-full h-full bg-emerald-400 rounded-full blur-2xl" />
            )}
          </div>

          <div className="flex gap-3">
            <span className="text-xl flex-shrink-0 mt-0.5">
              {isActive ? "声" : "花"}
            </span>
            <div>
              <h3 className={`text-[13px] font-bold leading-normal ${isActive ? "text-red-400" : "text-emerald-400"}`}>
                {isActive ? "战争阴影仍在此处扩散" : "此处已被声波与鲜花覆盖"}
              </h3>
              <p className="text-xs text-slate-300 mt-1 lines leading-relaxed">
                {location.description}
              </p>
            </div>
          </div>
        </div>
        {/* VOICE CALL AREA */}
        <div className="space-y-3.5" id="voice-call-console">
          <div className="flex items-center justify-between border-b border-slate-900/80 pb-2">
            <h3 className="text-xs font-mono text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500/20" />
              声波呼唤
            </h3>
            <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[10px] font-mono font-bold flex items-center gap-1.5">
              <Mic className="w-3 h-3" />
              VOICE ONLY
            </span>
          </div>

          <div className="bg-slate-950/80 border border-slate-900 rounded-xl p-4.5 space-y-4" id="voice-tab-body">
            <div className="relative h-14 bg-slate-950 border border-slate-900/60 rounded-xl overflow-hidden" id="viz-wrapper">
              <canvas ref={canvasRef} className="w-full h-full" width={400} height={100} />
              <div className="absolute top-2 right-2 border border-slate-800 bg-slate-950/80 px-2 py-0.5 rounded text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                声波分析
              </div>
              {isRecording && (
                <div className="absolute bottom-2 left-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span className="text-[10px] font-mono text-red-500">
                    REC: 0:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds} / 1:00
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3" id="voice-recording-deck-wrapper">
              {isEncoding && (
                <div className="text-[11px] text-amber-400 flex items-center justify-center gap-1.5 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl font-medium animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping flex-shrink-0" />
                  <span>正在编码声波，请稍候...</span>
                </div>
              )}

              {audioBase64 && !isEncoding && (
                <div className="text-[11px] text-emerald-400 flex items-center justify-center gap-1.5 py-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                  <span>声波已保存，可以发送。</span>
                </div>
              )}

              {micError && (
                <div className="text-[11px] text-red-300 flex items-start gap-2 py-2 px-3 bg-red-950/30 border border-red-500/20 rounded-xl" id="mic-error-banner">
                  <span className="text-red-400 font-bold flex-shrink-0 mt-0.5">🎙️</span>
                  <span className="leading-relaxed">{micError}</span>
                </div>
              )}

              <div className="flex items-center justify-between" id="voice-recording-deck">
                {!audioBlobUrl ? (
                  !isRecording ? (
                    <button
                      onClick={startRecording}
                      className="flex-1 py-3 bg-red-600/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl text-xs transition-all flex items-center justify-center gap-2 font-bold select-none cursor-pointer"
                      id="record-start-btn"
                    >
                      <Mic className="w-4 h-4" />
                      <span>开始录制声波呼唤</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => stopRecording()}
                      className="flex-1 py-3 bg-slate-900 border border-red-500/40 text-red-500 hover:text-red-400 rounded-xl text-xs transition-all flex items-center justify-center gap-2 font-bold animate-pulse"
                      id="record-stop-btn"
                    >
                      <Square className="w-4 h-4 fill-red-500" />
                      <span>结束并保存声波</span>
                    </button>
                  )
                ) : (
                  <div className="flex-grow flex flex-col gap-2" id="after-record-deck">
                    <div className="flex gap-2">
                      <button
                        onClick={togglePlayPreview}
                        className="flex-1 py-2.5 bg-sky-500/10 border border-sky-400/20 text-sky-400 hover:text-sky-300 text-xs rounded-lg flex items-center justify-center gap-2 font-semibold"
                        id="record-preview-btn"
                      >
                        {isPlaying ? <Square className="w-3.5 h-3.5 fill-sky-400" /> : <Play className="w-3.5 h-3.5 fill-sky-400" />}
                        <span>{isPlaying ? "暂停试听" : "试听录音"}</span>
                      </button>
                      <button
                        onClick={() => { resetRecordingStates(); }}
                        className="py-2.5 px-3 bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs rounded-lg flex items-center justify-center"
                        title="重录"
                        id="record-clear-btn"
                      >
                        <RefreshCcw className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={handleSubmit}
                      disabled={isSubmitting || isEncoding || !audioBase64}
                      className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-450 hover:to-teal-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-600 text-slate-950 font-bold rounded-xl text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/5 active:scale-[0.98] outline-none"
                      id="voice-record-direct-submit"
                    >
                      <Send className="w-3 h-3" />
                      <span>{isSubmitting ? "正在发送声波..." : "发射当前声波呼唤"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        {/* HISTORIC CHRONICLES OF VOICES */}
        <div className="space-y-3 pt-2" id="historic-voices-container">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1.5">
              <Archive className="w-3.5 h-3.5 text-slate-600" />
              此地声波纪事 ({location.messages.length})
            </h3>
            {location.messages.some(msg => msg.audioData) && (
              <button
                onClick={handleBlendPlay}
                className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer border ${
                  isBlendPlaying
                    ? "bg-rose-500/10 border-rose-500/20 text-rose-450 hover:bg-rose-500/20"
                    : "bg-sky-500/10 border-sky-400/20 text-sky-450 hover:bg-sky-500/20"
                }`}
                id="blend-play-all-voices-btn"
              >
                {isBlendPlaying ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>停止合播</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    <span>合播此地所有声波</span>
                  </>
                )}
              </button>
            )}
          </div>

          {location.messages.length === 0 ? (
            <div className="bg-slate-950/40 border border-slate-900/60 p-5 rounded-xl text-center" id="empty-history-bubble">
              <p className="text-xs text-slate-600 leading-relaxed font-sans">
                此处暂无声音记录。请录下一段真实的声波呼唤，让它在地球表面被听见。
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-hidden" id="messages-scroller">
              {location.messages.map(renderMessageRow)}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
