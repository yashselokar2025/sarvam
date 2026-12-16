/**
 * Sarvam AI Speech Pipeline:
 * - Speech-to-Text (Saaras) via /api/stt
 * - Text-to-Speech (Bulbul) via /api/tts
 * - In-character Dialogue (Sarvam-M) via /api/chat
 */

export const VOICE_PROFILES = {
  king: {
    speaker: 'shubh',
    pace: 0.88,
    monologue:
      'I am the King. When I raise my hand, even marble remembers its weight, and the board itself trembles.',
  },
  queen: {
    speaker: 'priya',
    pace: 0.96,
    monologue:
      'I am the Queen. Every angle of this board belongs to me. Watch the light sharpen when I turn my gaze.',
  },
  bishop: {
    speaker: 'rahul',
    pace: 0.9,
    monologue:
      'Devoted and unseen, I glide across the diagonals without a single footstep.',
  },
  knight: {
    speaker: 'amit',
    pace: 1.08,
    monologue:
      'Impatient! Restless! Two strikes upon the stone, and I lunge into the fray!',
  },
  rook: {
    speaker: 'dev',
    pace: 0.85,
    monologue:
      'Unmoved. Silent. My bastion turns once, locks into stone, and nothing passes.',
  },
  pawn: {
    speaker: 'neha',
    pace: 1.04,
    monologue:
      'Left, right—the shadows are tall out here. Still, I square my shoulders and step forward.',
  },
};

export class SarvamSpeechPipeline {
  constructor({ onStatus, onTranscript, onReply, onSpeakingChange, onCommand }) {
    this.onStatus = onStatus || (() => {});
    this.onTranscript = onTranscript || (() => {});
    this.onReply = onReply || (() => {});
    this.onSpeakingChange = onSpeakingChange || (() => {});
    this.onCommand = onCommand || (() => {});

    this.customKey = '';
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecordingMic = false;
    this.currentAudio = null;
  }

  setApiKey(key) {
    this.customKey = (key || '').trim();
  }

  _headers(extra = {}) {
    const h = { ...extra };
    if (this.customKey) h['x-sarvam-key'] = this.customKey;
    return h;
  }

  stopSpeaking() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    this.onSpeakingChange(false);
  }

  /**
   * Synthesize speech via Sarvam TTS (/api/tts) and play it.
   */
  async speak(text, charKey = 'king') {
    const profile = VOICE_PROFILES[charKey] || VOICE_PROFILES.king;
    this.stopSpeaking();
    this.onStatus(`Synthesizing ${charKey} voice...`);
    this.onReply(text);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: this._headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          text: text.slice(0, 1200),
          target_language_code: 'en-IN',
          model: 'bulbul:v3',
          speaker: profile.speaker,
          pace: profile.pace,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || data.detail || data.error || `HTTP ${res.status}`);
      }

      const b64 = data.audios?.[0];
      if (!b64) throw new Error('No audio returned from Sarvam TTS.');

      const audio = new Audio(`data:audio/wav;base64,${b64}`);
      this.currentAudio = audio;
      this.onSpeakingChange(true);
      this.onStatus(`Speaking (${charKey})`);

      audio.onended = () => {
        this.onSpeakingChange(false);
        this.onStatus('Ready');
      };
      audio.onerror = () => {
        this.onSpeakingChange(false);
        this.onStatus('Audio playback error');
      };

      await audio.play();
    } catch (err) {
      this.onSpeakingChange(false);
      this.onStatus(`TTS error: ${err.message}`);
    }
  }

  /**
   * Toggle microphone recording for Sarvam STT (/api/stt).
   */
  async toggleMic(activeCharKey) {
    if (this.isRecordingMic) {
      this.mediaRecorder?.stop();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      this.audioChunks = [];
      this.mediaRecorder = new MediaRecorder(stream, { mimeType });

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.audioChunks.push(e.data);
      };

      this.mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        this.isRecordingMic = false;
        const blob = new Blob(this.audioChunks, { type: mimeType });
        await this._transcribeAndAct(blob, activeCharKey);
      };

      this.mediaRecorder.start();
      this.isRecordingMic = true;
      this.onStatus('Listening... click Mic again to send');
    } catch (err) {
      this.isRecordingMic = false;
      this.onStatus(`Mic denied: ${err.message}`);
    }
  }

  async _transcribeAndAct(audioBlob, activeCharKey) {
    this.onStatus('Transcribing via Sarvam STT...');

    try {
      const form = new FormData();
      form.append('file', audioBlob, 'voice.webm');
      form.append('model', 'saaras:v3');
      form.append('mode', 'transcribe');

      const res = await fetch('/api/stt', {
        method: 'POST',
        headers: this._headers(),
        body: form,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || data.detail || data.error || `HTTP ${res.status}`);
      }

      const transcript = (data.transcript || '').trim();
      if (!transcript) {
        this.onStatus('No speech detected.');
        return;
      }

      this.onTranscript(transcript);
      await this.handleTextInput(transcript, activeCharKey);
    } catch (err) {
      this.onStatus(`STT error: ${err.message}`);
    }
  }

  /**
   * Routes either voice transcripts or typed prompts to studio commands or character chat + TTS.
   */
  async handleTextInput(text, activeCharKey) {
    const lower = text.toLowerCase();

    // Direct studio commands
    for (const piece of ['king', 'queen', 'bishop', 'knight', 'rook', 'pawn']) {
      if (lower.includes(piece) && (lower.includes('show') || lower.includes('select') || lower.includes('switch') || lower.trim() === piece)) {
        this.onCommand({ type: 'select', value: piece });
        await this.speak(VOICE_PROFILES[piece].monologue, piece);
        return;
      }
    }

    if (lower.includes('mobile') || lower.includes('portrait') || lower.includes('9:16')) {
      this.onCommand({ type: 'ratio', value: '9:16' });
      await this.speak('Switching stage to nine by sixteen mobile framing.', activeCharKey);
      return;
    }

    if (lower.includes('laptop') || lower.includes('desktop') || lower.includes('landscape') || lower.includes('16:9')) {
      this.onCommand({ type: 'ratio', value: '16:9' });
      await this.speak('Switching stage to sixteen by nine laptop framing.', activeCharKey);
      return;
    }

    if (lower.includes('export') || lower.includes('record') || lower.includes('download')) {
      this.onCommand({ type: 'export' });
      return;
    }

    if (lower.includes('speak') || lower.includes('introduce') || lower.includes('monologue')) {
      await this.speak(VOICE_PROFILES[activeCharKey].monologue, activeCharKey);
      return;
    }

    // Otherwise, ask the active chess character via Sarvam Chat and speak the reply!
    this.onStatus(`Asking ${activeCharKey}...`);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: this._headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          model: 'sarvam-m',
          temperature: 0.7,
          max_tokens: 90,
          messages: [
            {
              role: 'system',
              content: `You are the sculptural ${activeCharKey.toUpperCase()} on a dark obsidian-and-brass chessboard. Reply in 1-2 short, dramatic, family-friendly sentences matching your personality. No markdown.`,
            },
            { role: 'user', content: text },
          ],
        }),
      });

      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content?.trim();
      if (reply) {
        await this.speak(reply, activeCharKey);
      } else {
        await this.speak(VOICE_PROFILES[activeCharKey].monologue, activeCharKey);
      }
    } catch {
      await this.speak(VOICE_PROFILES[activeCharKey].monologue, activeCharKey);
    }
  }
}
