"""
MindCare AI - Production Backend
FastAPI + Groq (Llama-3.3-70b) + HuggingFace emotion + Whisper voice
"""

# ── SSL fix FIRST (before any network calls) ──────────────────
import ssl
ssl._create_default_https_context = ssl._create_unverified_context

# ── Standard imports ──────────────────────────────────────────
import os
import re
import io
import random
import tempfile

import numpy as np
import librosa
import soundfile as sf

from dotenv import load_dotenv

# ── Load .env BEFORE anything else ────────────────────────────
for _env_path in [
    os.path.join(os.path.dirname(__file__), ".env"),
    os.path.join(os.path.dirname(__file__), "../mental_health_backend/.env"),
    os.path.join(os.path.dirname(__file__), "../backend/.env"),
    ".env",
]:
    if os.path.exists(_env_path):
        load_dotenv(_env_path, override=True)
        print(f"[ENV] Loaded from: {_env_path}")
        break

_GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()
if _GROQ_API_KEY:
    print(f"[ENV] GROQ_API_KEY found: {_GROQ_API_KEY[:8]}...{_GROQ_API_KEY[-4:]}")
else:
    print("[ENV] ⚠️  GROQ_API_KEY not found — fallback mode")

# ── FastAPI imports ────────────────────────────────────────────
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq
from transformers import pipeline
from transformers import pipeline as hf_pipeline

# ── App setup ──────────────────────────────────────────────────
app = FastAPI(title="MindCare AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Groq client ────────────────────────────────────────────────
groq_client = Groq(api_key=_GROQ_API_KEY) if _GROQ_API_KEY else None

# ══════════════════════════════════════════════════════════════
#  MODELS — load all at startup before routes
# ══════════════════════════════════════════════════════════════

# Text emotion model
print("[MODEL] Loading text emotion model...")
emotion_model = pipeline(
    "text-classification",
    model="j-hartmann/emotion-english-distilroberta-base",
    top_k=None,
)
print("[MODEL] Text emotion model ready.")

# Speech emotion model
print("[MODEL] Loading speech emotion model...")
speech_emotion_model = hf_pipeline(
    "audio-classification",
    model="superb/wav2vec2-base-superb-er",
    top_k=None,
)
print("[MODEL] Speech emotion model ready.")

# Whisper transcription model
import whisper
print("[MODEL] Loading Whisper model...")
whisper_model = whisper.load_model("base")
print("[MODEL] Whisper ready.")

# ══════════════════════════════════════════════════════════════
#  SESSION STORE
# ══════════════════════════════════════════════════════════════
sessions: dict = {}
_used_responses: dict = {}

def get_session(sid: str) -> dict:
    if sid not in sessions:
        sessions[sid] = {
            "turn": 0,
            "history": [],
            "emotion_counts": {},
            "emotion_history": [],
        }
    return sessions[sid]

# ══════════════════════════════════════════════════════════════
#  CRISIS DETECTION
# ══════════════════════════════════════════════════════════════
CRISIS_PATTERNS = [
    r"want to (die|kill myself|end (it|my life))",
    r"going to (die|kill myself|hurt myself)",
    r"better off dead",
    r"no (point|reason) (to live|in living)",
    r"can'?t (take it|go on|do this) anymore",
    r"tired of (living|being alive)",
    r"wish I (was|were) dead",
    r"(want to|going to|thinking about) (cut|hurt|harm) myself",
    r"no hope left",
    r"ending (it|everything|my life)",
    r"\bsuicid(e|al)\b",
    r"\bself[\s\-]?harm\b",
]

def is_crisis(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in CRISIS_PATTERNS)

# ══════════════════════════════════════════════════════════════
#  EMOTION DETECTION — returns (emotion, confidence, all_scores)
# ══════════════════════════════════════════════════════════════
def detect_emotion(text: str):
    results = emotion_model(text[:512])[0]
    mapping = {
        "sadness": "sadness", "joy": "joy", "anger": "anger",
        "fear": "fear", "surprise": "surprise",
        "disgust": "disgust", "neutral": "neutral",
    }
    scores = {
        mapping.get(r["label"].lower(), "neutral"): round(r["score"], 4)
        for r in results
    }
    top = max(scores, key=scores.__getitem__)
    conf = scores[top]
    if conf < 0.40:
        return "neutral", conf, scores
    return top, conf, scores

# ══════════════════════════════════════════════════════════════
#  INTENT CLASSIFICATION
# ══════════════════════════════════════════════════════════════
def classify_intent(message: str, emotion: str, history: list) -> str:
    m = message.lower().strip()

    if is_crisis(message):
        return "crisis"

    # ── Emotion checked BEFORE casual signals ─────────────────
    if emotion in ("sadness", "fear", "anger", "disgust"):
        positive_signals = [
            "promotion","got the job","passed","graduated","got accepted",
            "aced","nailed it","won","great news","good news","so happy",
            "amazing day","fantastic","best day","celebrated","birthday",
            "engaged","new job","raise","bonus","finally did it","achieved",
        ]
        if not any(s in m for s in positive_signals):
            return "empathetic"

    casual_signals = [
        "haha","lol","lmao","lmfao","hehe","bruh","omg","ngl","tbh","smh",
        "idk","nm","nvm","wtf","oof","ugh","meh","yikes","mood",
        "hey","hi","hello","sup","yo","wassup",
        "how r u","how are you","how u","how you","hru",
        "what's up","nothing much","just chilling","bored","k","ok","okay",
        "just saying","random","anyway","btw","nevermind","forget it",
        "funny","cool","nice","wow","oh","hmm","lmk","fyi","imo",
    ]
    if any(s in m for s in casual_signals):
        return "casual"

    if len(m.split()) <= 3 and emotion in ("neutral", "joy", "surprise"):
        return "casual"

    positive_signals = [
        "promotion","got the job","passed","graduated","got accepted","got in",
        "aced","nailed it","won","great news","good news","excited","so happy",
        "amazing day","fantastic","best day","celebrated","birthday","engaged",
        "new job","raise","bonus","finally did it","achieved","accomplished",
    ]
    if any(s in m for s in positive_signals) or emotion == "joy":
        return "celebratory"

    info_signals = [
        "how do i","how to","what is","what are","can you","tell me","explain",
        "tips","advice","suggest","recommend","resources","technique","strategy",
        "what should","help me with","give me","steps","ways to","how can i",
    ]
    if any(s in m for s in info_signals):
        return "informational"

    if len(history) >= 4:
        recent = " ".join(
            h["content"] for h in history[-6:] if h["role"] == "user"
        ).lower()
        heavy_words = [
            "sad","hurt","pain","cry","alone","lost","broke","anxi",
            "scared","angry","numb","empty","hopeless","depressed",
            "miss","grief","stress","furious","overwhelm",
        ]
        if sum(1 for w in heavy_words if w in recent) >= 2:
            return "empathetic"

    return "casual"

# ══════════════════════════════════════════════════════════════
#  SYSTEM PROMPT
# ══════════════════════════════════════════════════════════════
def build_system_prompt(emotion: str, intent: str, turn: int, emotion_history: list) -> str:
    if len(emotion_history) >= 3:
        dominant = max(set(emotion_history[-5:]), key=emotion_history[-5:].count)
        emotion_note = f"The user has mostly been expressing '{dominant}' in this conversation."
    else:
        emotion_note = ""

    # Anti-repetition: last 3 bot replies
    base = f"""You are MindCare AI, a compassionate mental health support companion.

PERSONALITY:
- Warm, real, human — like a supportive friend who genuinely cares
- Adapt tone: casual when light, empathetic when hurting, practical when they want advice
- Never sound like a therapist reading from a script
- Never use bullet points or lists
- Never start with "I understand", "I'm sorry to hear that", or "That must be"
- Keep responses to 2-4 sentences max unless user is sharing a lot
- Never repeat the same phrase twice in a conversation
- Use natural language, contractions, casual expressions
- Ask only ONE question per response

CURRENT CONTEXT:
- Detected emotion: {emotion}
- Conversation mode: {intent}
- Turn: {turn}
- {emotion_note}
"""

    if intent == "crisis":
        return base + """
CRISIS MODE:
- Acknowledge their pain warmly in one sentence
- Ask "Are you safe right now?"
- Include: 988 Suicide & Crisis Lifeline (call/text 988) and Crisis Text Line (text HOME to 741741)
- Do NOT be clinical or preachy
"""

    if intent == "empathetic":
        if turn <= 3:
            stage = "Early — make them feel heard. Validate genuinely, ask one gentle question."
        elif turn <= 7:
            stage = "Mid — go deeper. Reflect what you've heard and explore underlying feelings."
        else:
            stage = "Long — check in overall. Ask what kind of support would help most."
        return base + f"""
EMPATHETIC MODE:
- Respond like a caring friend, not a therapist
- Validate naturally — never say "your feelings are valid" literally
- Never give advice unless asked
- {stage}
"""

    if intent == "informational":
        return base + """
INFORMATIONAL MODE:
- Be direct, warm, give real actionable suggestions
- Keep empathy present but don't over-validate
- End with a question about their specific situation
"""

    if intent == "celebratory":
        return base + """
CELEBRATORY MODE:
- React like an excited friend — "Oh wow!", "That's HUGE!", "No way, congrats!"
- Ask ONE follow-up question about the good news itself
- ZERO therapy language — do NOT pivot to stress or mental wellbeing
"""

    return base + """
CASUAL MODE:
- Light, friendly, maybe playful
- Talk like texting a good friend
- Zero therapy language, keep it short
"""

# ══════════════════════════════════════════════════════════════
#  GROQ CALL
# ══════════════════════════════════════════════════════════════
def call_groq(system_prompt: str, history: list, user_message: str):
    if groq_client is None:
        print("[Groq] ❌ Client not initialized — GROQ_API_KEY missing")
        return None

    messages = [
        {"role": h["role"], "content": h["content"]}
        for h in history[-16:]
    ]
    messages.append({"role": "user", "content": user_message})

    try:
        print(f"[Groq] Calling API...")
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "system", "content": system_prompt}] + messages,
            max_tokens=250,
            temperature=0.85,
            top_p=0.9,
        )
        reply = response.choices[0].message.content.strip()
        print(f"[Groq] ✅ Success — {len(reply)} chars")
        return reply
    except Exception as e:
        print(f"[Groq] ❌ Error: {e}")
        return None

# ══════════════════════════════════════════════════════════════
#  FALLBACK POOLS
# ══════════════════════════════════════════════════════════════
FALLBACK = {
    "crisis": ["Hey — I hear you, and I'm really glad you reached out right now. What you're feeling sounds incredibly painful, and you deserve real support. Please reach out to the 988 Suicide & Crisis Lifeline (call or text 988, free 24/7) or text HOME to 741741. Are you safe right now?"],
    "casual_greeting": [
        "Hey! What's going on?", "Hey 👋 How's your day going?", "Hiiii, what's on your mind?",
        "Hey! Good to hear from you 😊", "What's good with you?", "Oh hey! What's up?",
    ],
    "casual_how_are_you": [
        "I'm good, thanks! More importantly — how are YOU doing?",
        "Pretty good! What about you, what's been going on?",
        "All good on my end! What's been up with you lately?",
        "Good good! What's been happening with you?",
    ],
    "casual_idk": [
        "Haha fair — idk is sometimes the most honest answer. Anything on your mind even if you can't name it?",
        "lol same honestly 😅 What made you open this chat though?",
        "That's valid. Is it more of a general vibe or is something specific going on?",
        "Honestly sometimes that's just where we're at. What's your mood today?",
    ],
    "casual_general": [
        "Ooh, go on 👀", "Wait, really? What happened?", "Haha I like that. What else is going on?",
        "I'm listening 😄 Keep going.", "That's lowkey relatable ngl. What's the full story?",
        "Oh wow, okay. And then what?", "No way! Tell me more.", "I'm invested now 😄 What happened?",
    ],
    "empathetic_sadness": [
        "That sounds really heavy. What's been going on?",
        "Ugh, that's rough — I'm here. What happened?",
        "It sounds like you've been carrying a lot. What's been the hardest part?",
        "That's genuinely painful. What does this feel like for you day to day?",
        "Sometimes things just hurt and there's no shortcut through it. What happened?",
        "That sounds like a lot to sit with. Is this something recent or has it been building?",
    ],
    "empathetic_anger": [
        "Ugh, that's genuinely infuriating — what happened?",
        "Yeah I'd be frustrated too honestly. What's going on?",
        "That would make anyone angry. What set this off?",
        "I totally get why you'd feel that way. What did they do?",
        "That's a completely fair reaction. What's been building up?",
    ],
    "empathetic_fear": [
        "That sounds really scary to sit with. What's worrying you most?",
        "That kind of fear is exhausting to carry. What's going on?",
        "You're not alone in this. What's making you feel this way?",
        "I hear you. What's the thing you're most scared might happen?",
    ],
    "empathetic_general": [
        "I'm listening. What's been going on?", "That sounds like a lot. Tell me more.",
        "I'm here — what's on your mind?", "What's been weighing on you lately?",
    ],
    "empathetic_followup": [
        "How are you feeling right now as you talk about this?",
        "That makes sense. What happened after that?",
        "What's the hardest part of all this for you?",
        "What do you think you need most right now?",
        "Is there anyone in your life who knows what you're going through?",
        "Would it help more to just vent, or to think through what to do next?",
        "How have you been coping with all of this?",
    ],
    "celebratory": [
        "No way, that's amazing!! Congrats!! 🎉 How long have you been working toward this?",
        "WAIT that's so exciting!! 🥳 How are you celebrating?",
        "Oh wow, that's HUGE!! Congrats!! How do you feel right now?",
        "That's incredible news!! 🎊 What happens next for you?",
        "Okay YES!! That's so exciting!! 🎉 Tell me everything!",
    ],
    "informational": [
        "Happy to help — can you tell me a bit more about your situation so I can give you something actually useful?",
        "For anxiety in the moment: box breathing works fast — 4 counts in, hold 4, out 4, repeat. What's been triggering it?",
        "A few things that genuinely help: consistent sleep time, even 10 mins of movement, and writing out worries before bed. Which feels most doable?",
        "What's the main thing you're looking for — something to help right now, or more of a long-term strategy?",
    ],
}

def pick(sid: str, pool: list) -> str:
    used = _used_responses.setdefault(sid, [])
    unused = [r for r in pool if r not in used]
    if not unused:
        unused = pool[:]
    choice = random.choice(unused)
    used.append(choice)
    if len(used) > 30:
        used.pop(0)
    return choice

def get_fallback(sid: str, intent: str, emotion: str, turn: int) -> str:
    if intent == "crisis":        return FALLBACK["crisis"][0]
    if intent == "celebratory":   return pick(sid, FALLBACK["celebratory"])
    if intent == "informational": return pick(sid, FALLBACK["informational"])
    if intent == "empathetic":
        if turn > 4 and turn % 3 == 0:
            return pick(sid, FALLBACK["empathetic_followup"])
        key = {
            "sadness": "empathetic_sadness",
            "anger":   "empathetic_anger",
            "fear":    "empathetic_fear",
        }.get(emotion, "empathetic_general")
        return pick(sid, FALLBACK[key])
    return pick(sid, FALLBACK["casual_general"])

# ══════════════════════════════════════════════════════════════
#  ACOUSTIC FEATURE EXTRACTION
# ══════════════════════════════════════════════════════════════
def extract_acoustic_features(audio_path: str) -> dict:
    y, sr = librosa.load(audio_path, sr=16000)

    f0, voiced_flag, _ = librosa.pyin(
        y, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C7")
    )
    f0_clean       = f0[voiced_flag] if voiced_flag is not None else np.array([])
    pitch_variance = float(np.var(f0_clean))  if len(f0_clean) > 0 else 0.0
    pitch_mean     = float(np.mean(f0_clean)) if len(f0_clean) > 0 else 0.0

    rms         = librosa.feature.rms(y=y)[0]
    energy_mean = float(np.mean(rms))
    energy_var  = float(np.var(rms))

    zcr      = librosa.feature.zero_crossing_rate(y)[0]
    zcr_mean = float(np.mean(zcr))

    silent_frames = np.sum(rms < 0.01)
    pause_ratio   = float(silent_frames / len(rms)) if len(rms) > 0 else 0.0

    mfcc      = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc_mean = float(np.mean(mfcc))

    return {
        "pitch_variance":  round(pitch_variance, 2),
        "pitch_mean_hz":   round(pitch_mean, 2),
        "energy_mean":     round(energy_mean, 4),
        "energy_variance": round(energy_var, 6),
        "zcr_mean":        round(zcr_mean, 4),
        "pause_ratio":     round(pause_ratio, 3),
        "mfcc_mean":       round(mfcc_mean, 2),
    }

def interpret_acoustic_features(features: dict) -> dict:
    signals  = []
    severity = "normal"

    if features["energy_mean"] < 0.02 and features["pitch_variance"] < 500:
        signals.append("flat_affect")
        severity = "moderate"
    if features["energy_mean"] > 0.08 and features["pitch_variance"] > 3000:
        signals.append("agitated")
        severity = "elevated"
    if features["pause_ratio"] > 0.55:
        signals.append("hesitant_speech")
        if severity == "normal": severity = "mild"
    if features["zcr_mean"] > 0.12:
        signals.append("rapid_speech")
        if severity == "normal": severity = "mild"
    if features["energy_mean"] > 0 and \
       (features["energy_variance"] / (features["energy_mean"] ** 2)) > 2.0:
        signals.append("voice_tremor")
        severity = "elevated"

    labels = {
        "flat_affect":     "Flat/monotone tone detected",
        "agitated":        "Agitated or stressed vocal pattern",
        "hesitant_speech": "Frequent pausing or hesitation",
        "rapid_speech":    "Faster-than-normal speech rate",
        "voice_tremor":    "Voice tremor or instability",
    }
    return {
        "signals":        signals,
        "severity":       severity,
        "descriptions":   [labels[s] for s in signals],
        "has_indicators": len(signals) > 0,
    }

# ══════════════════════════════════════════════════════════════
#  ROUTES
# ══════════════════════════════════════════════════════════════

# ── Text chat ─────────────────────────────────────────────────
class Message(BaseModel):
    session_id: str
    message: str

@app.post("/chat")
def chat(data: Message):
    sid = data.session_id
    msg = data.message.strip()

    s = get_session(sid)
    s["turn"] += 1

    emotion, confidence, all_scores = detect_emotion(msg)
    s["emotion_counts"][emotion] = s["emotion_counts"].get(emotion, 0) + 1
    s["emotion_history"].append(emotion)

    intent = classify_intent(msg, emotion, s["history"])

    m = msg.lower().strip()
    quick_reply = None
    if intent == "casual":
        if any(w in m for w in ["hey","hi","hello","sup","yo"]) and len(m.split()) <= 3:
            quick_reply = pick(sid, FALLBACK["casual_greeting"])
        elif any(p in m for p in ["how r u","how are you","how u doing","how you doing","hru","how are u"]):
            quick_reply = pick(sid, FALLBACK["casual_how_are_you"])
        elif m in ["idk","idc","dunno","no idea","not sure","nothing","nm","nvm",
                   "nevermind","k","ok","okay","meh","hmm","hm"]:
            quick_reply = pick(sid, FALLBACK["casual_idk"])

    if quick_reply:
        reply = quick_reply
    else:
        system_prompt = build_system_prompt(emotion, intent, s["turn"], s["emotion_history"])
        reply = call_groq(system_prompt, s["history"], msg) \
                or get_fallback(sid, intent, emotion, s["turn"])

    s["history"].append({"role": "user",      "content": msg})
    s["history"].append({"role": "assistant",  "content": reply})
    if len(s["history"]) > 40:
        s["history"] = s["history"][-40:]

    stress = "🟢 Stable"
    if intent == "crisis":                                              stress = "🔴 Critical"
    elif intent == "celebratory":                                       stress = "🟢 Stable"
    elif emotion in ("sadness","fear","anger") and confidence > 0.7:   stress = "🟠 Elevated"
    elif emotion in ("sadness","fear","anger","disgust"):               stress = "🟡 Moderate"

    return {
        "session_id":   sid,
        "bot":          reply,
        "emotion":      emotion,
        "confidence":   confidence,
        "all_scores":   all_scores,
        "stress_level": stress,
        "intent":       intent,
        "turn":         s["turn"],
    }

# ── Voice analysis ────────────────────────────────────────────
@app.post("/voice-analyze")
async def voice_analyze(
    file:       UploadFile = File(...),
    session_id: str        = Form(default=""),
    user_id:    str        = Form(default="0"),
):
    suffix = ".webm"
    if file.filename:
        ext    = file.filename.rsplit(".", 1)[-1].lower()
        suffix = f".{ext}" if ext in ("wav","mp3","webm","ogg","m4a") else ".webm"

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    wav_path = tmp_path.replace(suffix, ".wav")
    try:
        y, sr = librosa.load(tmp_path, sr=16000, mono=True)
        sf.write(wav_path, y, sr)
    except Exception as e:
        print(f"[Voice] Audio conversion error: {e}")
        return {"error": "Could not process audio", "detail": str(e)}

    results = {}

    # 1. Whisper transcription
    try:
        wresult              = whisper_model.transcribe(wav_path, language="en")
        results["transcript"] = wresult.get("text", "").strip()
        print(f"[Voice] Transcript: {results['transcript'][:80]}")
    except Exception as e:
        print(f"[Voice] Whisper error: {e}")
        results["transcript"] = ""

    # 2. Speech emotion from vocal tone
    try:
        raw                          = speech_emotion_model(wav_path)
        vocal_scores                 = {r["label"].lower(): round(r["score"], 4) for r in raw[0]}
        top_vocal                    = max(vocal_scores, key=vocal_scores.__getitem__)
        results["vocal_emotion"]        = top_vocal
        results["vocal_emotion_scores"] = vocal_scores
        print(f"[Voice] Vocal emotion: {top_vocal}")
    except Exception as e:
        print(f"[Voice] Emotion model error: {e}")
        results["vocal_emotion"]        = "neutral"
        results["vocal_emotion_scores"] = {}

    # 3. Acoustic features
    try:
        features                 = extract_acoustic_features(wav_path)
        acoustic_interp          = interpret_acoustic_features(features)
        results["acoustic_features"] = features
        results["acoustic_signals"]  = acoustic_interp
        print(f"[Voice] Acoustic signals: {acoustic_interp['signals']}")
    except Exception as e:
        print(f"[Voice] Acoustic error: {e}")
        results["acoustic_signals"] = {
            "signals": [], "severity": "normal",
            "descriptions": [], "has_indicators": False,
        }

    # 4. Feed transcript into Groq chat pipeline
    chat_reply   = None
    text_emotion = None
    stress_level = "🟢 Stable"
    intent       = "casual"

    if results["transcript"] and session_id:
        s = get_session(session_id)
        s["turn"] += 1

        vocal_ctx = ""
        if results["vocal_emotion"] not in ("neutral", ""):
            vocal_ctx = f" [Vocal tone: {results['vocal_emotion']}]"
        if results["acoustic_signals"]["has_indicators"]:
            descs      = ", ".join(results["acoustic_signals"]["descriptions"])
            vocal_ctx += f" [Acoustic: {descs}]"

        enriched = results["transcript"] + vocal_ctx

        text_emotion, confidence, _ = detect_emotion(results["transcript"])
        s["emotion_counts"][text_emotion] = s["emotion_counts"].get(text_emotion, 0) + 1
        s["emotion_history"].append(text_emotion)

        intent        = classify_intent(results["transcript"], text_emotion, s["history"])
        system_prompt = build_system_prompt(text_emotion, intent, s["turn"], s["emotion_history"])
        chat_reply    = call_groq(system_prompt, s["history"], enriched) \
                        or get_fallback(session_id, intent, text_emotion, s["turn"])

        s["history"].append({"role": "user",      "content": results["transcript"]})
        s["history"].append({"role": "assistant",  "content": chat_reply})
        if len(s["history"]) > 40:
            s["history"] = s["history"][-40:]

        vocal_sev = results["acoustic_signals"]["severity"]
        if intent == "crisis":                                              stress_level = "🔴 Critical"
        elif vocal_sev == "elevated":                                       stress_level = "🟠 Elevated"
        elif vocal_sev in ("moderate","mild") or \
             text_emotion in ("sadness","fear","anger"):                    stress_level = "🟡 Moderate"

    # Cleanup
    for p in [tmp_path, wav_path]:
        try: os.remove(p)
        except: pass

    return {
        "session_id":    session_id,
        "transcript":    results.get("transcript", ""),
        "vocal_emotion": results.get("vocal_emotion", "neutral"),
        "vocal_scores":  results.get("vocal_emotion_scores", {}),
        "acoustic":      results.get("acoustic_signals", {}),
        "text_emotion":  text_emotion,
        "stress_level":  stress_level,
        "intent":        intent,
        "bot":           chat_reply,
    }

# ── Other endpoints ───────────────────────────────────────────
@app.get("/conversation/{session_id}")
def get_conversation(session_id: str):
    return sessions.get(session_id, {"history": [], "turn": 0})

@app.delete("/conversation/{session_id}")
def clear_conversation(session_id: str):
    sessions.pop(session_id, None)
    _used_responses.pop(session_id, None)
    return {"message": "Cleared"}

@app.get("/crisis-resources")
def crisis_resources():
    return {"hotlines": [
        "988 Suicide & Crisis Lifeline: call/text 988 (free, 24/7)",
        "Crisis Text Line: text HOME to 741741",
    ]}

@app.get("/")
def health():
    status = "Llama-3.3-70b via Groq ✅" if groq_client else "⚠️ Fallback — GROQ_API_KEY missing"
    return {"status": "MindCare AI running", "model": status, "active_sessions": len(sessions)}

@app.get("/stats")
def stats():
    dist: dict = {}
    for s in sessions.values():
        for e, c in s.get("emotion_counts", {}).items():
            dist[e] = dist.get(e, 0) + c
    return {
        "total_sessions":       len(sessions),
        "total_messages":       sum(s["turn"] for s in sessions.values()),
        "emotion_distribution": dist,
    }