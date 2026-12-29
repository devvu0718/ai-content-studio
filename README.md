# AI Content Studio (Marketing)

**3rd Year BCA — GenAI Internship Showcase Project (#9)**

Generate marketing **blog posts, tweets, ad copy, and emails** in a chosen tone and length at scale — built with **HTML5, Bootstrap 5, JavaScript, Python Flask,** and the **Groq API** *(no Streamlit)*.

---

## Features

- **Landing Page (`/`)**: Modern marketing site overview with channel highlights and 3-step workflow.
- **Create Campaign (`/studio`)**: Enter a topic, select **Format** (*Blog Post, Tweet, Ad Copy, Email*), **Tone** (*Professional, Persuasive, Witty, Casual*), **Length** (*Short, Medium, Long*), plus optional **Target Audience, Keywords, Brand Voice,** and **Groq Model**.
- **Prompt Template Engine (`prompt_engine.py`)**: Modular structured prompt builder using `Role + Task + Tone Rules + Word Limit + Brand Voice + Topic`.
- **Inspect Prompt Modal**: View the exact assembled System & User prompt sent to Groq (great for viva demos!).
- **Live Output & Metrics**: Displays generated copy with live **word count**, **character count**, **reading time**, **Copy to Clipboard**, **Regenerate**, and **Download `.txt`**.
- **Marketing Templates**: 6 one-click starter templates to fill the composer instantly.
- **Generation History**: Automatically saved in `localStorage` with search, format filter, reopen, copy, delete, clear all, and JSON export.
- **Brand Voices**: Save custom reusable brand voice profiles injected directly into the system prompt.
- **Safe Sample Preview**: If you haven't added a Groq API key yet, click **Try Sample Preview** to demo the full interface clearly labeled as preview mode.

---

## Visual Showcase

| Concept Overview | Step-by-Step Workflow |
| :---: | :---: |
| ![Concept Overview](assets/concept-overview.jpg) | ![User Workflow](assets/user-workflow.jpg) |

| Prompt Template Engine | System Architecture |
| :---: | :---: |
| ![Prompt Engine](assets/prompt-engine.jpg) | ![System Architecture](assets/system-architecture.jpg) |

| Landing Page UI | Studio Workspace UI |
| :---: | :---: |
| ![Landing Page](assets/landing-page-ui.jpg) | ![Studio Workspace](assets/studio-workspace-ui.jpg) |

---

## Tech Stack

- **Frontend:** HTML5, Bootstrap 5.3, Bootstrap Icons, CSS3, Vanilla JavaScript
- **Backend:** Python 3.12, Flask
- **AI / LLM:** Groq API (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`)
- **Config & Security:** `python-dotenv` + `.env` (excluded via `.gitignore`)
- **Storage:** Browser `localStorage` (history & brand voices)
- **Version Control:** Git / GitHub

---

## Project Structure

```text
ai-content-studio/
├── app.py                   # Flask server & Groq API endpoints
├── prompt_engine.py         # Structured Prompt Template Engine & metrics
├── requirements.txt         # Python dependencies
├── .env.example             # Sample environment configuration
├── .gitignore               # Protects .env and caches
├── templates/
│   ├── index.html           # Landing / Home page (HTML5 + Bootstrap 5)
│   └── studio.html          # Full Studio workspace
├── static/
│   ├── css/styles.css       # Custom Indigo/Teal theme on top of Bootstrap 5
│   └── js/studio.js         # UI logic, API calls, history, brand voices
└── assets/                  # Showcase diagrams & mockups
```

---

## Quick Start (Local Setup)

1. **Clone the repository**
   ```bash
   git clone https://github.com/devvu0718/ai-content-studio.git
   cd ai-content-studio
   ```
   Or open directly in VS Code for the Web: [Open in VS Code](https://vscode.dev/github/devvu0718/ai-content-studio)

2. **Create and activate a virtual environment**
   - **Windows:**
     ```bash
     python -m venv .venv
     .venv\Scripts\activate
     ```
   - **macOS / Linux:**
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure your Groq API key**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Get a free key from [console.groq.com/keys](https://console.groq.com/keys) and update `.env`:
     ```env
     GROQ_API_KEY=gsk_your_actual_key_here
     GROQ_MODEL=llama-3.3-70b-versatile
     ```
   > **Security Note:** Never commit `.env` to GitHub. It is already listed in `.gitignore`.

5. **Run the server**
   ```bash
   python app.py
   ```
   Open **http://localhost:5000** in your browser.

---

## Collaborating With a Friend on GitHub

1. Push this folder to a GitHub repository.
2. Go to **Settings → Collaborators → Add people** and invite your friend's GitHub username.
3. Have your friend clone the repo and create a branch per feature (e.g., `git checkout -b feature/new-templates`).
4. Each teammate keeps their own local `.env` file with their own Groq API key.
