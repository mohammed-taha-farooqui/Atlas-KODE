/**
 * Content Script Entry Point
 * Listens for messages from the popup/service worker and delegates
 * to the appropriate feature module.
 */

import { enableScanner, disableScanner } from "./imageScanner";
import { activateRegionSelector } from "./regionSelector";
import { startAudioRecording } from "./audioRecorder";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    case "SCANNER_ON":
      enableScanner();
      break;

    case "SCANNER_OFF":
      disableScanner();
      break;

    case "START_REGION_SELECT":
      activateRegionSelector();
      break;

    case "START_AUDIO_RECORD":
      startAudioRecording();
      break;

    default:
      break;
  }
  sendResponse({ ok: true });
  return true;
});

chrome.storage.session.get("scannerOn", (data) => {
  if (data?.scannerOn) {
    enableScanner();
  }
});
