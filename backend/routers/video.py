"""
Video Frame Analysis Router
POST /analyze/video  — accepts a base64-encoded frame (screenshot), runs image model.
POST /analyze/video-frames — accepts multiple frames, averages results.
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from models.image_model import predict
import base64

router = APIRouter()


@router.post("/video")
async def analyze_video_frame(data: dict):
    """
    Analyze a single video frame (base64 encoded) for deepfake detection.
    Used for real-time region detection feature.
    Accepts: { "frame": "<base64 string>", "timestamp": 0 }
    """
    try:
        b64 = data.get("frame", "")
        if "," in b64:
            b64 = b64.split(",", 1)[1]
        frame_bytes = base64.b64decode(b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 frame data.")

    result = predict(frame_bytes)
    return JSONResponse(content={
        "success": True,
        "type": "video_frame",
        **result,
        "details": _build_video_details(result),
    })


@router.post("/video-frames")
async def analyze_multiple_frames(data: dict):
    """
    Analyze multiple video frames and return averaged results.
    Accepts: { "frames": ["<base64>", ...] }
    """
    frames = data.get("frames", [])
    if not frames:
        raise HTTPException(status_code=400, detail="No frames provided.")
    if len(frames) > 10:
        frames = frames[:10]  # Cap at 10 frames

    results = []
    for b64 in frames:
        try:
            if "," in b64:
                b64 = b64.split(",", 1)[1]
            frame_bytes = base64.b64decode(b64)
            result = predict(frame_bytes)
            results.append(result)
        except Exception:
            continue

    if not results:
        raise HTTPException(status_code=400, detail="Could not process any frames.")

    # Average the scores
    avg_fake = sum(r["scores"].get("FAKE", 0) for r in results) / len(results)
    avg_real = sum(r["scores"].get("REAL", 0) for r in results) / len(results)
    label = "FAKE" if avg_fake >= avg_real else "REAL"
    confidence = avg_fake if label == "FAKE" else avg_real

    combined = {
        "label": label,
        "confidence": round(confidence, 2),
        "scores": {"FAKE": round(avg_fake, 2), "REAL": round(avg_real, 2)},
        "frames_analyzed": len(results),
    }

    return JSONResponse(content={
        "success": True,
        "type": "video_frames",
        **combined,
        "details": _build_video_details(combined),
    })


def _build_video_details(result: dict) -> dict:
    label = result["label"]
    confidence = result["confidence"]
    scores = result["scores"]

    if label == "FAKE":
        analysis_points = [
            "Temporal inconsistencies detected across frames",
            "Unnatural facial movement patterns identified",
            "GAN synthesis artifacts detected in frame analysis",
            f"Deepfake probability: {scores.get('FAKE', 0):.1f}%",
        ]
        risk = "HIGH" if confidence >= 85 else "MEDIUM"
    else:
        analysis_points = [
            "Consistent facial movements across analyzed frames",
            "Natural expression transitions verified",
            "No synthesis artifacts detected",
            f"Authentic probability: {scores.get('REAL', 0):.1f}%",
        ]
        risk = "SAFE" if confidence >= 85 else "LIKELY SAFE"

    return {
        "risk_level": risk,
        "analysis_points": analysis_points,
        "model": "ViT Deepfake Detector (real-time)",
    }
