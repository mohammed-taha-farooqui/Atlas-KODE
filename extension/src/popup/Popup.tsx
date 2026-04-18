import { useState, useEffect } from "react";
import "./Popup.css";

type Feature = "idle" | "scanning" | "region" | "recording";
type RecordState = "idle" | "countdown" | "recording" | "done";

export default function Popup() {
  const [scannerOn, setScannerOn] = useState(false);
  const [feature, setFeature] = useState<Feature>("idle");
  const [recordState, setRecordState] = useState<RecordState>("idle");
  const [countdown, setCountdown] = useState(5);
  const [status, setStatus] = useState("Ready to detect deepfakes");
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_SCANNER_STATE" }, (res) => {
      if (res?.on) {
        setScannerOn(true);
        setStatus("Image scanner active");
      }
    });
  }, []);

  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((r) => r.ok && setBackendOk(true))
      .catch(() => setBackendOk(false));
  }, []);

  const handleScannerToggle = () => {
    const next = !scannerOn;
    setScannerOn(next);
    setStatus(next ? "Image scanner active" : "Image scanner off");
    chrome.runtime.sendMessage({ type: "SET_SCANNER_STATE", payload: { on: next } });
  };

  const handleRegionDetect = () => {
    setStatus("Select a region on the page...");
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) chrome.tabs.sendMessage(tabs[0].id, { type: "START_REGION_SELECT" });
    });
    window.close();
  };

  const handleAudioRecord = () => {
    setRecordState("countdown");
    setCountdown(5);
    setStatus("Get ready... recording starts soon");
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) chrome.tabs.sendMessage(tabs[0].id, { type: "START_AUDIO_RECORD" });
    });
    window.close();
  };

  return (
    <div className="w-[350px] min-h-[500px] bg-white flex flex-col gap-3 font-sans">

      {/* ── Header ── */}
      <div className="flex items-center justify-between pt-4 px-4">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 flex-shrink-0">
            <img src="icons/icon128.png" alt="DeepGuard"  />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[20px] font-bold tracking-tight text-[#2A7EFB]">DeepGuard</span>
            <span className="text-[10px] text-slate-400 font-medium">AI Deepfake Detector</span>
          </div>
        </div>

        {/* Backend pill */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-slate-50">
          <span className={`text-[10px] font-semibold text-[#2A7EFB]`}>
            Free
          </span>
        </div>
      </div>

      {/* ── Divider ── */}
      <div className="h-px bg-slate-100" />

      {/* ── Feature cards ── */}
      <div className="flex flex-col gap-2 p-[13px] pt-0">

        {/* Card 1 — Image Scanner */}
        <div className={`rounded-md border p-3.5 transition-colors ${
          scannerOn
            ? "bg-slate-50"
            : "bg-slate-50 border-slate-200"
        }`}>
          <div className="flex items-center gap-3">
            {/* Icon */}
            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-[17px] h-[17px] text-[#2A7EFB]" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            {/* Text */}
            <div className="flex-1 min-w-0">
              <h3 className="text-[13px] font-semibold text-slate-800">Activate DeepGuard</h3>
              <p className="text-[11px] text-slate-400">Identify deepfakes in seconds</p>
            </div>
            {/* Toggle */}
            <button
              onClick={handleScannerToggle}
              disabled={backendOk === false}
              aria-label="Toggle image scanner"
              className={`relative w-[42px] h-[23px] rounded-full border-none cursor-pointer flex-shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                scannerOn ? "bg-[#2A7EFB]" : "bg-slate-300"
              }`}
            >
              <span className={`absolute top-[3px] w-[17px] h-[17px] rounded-full bg-white transition-all duration-200 ${
                scannerOn ? "left-[22px]" : "left-[3px]"
              }`} />
            </button>
          </div>
          {scannerOn && (
            <ul className="mt-2.5 px-2.5 py-1 flex flex-col gap-1 list-none">
              <li className="scanner-item flex items-center gap-1.5 text-[10px] text-slate-500">
                <span className="w-1 h-1 rounded-full bg-[#2A7EFB] flex-shrink-0" />
                Shield icons appear on every image on the page.
              </li>
              <li className="scanner-item flex items-center gap-1.5 text-[10px] text-slate-500">
                <span className="w-1 h-1 rounded-full bg-[#2A7EFB] flex-shrink-0" />
                Click any shield to instantly check if it's a deepfake.
              </li>
              <li className="scanner-item flex items-center gap-1.5 text-[10px] text-slate-500">
                <span className="w-1 h-1 rounded-full bg-[#2A7EFB] flex-shrink-0" />
                Results are shown in real time as you browse.
              </li>
            </ul>
          )}
        </div>

        {/* Card 2 — Real-time Region */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 hover:bg-slate-100 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-[17px] h-[17px] text-[#2A7EFB]" viewBox="0 0 24 24" fill="none">
                <path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[13px] font-semibold text-slate-800">Real-time Detection</h3>
              <p className="text-[11px] text-slate-400">Select any region to analyze</p>
            </div>
            <button
              onClick={handleRegionDetect}
              disabled={backendOk === false}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#2A7EFB] bg-blue-100/60 border border-blue-200 hover:bg-[#2A7EFB] hover:text-white hover:border-[#2A7EFB] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3">
                <path d="M5 3l14 9-14 9V3z" fill="currentColor" />
              </svg>
              Select
            </button>
          </div>
          <div className="mt-2.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg">
            <span className="text-[10.5px] text-slate-400">Cursor becomes a crosshair. Drag to select any image or video area.</span>
          </div>
        </div>

        {/* Card 3 — Audio Recording */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 hover:bg-slate-100 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-[17px] h-[17px] text-[#2A7EFB]" viewBox="0 0 24 24" fill="none">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" stroke="currentColor" strokeWidth="2" />
                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[13px] font-semibold text-slate-800">Audio Analysis</h3>
              <p className="text-[11px] text-slate-400">Record &amp; detect AI-generated voices</p>
            </div>
            <button
              onClick={handleAudioRecord}
              disabled={backendOk === false}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#2A7EFB] bg-blue-100/60 border border-blue-200 hover:bg-[#2A7EFB] hover:text-white hover:border-[#2A7EFB] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3">
                <circle cx="12" cy="12" r="6" fill="currentColor" />
              </svg>
              Record
            </button>
          </div>
          <div className="mt-2.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg">
            <span className="text-[10.5px] text-slate-400">Captures 10 seconds of tab audio for AI voice analysis.</span>
          </div>
        </div>

      </div>

      {/* ── Footer ── */}
      <div className="text-center text-[10px] text-slate-300 font-medium pt-1">
          <p>DeepGuard © 2026</p>
      </div>
    </div>
  );
}
