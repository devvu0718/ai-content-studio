"""
AI Content Studio (Marketing) — Flask Backend.

Serves the HTML5 + Bootstrap 5 frontend and exposes JSON endpoints
powered by the Groq API (loaded securely from .env).
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Dict

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from groq import Groq

from prompt_engine import (
    CONTENT_TYPES,
    LENGTH_RULES,
    TEMPLATES,
    TONE_RULES,
    build_prompt,
    compute_metrics,
)

load_dotenv()

app = Flask(__name__)

DEFAULT_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
ALLOWED_MODELS = [
    {"id": "llama-3.3-70b-versatile", "label": "Llama 3.3 70B (Best Quality)"},
    {"id": "llama-3.1-8b-instant", "label": "Llama 3.1 8B (Fastest)"},
]


def _get_api_key() -> str:
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key or key == "your_groq_api_key_here":
        return ""
    return key


def _is_configured() -> bool:
    return bool(_get_api_key())


def _sample_preview(topic: str, content_type: str, tone: str, length: str) -> str:
    """Explicitly labeled demo text used only when the user clicks 'Try Sample Preview' without an API key."""
    short_topic = topic.strip().rstrip(".") or "smart eco-friendly water bottle"
    lowered = short_topic[0].lower() + short_topic[1:] if len(short_topic) > 1 else short_topic.lower()
    if lowered.startswith("launch of "):
        short_topic = lowered[len("launch of "):]
    else:
        short_topic = lowered
    samples: Dict[str, str] = {
        "ad_copy": (
            f"Meet the smarter way to experience {short_topic}. "
            f"Designed for everyday impact, built to save time and deliver results you can feel from day one. "
            f"Ready to make the switch? Tap below to explore today's launch offer!"
        ),
        "tweet": (
            f"Still doing things the old way? Meet {short_topic} — smarter, faster, and built for real life. "
            f"Once you try it, you won't go back. ✨\n\nCheck it out today! #Marketing #Innovation #GenAI"
        ),
        "blog": (
            f"# Why {short_topic.title()} Is Changing the Game\n\n"
            f"In a fast-moving world, audiences expect clarity, value, and convenience right away. "
            f"{short_topic.capitalize()} brings those priorities together in one simple experience.\n\n"
            f"## Key Highlights\n"
            f"- Saves time with a streamlined, user-first design\n"
            f"- Delivers consistent value tailored to your goals\n"
            f"- Easy to adopt right out of the box\n\n"
            f"## Ready to Get Started?\n"
            f"Take the next step today and see how effortless great results can be."
        ),
        "email": (
            f"Subject: Introducing something new — {short_topic[:45]}\n"
            f"Preview: A quick look at why everyone is talking about this.\n\n"
            f"Hi there,\n\n"
            f"We're excited to share {short_topic} with you. "
            f"Whether you're looking to save time or upgrade your daily routine, it's crafted to help you move faster.\n\n"
            f"CTA: Explore Now\n\n"
            f"Warm regards,\nThe AI Content Studio Team"
        ),
    }
    base = samples.get(content_type, samples["ad_copy"])
    if length == "long":
        base += (
            f"\n\n(Note: Written in {tone.title()} tone · {length.title()} sample preview mode. "
            f"Add your free GROQ_API_KEY in .env for live AI-generated copy tailored to your exact prompt.)"
        )
    return base


@app.route("/")
def home() -> str:
    return render_template(
        "index.html",
        api_configured=_is_configured(),
        default_model=DEFAULT_MODEL,
    )


@app.route("/studio")
def studio() -> str:
    return render_template(
        "studio.html",
        api_configured=_is_configured(),
        default_model=DEFAULT_MODEL,
        models=ALLOWED_MODELS,
        content_types=CONTENT_TYPES,
        tones=TONE_RULES,
        lengths=LENGTH_RULES,
        templates=TEMPLATES,
    )


@app.route("/api/status", methods=["GET"])
def api_status():
    return jsonify(
        {
            "api_configured": _is_configured(),
            "model": DEFAULT_MODEL,
            "models": ALLOWED_MODELS,
            "content_types": list(CONTENT_TYPES.keys()),
            "tones": list(TONE_RULES.keys()),
            "lengths": list(LENGTH_RULES.keys()),
        }
    )


@app.route("/api/templates", methods=["GET"])
def api_templates():
    return jsonify({"templates": TEMPLATES})


@app.route("/api/prompt-preview", methods=["POST"])
def api_prompt_preview():
    data: Dict[str, Any] = request.get_json(silent=True) or {}
    topic = str(data.get("topic", "")).strip()
    if not topic:
        return jsonify({"error": "Please enter a topic first."}), 400
    try:
        assembled = build_prompt(
            topic=topic,
            content_type=str(data.get("content_type", "ad_copy")),
            tone=str(data.get("tone", "persuasive")),
            length=str(data.get("length", "medium")),
            audience=str(data.get("audience", "")),
            brand_voice=str(data.get("brand_voice", "")),
            keywords=str(data.get("keywords", "")),
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    return jsonify(
        {
            "system_prompt": assembled.system_prompt,
            "user_prompt": assembled.user_prompt,
            "max_tokens": assembled.max_tokens,
            "metadata": assembled.metadata,
        }
    )


@app.route("/api/generate", methods=["POST"])
def api_generate():
    data: Dict[str, Any] = request.get_json(silent=True) or {}
    topic = str(data.get("topic", "")).strip()
    content_type = str(data.get("content_type", "ad_copy"))
    tone = str(data.get("tone", "persuasive"))
    length = str(data.get("length", "medium"))
    audience = str(data.get("audience", ""))
    brand_voice = str(data.get("brand_voice", ""))
    keywords = str(data.get("keywords", ""))
    requested_model = str(data.get("model", DEFAULT_MODEL)).strip() or DEFAULT_MODEL
    demo_mode = bool(data.get("demo_mode", False))

    if not topic:
        return jsonify({"error": "Please enter a topic or campaign idea."}), 400

    try:
        assembled = build_prompt(
            topic=topic,
            content_type=content_type,
            tone=tone,
            length=length,
            audience=audience,
            brand_voice=brand_voice,
            keywords=keywords,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    # Explicitly labeled sample preview when the user opts to test UI without a key
    if demo_mode:
        text = _sample_preview(topic, content_type, tone, length)
        return jsonify(
            {
                "content": text,
                "metrics": compute_metrics(text),
                "metadata": assembled.metadata,
                "model": "sample-preview (no API key)",
                "is_sample": True,
                "assembled_prompt": {
                    "system": assembled.system_prompt,
                    "user": assembled.user_prompt,
                },
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    api_key = _get_api_key()
    if not api_key:
        return (
            jsonify(
                {
                    "error": (
                        "GROQ_API_KEY is not configured. Copy .env.example to .env, "
                        "add your free key from https://console.groq.com/keys, and restart the server "
                        "(or click 'Try Sample Preview' to test the interface)."
                    ),
                    "code": "MISSING_API_KEY",
                }
            ),
            400,
        )

    allowed_ids = {m["id"] for m in ALLOWED_MODELS}
    model = requested_model if requested_model in allowed_ids else DEFAULT_MODEL

    try:
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": assembled.system_prompt},
                {"role": "user", "content": assembled.user_prompt},
            ],
            temperature=0.75,
            max_tokens=assembled.max_tokens,
        )
        generated_text = (completion.choices[0].message.content or "").strip()
        if not generated_text:
            return jsonify({"error": "Groq returned an empty response. Please try again."}), 502

        return jsonify(
            {
                "content": generated_text,
                "metrics": compute_metrics(generated_text),
                "metadata": assembled.metadata,
                "model": model,
                "is_sample": False,
                "assembled_prompt": {
                    "system": assembled.system_prompt,
                    "user": assembled.user_prompt,
                },
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )
    except Exception as exc:  # pragma: no cover - runtime API error guard
        return (
            jsonify(
                {
                    "error": f"Groq API error: {exc}",
                    "code": "GROQ_API_ERROR",
                }
            ),
            502,
        )


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=True)
