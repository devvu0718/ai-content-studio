"""
Prompt Template Engine for AI Content Studio (Marketing).

Implements the structured formula:
    Role + Task + Tone Rules + Word Limit + Brand Voice + Topic
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List


CONTENT_TYPES: Dict[str, Dict[str, str]] = {
    "blog": {
        "label": "Blog Post",
        "role": "a senior SEO content strategist and marketing blog writer",
        "task": (
            "Write an engaging, well-structured marketing blog post with a compelling "
            "headline, short hook introduction, clearly formatted body sections using "
            "concise subheadings or bullet points, and a strong closing call-to-action."
        ),
        "structure": "Headline, Introduction, Key Highlights (bullets or short sections), Conclusion + CTA",
    },
    "tweet": {
        "label": "Tweet",
        "role": "a high-performing social media copywriter specializing in X (Twitter)",
        "task": (
            "Write a punchy, scroll-stopping tweet (or concise mini-thread for Medium/Long) "
            "with a strong opening hook, minimal relevant emojis, and 2–4 targeted hashtags."
        ),
        "structure": "Hook line, Core benefit, Call-to-action, 2–4 hashtags",
    },
    "ad_copy": {
        "label": "Ad Copy",
        "role": "a conversion-focused digital advertising copywriter (Meta & Google Ads)",
        "task": (
            "Write high-converting promotional ad copy featuring an attention-grabbing "
            "headline, crisp benefit-driven body text, urgency or social proof angle, "
            "and a clear call-to-action."
        ),
        "structure": "Headline, Benefit-driven body, Clear Call-to-Action (CTA)",
    },
    "email": {
        "label": "Email",
        "role": "an expert email lifecycle marketer known for high open and click-through rates",
        "task": (
            "Write a complete marketing email including a catchy 'Subject:' line, "
            "a short 'Preview:' line, friendly greeting, persuasive body paragraphs, "
            "clear CTA button text, and a polite sign-off."
        ),
        "structure": "Subject line, Preview text, Greeting, Body, CTA, Sign-off",
    },
}

TONE_RULES: Dict[str, Dict[str, str]] = {
    "professional": {
        "label": "Professional",
        "rules": "Use clear, credible, polished language. Avoid slang and excessive emojis. Sound authoritative yet approachable.",
    },
    "persuasive": {
        "label": "Persuasive",
        "rules": "Focus on user benefits, emotional triggers, urgency, and strong action verbs that motivate the reader to act now.",
    },
    "witty": {
        "label": "Witty",
        "rules": "Use clever wordplay, light humor, and memorable phrasing while keeping the core marketing message sharp and on-brand.",
    },
    "casual": {
        "label": "Casual",
        "rules": "Write like a friendly conversation with short sentences, everyday vocabulary, and a warm relatable vibe.",
    },
}

LENGTH_RULES: Dict[str, Dict[str, object]] = {
    "short": {
        "label": "Short",
        "range": "40–70 words",
        "max_tokens": 220,
        "instruction": "Keep it ultra-concise and punchy (roughly 40–70 words).",
    },
    "medium": {
        "label": "Medium",
        "range": "90–150 words",
        "max_tokens": 420,
        "instruction": "Write a balanced, complete piece (roughly 90–150 words).",
    },
    "long": {
        "label": "Long",
        "range": "220–350 words",
        "max_tokens": 850,
        "instruction": "Provide richer detail, examples, and full structure (roughly 220–350 words).",
    },
}

TEMPLATES: List[Dict[str, str]] = [
    {
        "id": "eco-launch",
        "title": "Eco Product Launch Ad",
        "topic": "Launch of a smart eco-friendly water bottle for college students that tracks daily hydration and stays cold for 24 hours.",
        "content_type": "ad_copy",
        "tone": "persuasive",
        "length": "medium",
        "audience": "College students & young professionals",
        "category": "Product Launch",
    },
    {
        "id": "flash-sale",
        "title": "Weekend Flash Sale Tweet",
        "topic": "48-hour weekend flash sale: flat 40% off on wireless earbuds with free express shipping.",
        "content_type": "tweet",
        "tone": "witty",
        "length": "short",
        "audience": "Tech lovers & commuters",
        "category": "Promotion",
    },
    {
        "id": "saas-blog",
        "title": "SaaS Productivity Blog",
        "topic": "How AI study planners help university students save 5 hours every week during exam season.",
        "content_type": "blog",
        "tone": "professional",
        "length": "long",
        "audience": "BCA / Engineering students",
        "category": "SEO Content",
    },
    {
        "id": "event-invite",
        "title": "Tech Fest Invite Email",
        "topic": "Invitation to our annual college AI & Coding Hackathon with ₹50,000 in prizes, free workshops, and certificates.",
        "content_type": "email",
        "tone": "casual",
        "length": "medium",
        "audience": "University students & coding clubs",
        "category": "Event",
    },
    {
        "id": "coffee-ad",
        "title": "Local Cafe Promo Ad",
        "topic": "New iced cold brew menu at BeanCraft Cafe — buy 1 get 1 free every weekday from 3 PM to 6 PM.",
        "content_type": "ad_copy",
        "tone": "casual",
        "length": "short",
        "audience": "Local shoppers & remote workers",
        "category": "Local Business",
    },
    {
        "id": "newsletter-launch",
        "title": "Newsletter Welcome Email",
        "topic": "Welcome email for subscribers joining a weekly GenAI career tips newsletter for freshers and interns.",
        "content_type": "email",
        "tone": "professional",
        "length": "medium",
        "audience": "Final-year students & job seekers",
        "category": "Lifecycle",
    },
]


@dataclass
class AssembledPrompt:
    system_prompt: str
    user_prompt: str
    max_tokens: int
    metadata: Dict[str, str]


def build_prompt(
    topic: str,
    content_type: str = "ad_copy",
    tone: str = "persuasive",
    length: str = "medium",
    audience: str = "",
    brand_voice: str = "",
    keywords: str = "",
) -> AssembledPrompt:
    """Assemble a clean, structured prompt from user inputs."""
    cleaned_topic = topic.strip()
    if not cleaned_topic:
        raise ValueError("Topic cannot be empty.")

    ct_key = content_type if content_type in CONTENT_TYPES else "ad_copy"
    tone_key = tone if tone in TONE_RULES else "persuasive"
    len_key = length if length in LENGTH_RULES else "medium"

    ct = CONTENT_TYPES[ct_key]
    tn = TONE_RULES[tone_key]
    ln = LENGTH_RULES[len_key]

    system_parts = [
        f"You are {ct['role']}.",
        f"Tone guideline ({tn['label']}): {tn['rules']}",
        "Return only the final ready-to-publish marketing copy without meta commentary or preambles like 'Here is your post:'.",
    ]
    if brand_voice.strip():
        system_parts.append(f"Brand voice profile to follow strictly: {brand_voice.strip()}")

    user_parts = [
        f"TASK: {ct['task']}",
        f"EXPECTED STRUCTURE: {ct['structure']}",
        f"LENGTH TARGET: {ln['instruction']}",
        f"TOPIC: {cleaned_topic}",
    ]
    if audience.strip():
        user_parts.append(f"TARGET AUDIENCE: {audience.strip()}")
    if keywords.strip():
        user_parts.append(f"INCLUDE THESE KEYWORDS NATURALLY: {keywords.strip()}")

    # Keep tweets strictly compact when Short is chosen
    if ct_key == "tweet" and len_key == "short":
        user_parts.append("Hard limit: Keep the tweet under 280 characters.")

    return AssembledPrompt(
        system_prompt="\n".join(system_parts),
        user_prompt="\n\n".join(user_parts),
        max_tokens=int(ln["max_tokens"]),
        metadata={
            "content_type": ct_key,
            "content_type_label": ct["label"],
            "tone": tone_key,
            "tone_label": tn["label"],
            "length": len_key,
            "length_label": str(ln["label"]),
            "word_target": str(ln["range"]),
        },
    )


def compute_metrics(text: str) -> Dict[str, object]:
    """Compute word count, character count, and estimated reading time."""
    stripped = text.strip()
    words = len(stripped.split()) if stripped else 0
    chars = len(stripped)
    read_seconds = max(5, round((words / 200) * 60)) if words else 0
    return {
        "words": words,
        "characters": chars,
        "read_seconds": read_seconds,
    }
