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
