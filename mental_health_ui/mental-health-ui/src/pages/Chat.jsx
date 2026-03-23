import "../styles/chat.css";
import { useState, useEffect, useRef } from "react";

// ── SINGLE base URL — everything goes through Express ─────────
const API_BASE = "http://localhost:5000";

const EMOTION_EMOJI = {
  sadness: "😔", joy: "😊", anger: "😤",
  fear: "😰", disgust: "😣", surprise: "😲", neutral: "😐",
};

const STRESS_CLASS = {
  "🔴 Critical": "stress-critical",
  "🟠 Elevated": "stress-elevated",
  "🟡 Moderate": "stress-moderate",
  "🟢 Stable":   "stress-stable",
};

function VoiceWave() {
  return (
    <div className="voice-wave">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="voice-bar" style={{ animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  );
}

function BotAvatar() {
  return <div className="bot-avatar">🌿</div>;
}

function Chat() {
  const userId   = localStorage.getItem("userId");
  const userName = localStorage.getItem("userName") || "You";
  const storageKey = userId ? `mindcare_chat_${userId}` : "mindcare_chat_guest";
  
  const sessionRef = useRef(
    localStorage.getItem(`mindcare_session_${userId}`) ||
    `session_${userId}_${Date.now().toString(36)}`
  );

  useEffect(() => {
    if (userId) localStorage.setItem(`mindcare_session_${userId}`, sessionRef.current);
  }, [userId]);

  const [messages,         setMessages]         = useState(() => {
    if (!userId) return [defaultBotMsg()];
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [defaultBotMsg()];
  });
  const [input,            setInput]            = useState("");
  const [isTyping,         setIsTyping]         = useState(false);
  const [loadingHistory,   setLoadingHistory]   = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [currentEmotion,   setCurrentEmotion]   = useState(null);
  const [stressLevel,      setStressLevel]      = useState(null);
  const [isRecording,      setIsRecording]      = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [isVideoCall,      setIsVideoCall]      = useState(false);
  const [videoMinimized,   setVideoMinimized]   = useState(false);

  const recognitionRef   = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef   = useRef([]);
  const videoRef         = useRef(null);
  const streamRef        = useRef(null);
  const bottomRef        = useRef(null);
  const recordingStartRef = useRef(null);
  function defaultBotMsg() {
    return {
      sender: "bot",
      text:   "Hello 🌱 I'm here to listen. How are you feeling today?",
      time:   now(),
    };
  }

  function now() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  // ── Load history from DB ──────────────────────────────────────
  useEffect(() => {
    if (!userId) { setLoadingHistory(false); return; }
    fetch(`${API_BASE}/api/chat/history/${userId}`)
      .then(r => r.json())
      .then(rows => {
        if (Array.isArray(rows) && rows.length > 0) {
          setMessages(rows.map(r => ({
            sender: r.sender,
            text:   r.message,
            time:   new Date(r.created_at).toLocaleTimeString(
                      [], { hour: "2-digit", minute: "2-digit" }
                    ),
          })));
        }
      })
      .catch(console.error)
      .finally(() => setLoadingHistory(false));
  }, [userId]);

  // ── Persist + scroll ──────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(messages));
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Speech recognition ────────────────────────────────────────
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      recognitionRef.current          = new SR();
      recognitionRef.current.lang     = "en-US";
      recognitionRef.current.onresult = e => {
        setInput(e.results[0][0].transcript);
        setIsRecording(false);
      };
      recognitionRef.current.onend = () => setIsRecording(false);
    }
    return () => stopVideo();
  }, []);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isVideoCall]);

  // ── Video helpers ─────────────────────────────────────────────
  const stopVideo = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsVideoCall(false);
  };

  const toggleVideoCall = async () => {
    if (isVideoCall) { stopVideo(); return; }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setIsVideoCall(true);
    } catch { alert("Camera permission denied"); }
  };

  const toggleSpeechToText = () => {
    if (!recognitionRef.current) return;
    if (isRecording) recognitionRef.current.stop();
    else             recognitionRef.current.start();
    setIsRecording(!isRecording);
  };

  // ── Voice recorder → Express /api/voice → Python /voice-analyze
 const toggleVoiceRecorder = async () => {
  if (isVoiceRecording) {
    const duration = Date.now() - recordingStartRef.current;
    if (duration < 1500) {
      alert("Please hold the button and speak for at least 2 seconds");
      return;
    }
    mediaRecorderRef.current?.stop();
    setIsVoiceRecording(false);
    return;
  }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current   = [];

      mediaRecorderRef.current.ondataavailable = e => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url  = URL.createObjectURL(blob);

        // Show voice bubble immediately
        setMessages(p => [...p, {
          sender: "user",
          audio:  url,
          type:   "voice",
          time:   now(),
        }]);
        setIsTyping(true);

        try {
          // ── Send to Express (5000) → Python (8000) ────────
          const formData = new FormData();
          formData.append("audio",      blob, "voice.webm");
          formData.append("session_id", sessionRef.current);
          formData.append("user_id",    userId || "0");

          const res  = await fetch(`${API_BASE}/api/voice`, {
            method: "POST",
            body:   formData,
          });

          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();

          const botText    = data.bot        || "I'm here for you. 💚";
          const transcript = data.transcript || "";

          if (data.emotion || data.vocal_emotion) {
            setCurrentEmotion(data.vocal_emotion || data.emotion);
          }
          if (data.stress_level) setStressLevel(data.stress_level);

          // Show transcript bubble if we got one
          if (transcript) {
            setMessages(p => [...p, {
              sender: "user",
              text:   `🎤 "${transcript}"`,
              type:   "transcript",
              time:   now(),
            }]);
          }

          // Show bot reply
          setMessages(p => [...p, {
            sender: "bot",
            text:   botText,
            time:   now(),
          }]);

          // Show emotion report if available
          if (data.acoustic?.has_indicators || data.vocal_scores) {
            setMessages(p => [...p, {
              sender:       "bot",
              type:         "emotion-report",
              vocal_emotion: data.vocal_emotion,
              vocal_scores:  data.vocal_scores,
              acoustic:      data.acoustic,
              stress_level:  data.stress_level,
              time:          now(),
            }]);
          }

        } catch (err) {
          console.error("[Voice] Error:", err);
          setMessages(p => [...p, {
            sender: "bot",
            text:   "I received your voice message but had trouble processing it. Could you try typing instead? 💚",
            time:   now(),
          }]);
        } finally {
          setIsTyping(false);
        }

        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorderRef.current.start(250);   // collect in 250ms chunks
      recordingStartRef.current = Date.now();
      setIsVoiceRecording(true);
    } catch { alert("Microphone permission denied"); }
  };

  // ── Clear chat ────────────────────────────────────────────────
  const clearChat = async () => {
    if (userId) {
      await fetch(`${API_BASE}/api/chat/history/${userId}`, { method: "DELETE" }).catch(() => {});
    }
    localStorage.removeItem(storageKey);
    const newSession = `session_${userId}_${Date.now().toString(36)}`;
    sessionRef.current = newSession;
    if (userId) localStorage.setItem(`mindcare_session_${userId}`, newSession);
    setMessages([defaultBotMsg()]);
    setCurrentEmotion(null);
    setStressLevel(null);
    setShowClearConfirm(false);
  };

  // ── Send text message ─────────────────────────────────────────
  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isTyping) return;
    if (!userId) { alert("Please log in to chat."); return; }

    setMessages(p => [...p, { sender: "user", text, time: now() }]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id:    parseInt(userId),
          session_id: sessionRef.current,
          message:    text,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data    = await res.json();
      const botText = data.reply || data.bot || "I'm here for you. 💚";

      if (data.emotion)      setCurrentEmotion(data.emotion);
      if (data.stress_level) setStressLevel(data.stress_level);

      setMessages(p => [...p, { sender: "bot", text: botText, time: now() }]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages(p => [...p, {
        sender: "bot",
        text:   "Sorry, I had trouble connecting. Please try again.",
        time:   now(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // ── Render emotion report card ────────────────────────────────
  const renderEmotionReport = (m, i) => (
    <div key={i} className="message bot">
      <BotAvatar />
      <div className="message-content emotion-report-card">
        <div className="report-title">Voice Analysis</div>
        {m.vocal_emotion && (
          <div className="report-row">
            <span className="report-label">Vocal tone</span>
            <span className="report-value">
              {EMOTION_EMOJI[m.vocal_emotion] || "💬"} {m.vocal_emotion}
            </span>
          </div>
        )}
        {m.stress_level && (
          <div className="report-row">
            <span className="report-label">Stress level</span>
            <span className={`stress-badge ${STRESS_CLASS[m.stress_level] || ""}`}>
              {m.stress_level}
            </span>
          </div>
        )}
        {m.acoustic?.has_indicators && (
          <div className="report-signals">
            {m.acoustic.descriptions.map((d, j) => (
              <div key={j} className="signal-item">● {d}</div>
            ))}
          </div>
        )}
        {m.vocal_scores && Object.keys(m.vocal_scores).length > 0 && (
          <div className="score-bars">
            {Object.entries(m.vocal_scores)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(([label, score]) => (
                <div key={label} className="score-row">
                  <span className="score-label">
                    {EMOTION_EMOJI[label] || ""} {label}
                  </span>
                  <div className="score-bar-track">
                    <div
                      className="score-bar-fill"
                      style={{ width: `${(score * 100).toFixed(0)}%` }}
                    />
                  </div>
                  <span className="score-pct">{(score * 100).toFixed(0)}%</span>
                </div>
              ))}
          </div>
        )}
        <span className="msg-time">{m.time}</span>
      </div>
    </div>
  );

  // ── Render single message ─────────────────────────────────────
  const renderMessage = (m, i) => {
    if (m.type === "emotion-report") return renderEmotionReport(m, i);

    const isBot        = m.sender === "bot";
    const isTranscript = m.type   === "transcript";
    const isVoice      = m.type   === "voice";

    return (
      <div key={i} className={`message ${m.sender} ${isTranscript ? "transcript-msg" : ""}`}>
        {isBot && <BotAvatar />}
        <div className="message-content">
          {isVoice && m.audio && (
            <div className="voice-bubble">
              <VoiceWave />
              <audio controls src={m.audio} className="voice-audio" />
            </div>
          )}
          {isTranscript && m.text && (
            <span className="transcript-text">{m.text}</span>
          )}
          {!isVoice && !isTranscript && m.text && (
            <span>{m.text}</span>
          )}
          <span className="msg-time">{m.time}</span>
        </div>
      </div>
    );
  };

  // ── JSX ───────────────────────────────────────────────────────
  return (
    <div className="chat-page">
      <aside className="chat-sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">🌿</span>
          <div>
            <div className="brand-name">MindCare</div>
            <div className="brand-sub">Your wellness space</div>
          </div>
        </div>
        <div className="sidebar-divider" />
        <div className="chat-history-item active">
          {userName ? `${userName}'s Session` : "Current Session"}
        </div>

        {(currentEmotion || stressLevel) && (
          <div className="emotion-panel">
            <div className="emotion-panel-label">Current State</div>
            {currentEmotion && (
              <div className="emotion-badge">
                <div className="emotion-dot" />
                {EMOTION_EMOJI[currentEmotion] || "💬"} {currentEmotion}
              </div>
            )}
            {stressLevel && (
              <div className={`stress-badge ${STRESS_CLASS[stressLevel] || ""}`}>
                {stressLevel}
              </div>
            )}
          </div>
        )}
        {!userId && (
          <div className="guest-warning">⚠️ Not logged in — chats won't be saved</div>
        )}
      </aside>

      <main className="chat-main">
        <header className="chat-header">
          <div className="header-left">
            <BotAvatar />
            <div>
              <h3>MindCare AI</h3>
              <div className="status">● Online</div>
            </div>
          </div>
          <div className="header-actions">
            <button className="media-btn" onClick={toggleVideoCall}>
              {isVideoCall ? "📹 End Call" : "📷 Video Call"}
            </button>
            <button className="media-btn clear-btn" onClick={() => setShowClearConfirm(true)}>
              🗑️ Clear Chat
            </button>
          </div>
        </header>

        {showClearConfirm && (
          <div className="clear-confirm-overlay">
            <div className="clear-confirm-box">
              <p>Clear all chat history?</p>
              <small>This cannot be undone.</small>
              <div className="clear-confirm-actions">
                <button className="confirm-yes" onClick={clearChat}>Yes, clear it</button>
                <button className="confirm-no"  onClick={() => setShowClearConfirm(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {isVideoCall && !videoMinimized && (
          <div className="video-call-container">
            <video ref={videoRef} autoPlay muted playsInline className="video-feed" />
            <div className="video-controls">
              <button onClick={() => setVideoMinimized(true)}>↩️ Back to Chat</button>
              <button onClick={stopVideo}>📵 End Call</button>
            </div>
            <div className="video-overlay">Camera ON</div>
          </div>
        )}
        {videoMinimized && (
          <button className="video-minimized-btn" onClick={() => setVideoMinimized(false)}>
            🔼 Return to Video
          </button>
        )}

        <div className="chat-messages">
          {loadingHistory ? (
            <div className="message bot">
              <BotAvatar />
              <div className="message-content"><span>Loading your chat history…</span></div>
            </div>
          ) : (
            messages.map(renderMessage)
          )}
          {isTyping && (
            <div className="message bot typing-indicator">
              <BotAvatar />
              <div className="message-content">
                <span className="typing-dots"><i /><i /><i /></span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder={userId ? "Share what's on your mind…" : "Log in to chat…"}
            disabled={!userId || isTyping}
          />
          <button
            onClick={toggleSpeechToText}
            title="Speech to text"
            className={isRecording ? "btn-active" : ""}
            disabled={!userId}
          >
            {isRecording ? "⏹️" : "🎤"}
          </button>
          <button
            onClick={toggleVoiceRecorder}
            title="Voice message"
            className={isVoiceRecording ? "btn-active" : ""}
            disabled={!userId}
          >
            {isVoiceRecording ? "⏹️" : "🎙️"}
          </button>
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={!userId || !input.trim() || isTyping}
          >
            Send
          </button>
        </div>
      </main>
    </div>
  );
}

export default Chat;