import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:5000';

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Inter:wght@300;400;500&family=Crimson+Pro:ital,wght@0,300;1,300&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --sand:    #f5f0e8;
    --sand2:   #ede6d6;
    --sand3:   #ddd4be;
    --sage:    #7a9e8e;
    --sage2:   #5f8272;
    --sage3:   #b0ccbf;
    --text:    #3d3530;
    --text2:   #7a6e65;
    --text3:   #a89e96;
    --white:   #fefcf8;
    --err:     #b85c47;
  }

  html, body { height: 100%; }

  .shell {
    min-height: 100vh;
    display: flex;
    background: var(--sand);
    font-family: 'Inter', sans-serif;
    color: var(--text);
    position: relative;
    overflow: hidden;
  }

  /* Soft ambient blobs */
  .blob {
    position: fixed;
    border-radius: 50%;
    filter: blur(90px);
    pointer-events: none;
  }
  .blob-1 {
    width: 560px; height: 560px;
    background: radial-gradient(circle, #c8ddd6 0%, transparent 70%);
    top: -150px; left: -130px;
    opacity: 0.5;
    animation: drift1 20s ease-in-out infinite;
  }
  .blob-2 {
    width: 420px; height: 420px;
    background: radial-gradient(circle, #e8d8bc 0%, transparent 70%);
    bottom: -100px; right: -80px;
    opacity: 0.55;
    animation: drift2 24s ease-in-out infinite;
  }
  .blob-3 {
    width: 320px; height: 320px;
    background: radial-gradient(circle, #cfe0da 0%, transparent 70%);
    top: 45%; right: 25%;
    opacity: 0.35;
    animation: drift3 28s ease-in-out infinite;
  }
  @keyframes drift1 {
    0%,100% { transform: translate(0,0) scale(1); }
    33%      { transform: translate(40px, 35px) scale(1.04); }
    66%      { transform: translate(-15px, 50px) scale(0.97); }
  }
  @keyframes drift2 {
    0%,100% { transform: translate(0,0) scale(1); }
    40%      { transform: translate(-30px,-40px) scale(1.06); }
    70%      { transform: translate(18px,-18px) scale(0.96); }
  }
  @keyframes drift3 {
    0%,100% { transform: translate(0,0) scale(1); }
    50%      { transform: translate(-35px, 28px) scale(1.08); }
  }

  /* Left panel */
  .left {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 70px 80px;
    position: relative;
    z-index: 1;
  }

  .brand {
    display: flex; align-items: center; gap: 11px;
    margin-bottom: 80px;
  }
  .brand-icon {
    width: 36px; height: 36px;
    background: var(--sage);
    border-radius: 11px;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px;
  }
  .brand-name {
    font-family: 'Cormorant Garamond', serif;
    font-size: 22px; font-weight: 500;
    color: var(--text); letter-spacing: 0.5px;
  }

  .left-eyebrow {
    font-size: 11px; font-weight: 500;
    letter-spacing: 2.5px; text-transform: uppercase;
    color: var(--sage); margin-bottom: 18px;
  }

  .left-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 60px; font-weight: 300;
    line-height: 1.08; letter-spacing: -0.5px;
    color: var(--text); margin-bottom: 30px;
  }
  .left-title em { font-style: italic; color: var(--sage); }

  .left-quote {
    font-family: 'Crimson Pro', serif;
    font-style: italic; font-size: 17px;
    color: var(--text2); line-height: 1.85;
    max-width: 380px; margin-bottom: 52px;
    border-left: 2px solid var(--sage3);
    padding-left: 18px;
  }

  .pillars { display: flex; gap: 28px; }
  .pillar  { display: flex; align-items: center; gap: 8px; }
  .pillar-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--sage); flex-shrink: 0;
  }
  .pillar-txt { font-size: 12.5px; color: var(--text2); }

  .botanical {
    position: absolute; bottom: 50px; left: 60px;
    font-size: 140px; opacity: 0.06;
    pointer-events: none; user-select: none; line-height: 1;
  }

  /* Divider */
  .div-v {
    width: 1px; flex-shrink: 0;
    background: linear-gradient(to bottom, transparent, var(--sand3) 20%, var(--sand3) 80%, transparent);
    margin: 0; position: relative; z-index: 1;
  }

  /* Right panel */
  .right {
    width: 490px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    padding: 40px 54px; position: relative; z-index: 1;
  }

  .card { width: 100%; max-width: 370px; }

  /* Mode toggle */
  .toggle-row {
    display: flex;
    background: var(--sand2);
    border: 1px solid var(--sand3);
    border-radius: 14px;
    padding: 4px;
    margin-bottom: 34px;
  }
  .tog-btn {
    flex: 1; padding: 10px;
    border: none; border-radius: 10px;
    background: none; cursor: pointer;
    font-family: 'Inter', sans-serif;
    font-size: 13px; font-weight: 400;
    color: var(--text2); transition: all .22s;
  }
  .tog-btn.on {
    background: var(--white); color: var(--text);
    font-weight: 500;
    box-shadow: 0 2px 14px rgba(61,53,48,0.09);
  }

  /* Greeting */
  .greet { margin-bottom: 30px; }
  .greet-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 30px; font-weight: 400;
    color: var(--text); margin-bottom: 7px;
  }
  .greet-sub {
    font-size: 13px; color: var(--text3); line-height: 1.55;
    font-style: italic; font-family: 'Crimson Pro', serif;
  }

  /* Fields */
  .field { margin-bottom: 18px; }
  .field label {
    display: block; font-size: 10.5px; font-weight: 500;
    letter-spacing: 1.3px; text-transform: uppercase;
    color: var(--text2); margin-bottom: 8px;
  }
  .field input {
    width: 100%;
    background: var(--white);
    border: 1.5px solid var(--sand3);
    border-radius: 12px;
    padding: 13px 16px;
    font-family: 'Inter', sans-serif;
    font-size: 14px; color: var(--text);
    outline: none; transition: border .2s, box-shadow .2s;
  }
  .field input::placeholder { color: var(--text3); }
  .field input:focus {
    border-color: var(--sage);
    box-shadow: 0 0 0 3px rgba(122,158,142,0.13);
  }
  .breathe-hint {
    font-size: 11.5px; color: var(--text3);
    margin-top: 7px; padding-left: 2px;
    font-style: italic;
    font-family: 'Crimson Pro', serif;
  }

  /* Button */
  .btn {
    width: 100%; padding: 14px;
    background: var(--sage); border: none; border-radius: 12px;
    color: var(--white);
    font-family: 'Inter', sans-serif;
    font-size: 14px; font-weight: 500;
    cursor: pointer; letter-spacing: 0.3px; margin-top: 8px;
    transition: background .2s, transform .12s, box-shadow .2s;
    box-shadow: 0 4px 22px rgba(122,158,142,0.28);
  }
  .btn:hover  { background: var(--sage2); box-shadow: 0 6px 26px rgba(95,130,114,0.32); }
  .btn:active { transform: scale(.98); }
  .btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  /* Loading dots */
  .dots span {
    display: inline-block;
    width: 5px; height: 5px; border-radius: 50%;
    background: var(--white); margin: 0 2px;
    animation: blink 1.2s ease-in-out infinite;
  }
  .dots span:nth-child(2) { animation-delay: .2s; }
  .dots span:nth-child(3) { animation-delay: .4s; }
  @keyframes blink {
    0%,80%,100% { opacity:.2; transform:scale(.8); }
    40%          { opacity:1;  transform:scale(1.1); }
  }

  /* Alerts */
  .alert {
    border-radius: 11px; padding: 11px 14px;
    font-size: 13px; margin-bottom: 18px;
    display: flex; align-items: flex-start; gap: 9px; line-height: 1.5;
  }
  .a-err { background: rgba(184,92,71,.07);  border: 1px solid rgba(184,92,71,.2);  color: var(--err); }
  .a-ok  { background: rgba(122,158,142,.1); border: 1px solid rgba(122,158,142,.25); color: var(--sage2); }

  /* Footer */
  .footer { text-align: center; margin-top: 24px; font-size: 13px; color: var(--text3); }
  .footer a { color: var(--sage2); text-decoration: none; font-weight: 500; }
  .footer a:hover { text-decoration: underline; }

  /* Breathing ring */
  .breathe-ring {
    width: 44px; height: 44px; border-radius: 50%;
    border: 1.5px solid var(--sage3);
    margin: 28px auto 0; opacity: 0.4;
    animation: breathe 5s ease-in-out infinite;
  }
  @keyframes breathe {
    0%,100% { transform: scale(1);    opacity: 0.25; }
    50%      { transform: scale(1.28); opacity: 0.55; }
  }

  @media (max-width: 768px) {
    .left { display: none; }
    .div-v { display: none; }
    .right { width: 100%; padding: 36px 24px; }
  }
`;

const QUOTES = [
  "You don't have to control your thoughts. You just have to stop letting them control you.",
  "Even the darkest night will end, and the sun will rise.",
  "You are allowed to be both a masterpiece and a work in progress simultaneously.",
  "Rest if you must, but don't you quit.",
];

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode]         = useState('user');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const [quoteIdx]              = useState(() => Math.floor(Math.random() * QUOTES.length));

  const switchMode = (m) => {
    setMode(m); setError(''); setSuccess(''); setEmail(''); setPassword('');
  };

  const handleSubmit = async () => {
    setError(''); setSuccess('');
    if (!email || !password) { setError('Please enter your email and password.'); return; }
    setLoading(true);
    try {
      const endpoint = mode === 'admin'
        ? `${API_BASE}/api/admin/login`
        : `${API_BASE}/api/auth/login`;
      const res  = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        setError(data.message || 'Incorrect email or password. Please try again.');
      } else {
        setSuccess('Welcome back. Taking you to your space…');
        if (mode === 'admin') {
          localStorage.setItem('adminToken', data.token);
          setTimeout(() => navigate('/admin/dashboard'), 900);
        } else {
          localStorage.setItem('userToken', data.token || '');
          setTimeout(() => navigate('/user-dashboard'), 900);
        }
      }
    } catch {
      setError('Cannot reach the server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{css}</style>
      <div className="shell">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />

        {/* Left */}
        <div className="left">
          <div className="brand">
            <div className="brand-icon">🌿</div>
            <span className="brand-name">MindCare</span>
          </div>

          <div className="left-eyebrow">Your Safe Space</div>

          <h1 className="left-title">
            Welcome<br /><em>back.</em>
          </h1>

          <p className="left-quote">"{QUOTES[quoteIdx]}"</p>

          <div className="pillars">
            {['Clarity', 'Calm', 'Care'].map(p => (
              <div className="pillar" key={p}>
                <div className="pillar-dot" />
                <span className="pillar-txt">{p}</span>
              </div>
            ))}
          </div>

          <div className="botanical">🌿</div>
        </div>

        <div className="div-v" />

        {/* Right */}
        <div className="right">
          <div className="card">

            <div className="toggle-row">
              <button className={`tog-btn ${mode==='user'?'on':''}`}  onClick={() => switchMode('user')}>User</button>
              <button className={`tog-btn ${mode==='admin'?'on':''}`} onClick={() => switchMode('admin')}>Admin</button>
            </div>

            <div className="greet">
              <div className="greet-title">
                {mode === 'admin' ? 'Admin Portal' : 'Hello, welcome back'}
              </div>
              <div className="greet-sub">
                {mode === 'admin'
                  ? 'Restricted access. Please sign in to continue.'
                  : 'Take a breath. Sign in whenever you\'re ready.'}
              </div>
            </div>

            {error   && <div className="alert a-err">🌧 {error}</div>}
            {success && <div className="alert a-ok">🌱 {success}</div>}

            <div className="field">
              <label>Email</label>
              <input
                type="email" placeholder="your@email.com"
                value={email} onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key==='Enter' && handleSubmit()}
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key==='Enter' && handleSubmit()}
              />
              <div className="breathe-hint">Take a slow breath, then continue.</div>
            </div>

            <button className="btn" onClick={handleSubmit} disabled={loading}>
              {loading
                ? <span className="dots"><span/><span/><span/></span>
                : mode==='admin' ? 'Sign in as Admin' : 'Continue to your space'}
            </button>

            {mode === 'user' && (
              <div className="footer">
                New here? <a href="/register">Create an account</a>
              </div>
            )}

            <div className="breathe-ring" />
          </div>
        </div>
      </div>
    </>
  );
}
