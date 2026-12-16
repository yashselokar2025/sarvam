# Obsidian & Brass — Six Chess Characters Studio + Sarvam AI Speech Pipeline

A real-time 3D WebGL cinematic showcase and **6-second 24fps seamless loop exporter** for six stylized sculptural chess characters, integrated with **Sarvam AI** for **Speech-to-Text (Saaras)**, **Text-to-Speech (Bulbul)**, and **in-character Chat (Sarvam-M)**—supporting both **16:9 Laptop** and **9:16 Mobile** viewports.

---

## Cast & Signature 6-Second Loop Beats

| Piece | Personality | Signature Beat (6s @ 24fps Seamless Loop) | Voice Profile (`bulbul:v3`) |
| :--- | :--- | :--- | :--- |
| **King** | **ROYALTY** — Heavy, slow, commanding | Slowly raises right hand while the chessboard trembles | `shubh` (pace `0.88`) |
| **Queen** | **REGAL DOMINANCE** — Sharp, elegant, dangerous | Tilts head while key and rim lighting sharpen | `priya` (pace `0.96`) |
| **Bishop** | **DEVOTED** — Serene, gliding, mystical | Glides forward smoothly without moving legs | `rahul` (pace `0.90`) |
| **Knight** | **AGGRESSIVE** — Restless, charging, impatient | Paws the ground twice, then lunges half a step | `amit` (pace `1.08`) |
| **Rook** | **CALM** — Immovable, silent, defensive | Rotates upper turret shoulders and locks in with a stone thud | `dev` (pace `0.85`) |
| **Pawn** | **UNDERDOG** — Nervous, brave, eager | Looks left, right, then squares up nervously | `neha` (pace `1.04`) |

---

## Visual & Camera Specification

- **Materials & Look**: Procedural dark/light veined marble, brushed aged brass, dark bronze, and subtle amber/teal emissive accents.
- **Environment**: 16×16 giant chessboard receding into deep teal exponential fog (`FogExp2`), soft volumetric god-ray cones, and 320 looping dust motes.
- **Lighting & Post-Processing**: Deep teal-and-amber key/fill/rim rig, ACES Filmic tone mapping, and subtle `BokehPass` shallow depth of field.
- **Camera**: Eye-level, 35mm-equivalent perspective with a slow 15° oscillating orbit (`-7.5°` ↔ `+7.5°`) and subtle handheld drift.
- **Dual Aspect Ratio**: Switch between **16:9 (Laptop)** and **9:16 (Mobile)** anytime (`R` key or top-bar toggle).

---

## Sarvam AI Speech Pipeline

The Node.js proxy (`server.mjs`) securely forwards requests to Sarvam AI using `SARVAM_API_KEY` from `.env`:

1. **Speech-to-Text (`POST /api/stt` → `saaras:v3`)**
   - Click **Speak (STT)** to record microphone audio (`audio/webm`), click again to transcribe.
   - Supports direct voice commands:
     - *"Show Queen"*, *"Switch to Knight"*, *"King"*, etc.
     - *"Mobile"* / *"9:16"* or *"Laptop"* / *"16:9"*
     - *"Export"* / *"Record"*
     - *"Speak"* / *"Narrate"*
2. **In-Character Chat (`POST /api/chat` → `sarvam-m`)**
   - Any other spoken or typed prompt is answered in-character (1–2 dramatic sentences) by the active chess piece.
3. **Text-to-Speech (`POST /api/tts` → `bulbul:v3`)**
   - Click **Narrate (TTS)** or send a prompt to hear the active piece speak aloud while its rim lights pulse with the voice.

---

## Project Structure

```text
├── index.html        # Three-zone Obsidian & Brass Studio UI + Three.js import map
├── styles.css        # Responsive 16:9 / 9:16 viewport framing and studio styling
├── main.js           # 24fps loop engine, BokehPass post-processing, WebM exporter, UI wiring
├── environment.js    # Procedural marble/brass textures, chessboard, god rays, dust motes, lights
├── characters.js     # Six sculptural chess pieces & 6s seamless animations
├── speech.js         # Sarvam AI STT, TTS, and Chat client + voice command router
├── server.mjs        # Zero-dependency Node.js static server & Sarvam AI API proxy
├── package.json      # Project metadata & start script
├── .env.example      # Environment variable template
└── .gitignore        # Excludes .env and local artifacts from git
```

---

## Quick Start

### 1. Prerequisites
- **Node.js 18+** (uses built-in `fetch` and `FormData`)
- A **Sarvam AI API key** from the [Sarvam AI Dashboard](https://dashboard.sarvam.ai/)
- A modern browser (Chrome or Edge recommended for `MediaRecorder` WebM loop export and microphone STT)

### 2. Configure Environment
Copy `.env.example` to `.env` and add your Sarvam AI key:
```bash
cp .env.example .env
```
Edit `.env`:
```env
SARVAM_API_KEY=your_sarvam_api_key_here
PORT=8080
```

### 3. Run the Studio Server
```bash
npm start
```
Then open **http://localhost:8080** in your browser.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `1` – `6` | Select King, Queen, Bishop, Knight, Rook, or Pawn |
| `R` | Toggle between **16:9 Laptop** and **9:16 Mobile** |
| `H` | Toggle **Cinema View** (hides all HUD/UI for clean viewing) |
| `G` | Open / close the in-app **Full Gameplay & Studio Guide** |
| `Esc` | Close the Guide modal |

---

## Full Gameplay & Walkthrough Guide

### Step 1: Launch & Choose Your Screen Mode
1. Start the server (`npm start`) and open **http://localhost:8080** in Chrome or Edge.
2. In the top bar, choose **16:9 Laptop** for widescreen desktop framing or **9:16 Mobile** for vertical phone/Reels/Shorts framing (or press `R`). On mobile screens, the studio automatically defaults to **9:16**.

### Step 2: Inspect the Six Chess Characters
- Select any character in the bottom dock (`King`, `Queen`, `Bishop`, `Knight`, `Rook`, `Pawn`) or press `1`–`6`.
- Watch the 6-second 24fps loop bar at the bottom: each piece performs its signature beat once per loop while the 35mm-equivalent eye-level camera performs a seamless 15° oscillating orbit with subtle handheld drift.
- Click **Cinema View** (or press `H`) to hide all controls for a clean, zero-text, zero-watermark view.

### Step 3: Voice & Speech Interaction (Sarvam AI)
1. **Hear the Piece Speak (TTS):** Click **Narrate (TTS)** to play the active piece's dramatic monologue using Sarvam `bulbul:v3`. Its rim lights pulse in sync with the audio.
2. **Control by Voice (STT):** Click **Speak (STT)**, allow microphone access, speak clearly, and click **Stop & Send**. Sarvam `saaras:v3` transcribes your voice and executes it:
   - *Character switching:* `"Show Queen"`, `"Switch to Knight"`, `"Bishop"`
   - *Viewport switching:* `"Mobile"`, `"9:16"`, `"Laptop"`, `"16:9"`
   - *Actions:* `"Narrate"`, `"Export"`
3. **Ask the Piece Anything:** Speak or type any question in the prompt bar (e.g., *"Why do you tremble the board?"* or *"Who are you afraid of?"*). Sarvam `sarvam-m` generates an in-character reply and `bulbul:v3` speaks it aloud.

### Step 4: Export 6-Second 24fps Video Loops
1. Pick a character (`1`–`6`) and framing (**16:9 Laptop** or **9:16 Mobile**).
2. Click **Export 6s Loop**.
3. The studio resets to `0.00s`, records a clean 6-second 24fps `.webm` stream (`REC 0.0 / 6.0s` badge appears outside the canvas), and automatically downloads `chess-<piece>-16x9-laptop-24fps.webm` or `chess-<piece>-9x16-mobile-24fps.webm`.

