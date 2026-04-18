"""
Audio Deepfake Detection Model
Uses Wav2Vec2-based model for audio deepfake detection.
Loads model directly (no pipeline) to avoid scipy import chain issues.
"""

import torch
import numpy as np
import io
import librosa
import soundfile as sf
from transformers import AutoFeatureExtractor, AutoModelForAudioClassification

# ── Model singleton ───────────────────────────────────────────────────────────
_model = None
_extractor = None
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
MODEL_ID = "mo-alhaj/deepfake-audio-detection"
SAMPLE_RATE = 16000


def load_model():
    """Load the audio classification model and feature extractor (once)."""
    global _model, _extractor
    if _model is None:
        print(f"[AudioModel] Loading '{MODEL_ID}' on {DEVICE}...")
        _extractor = AutoFeatureExtractor.from_pretrained(MODEL_ID)
        _model = AutoModelForAudioClassification.from_pretrained(MODEL_ID)
        _model.to(DEVICE)
        _model.eval()
        print("[AudioModel] Audio model loaded successfully.")
    return _extractor, _model


def predict(audio_bytes: bytes) -> dict:
    """
    Run deepfake detection on raw audio bytes (WAV/MP3/WebM etc).

    Returns:
        {
          "label":      "FAKE" | "REAL",
          "confidence": float (0-100),
          "scores":     { "FAKE": float, "REAL": float }
        }
    """
    extractor, model = load_model()

    # Decode audio to float32 numpy at 16kHz
    audio_buffer = io.BytesIO(audio_bytes)
    try:
        waveform, sr = librosa.load(audio_buffer, sr=SAMPLE_RATE, mono=True)
    except Exception:
        audio_buffer.seek(0)
        waveform, sr = sf.read(audio_buffer, dtype="float32", always_2d=False)
        if sr != SAMPLE_RATE:
            waveform = librosa.resample(waveform, orig_sr=sr, target_sr=SAMPLE_RATE)

    # Preprocess
    inputs = extractor(
        waveform, sampling_rate=SAMPLE_RATE, return_tensors="pt", padding=True
    )
    inputs = {k: v.to(DEVICE) for k, v in inputs.items()}

    # Run inference
    with torch.no_grad():
        logits = model(**inputs).logits

    probs = torch.softmax(logits, dim=-1).cpu().numpy()[0]
    id2label = model.config.id2label

    # Map labels to FAKE/REAL
    scores: dict = {}
    for idx, prob in enumerate(probs):
        raw_label = id2label.get(idx, str(idx))
        if "fake" in raw_label.lower() or "spoof" in raw_label.lower():
            scores["FAKE"] = round(float(prob) * 100, 2)
        else:
            scores["REAL"] = round(float(prob) * 100, 2)

    scores.setdefault("FAKE", round(100.0 - scores.get("REAL", 0.0), 2))
    scores.setdefault("REAL", round(100.0 - scores.get("FAKE", 0.0), 2))

    top_label = "FAKE" if scores["FAKE"] >= scores["REAL"] else "REAL"
    confidence = scores[top_label]

    return {
        "label": top_label,
        "confidence": confidence,
        "scores": scores,
    }
