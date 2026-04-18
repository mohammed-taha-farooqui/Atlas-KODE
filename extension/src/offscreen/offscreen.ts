/**
 * Offscreen Document Script
 * Runs in a separate offscreen context that has access to getUserMedia.
 * Gets tab stream by streamId, records audio, uploads to backend.
 */

const BACKEND = "http://localhost:8000/analyze/audio";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "OFFSCREEN_RECORD") return;

  const { streamId, duration } = message.payload;
  recordTabAudio(streamId, duration)
    .then((result) => sendResponse(result))
    .catch((err) => sendResponse({ success: false, error: err.message }));

  return true;
});

async function recordTabAudio(streamId: string, durationSec: number) {
  // Get media stream using the streamId from tabCapture
  const stream = await (navigator.mediaDevices as any).getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId,
      },
    },
    video: false,
  });

  // Collect recorded chunks
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  // Start recording
  recorder.start(100); // collect every 100ms

  // Stop after duration
  await new Promise<void>((resolve) => setTimeout(resolve, durationSec * 1000));

  // Stop recorder
  await new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
    recorder.stop();
  });

  // Stop all tracks
  stream.getTracks().forEach((t: MediaStreamTrack) => t.stop());

  // Assemble blob
  const audioBlob = new Blob(chunks, { type: "audio/webm" });
  if (audioBlob.size < 1000) {
    return { success: false, error: "Recording too short or silent. Ensure tab audio is playing." };
  }

  // Upload to backend
  const formData = new FormData();
  formData.append("file", audioBlob, "recording.webm");

  const res = await fetch(BACKEND, { method: "POST", body: formData });
  if (!res.ok) {
    const text = await res.text();
    return { success: false, error: `Backend error ${res.status}: ${text}` };
  }

  const result = await res.json();
  return { success: true, result };
}
