/**
 * Audio Recorder Content Script (Feature 3)
 * Shows countdown (5→0), then records tab audio for 10 seconds.
 * Uses offscreen document for MediaRecorder API.
 */

import {
  showPanel,
  updatePanelCountdown,
  updatePanelRecording,
  updatePanelResult,
  updatePanelError,
} from "./floatingPanel";
import type { AnalysisResult } from "../shared/types";

const RECORD_DURATION = 10; // seconds to record

export function startAudioRecording() {
  // Show panel center-right
  showPanel(null, { x: window.innerWidth - 350, y: 80 });

  let count = 5;
  updatePanelCountdown(count);

  const countdownInterval = setInterval(() => {
    count--;
    if (count <= 0) {
      clearInterval(countdownInterval);
      beginRecording();
    } else {
      updatePanelCountdown(count);
    }
  }, 1000);
}

async function beginRecording() {
  updatePanelRecording(0, RECORD_DURATION);

  let elapsed = 0;
  const progressInterval = setInterval(() => {
    elapsed++;
    updatePanelRecording(elapsed, RECORD_DURATION);
  }, 1000);

  // Ask service worker to start tab audio capture
  chrome.runtime.sendMessage(
    { type: "START_TAB_AUDIO_CAPTURE", payload: { duration: RECORD_DURATION } },
    async (response) => {
      clearInterval(progressInterval);

      if (chrome.runtime.lastError || !response?.success) {
        updatePanelError(
          chrome.runtime.lastError?.message ||
            response?.error ||
            "Audio capture failed. Make sure the tab is playing audio."
        );
        return;
      }

      // Service worker returns analysis result directly
      if (response.result) {
        updatePanelResult(response.result as AnalysisResult);
      } else {
        updatePanelError("No audio data received.");
      }
    }
  );
}
