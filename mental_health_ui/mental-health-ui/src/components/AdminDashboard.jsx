import React, { useState, useEffect } from 'react';

const API_BASE = 'http://localhost:5000'; // Backend port

const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg:        #0a0d14;
    --surface:   #111622;
    --surface2:  #171e2e;
    --border:    rgba(99,120,180,0.15);
    --accent:    #4f8ef7;
    --accent2:   #7c5cfc;
    --green:     #38e8a0;
    --amber:     #ffb740;
    --red:       #ff5c6a;
    --text:      #e8eaf6;
    --muted:     #6b7a99;
    --card-glow: 0 0 0 1px var(--border), 0 8px 40px rgba(79,142,247,0.06);
  }
  body { background: var(--bg); color: var(--text); font-family: 'DM Sans', sans-serif; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: var(--bg); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 9px; }
  .dash-shell { display: flex; min-height: 100vh; }
  .sidebar {
    width: 230px; min-height: 100vh; background: var(--surface);
    border-right: 1px solid var(--border); display: flex; flex-direction: column;
    position: sticky; top: 0; height: 100vh; overflow-y: auto; flex-shrink: 0;
  }
  .sidebar-logo {
    padding: 28px 22px 20px; font-family: 'Syne', sans-serif; font-weight: 800;
    font-size: 17px; color: var(--accent); letter-spacing: -0.3px;
    border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 10px;
  }
  .logo-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); box-shadow: 0 0 8px var(--green); }
  .nav-section-label {
    font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 1.6px;
    color: var(--muted); text-transform: uppercase; padding: 18px 22px 6px;
  }
  .nav-btn {
    display: flex; align-items: center; gap: 11px; padding: 10px 22px;
    background: none; border: none; color: var(--muted);
    font-family: 'DM Sans', sans-serif; font-size: 13.5px; font-weight: 500;
    cursor: pointer; transition: all .18s; width: 100%; text-align: left;
    border-left: 2px solid transparent;
  }
  .nav-btn:hover { color: var(--text); background: var(--surface2); }
  .nav-btn.active { color: var(--accent); background: rgba(79,142,247,0.08); border-left-color: var(--accent); }
  .nav-icon { font-size: 15px; width: 20px; text-align: center; }
  .nav-badge {
    margin-left: auto; font-family: 'DM Mono', monospace; font-size: 10px;
    background: rgba(255,92,106,0.18); color: var(--red); padding: 1px 6px; border-radius: 20px;
  }
  .sidebar-footer { margin-top: auto; padding: 16px 22px; border-top: 1px solid var(--border); }
  .logout-btn {
    display: flex; align-items: center; gap: 10px; background: none; border: none;
    color: var(--red); font-family: 'DM Sans', sans-serif; font-size: 13px;
    cursor: pointer; padding: 8px 0; opacity: .8; transition: opacity .18s;
  }
  .logout-btn:hover { opacity: 1; }
  .main { flex: 1; overflow-x: hidden; display: flex; flex-direction: column; }
  .topbar {
    padding: 18px 32px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    background: var(--surface); position: sticky; top: 0; z-index: 10;
  }
  .topbar-title { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 700; }
  .topbar-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .refresh-btn {
    background: var(--surface2); border: 1px solid var(--border); color: var(--text);
    padding: 7px 14px; border-radius: 8px; font-size: 12px; cursor: pointer;
    transition: all .18s; font-family: 'DM Sans';
  }
  .refresh-btn:hover { border-color: var(--accent); color: var(--accent); }
  .page-content { padding: 28px 32px; flex: 1; }
  .stat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 16px; margin-bottom: 28px; }
  .stat-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
    padding: 20px; box-shadow: var(--card-glow); position: relative; overflow: hidden; transition: transform .18s;
  }
  .stat-card:hover { transform: translateY(-2px); }
  .stat-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; }
  .stat-card.blue::before   { background: linear-gradient(90deg,var(--accent),var(--accent2)); }
  .stat-card.green::before  { background: var(--green); }
  .stat-card.amber::before  { background: var(--amber); }
  .stat-card.red::before    { background: var(--red); }
  .stat-card.purple::before { background: var(--accent2); }
  .stat-icon { font-size: 22px; margin-bottom: 12px; }
  .stat-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .8px; font-family: 'DM Mono', monospace; }
  .stat-value { font-family: 'Syne', sans-serif; font-size: 30px; font-weight: 800; margin: 4px 0 0; }
  .stat-value.blue   { color: var(--accent); }
  .stat-value.green  { color: var(--green); }
  .stat-value.amber  { color: var(--amber); }
  .stat-value.red    { color: var(--red); }
  .stat-value.purple { color: var(--accent2); }
  .section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .section-title { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; }
  .section-count { font-family: 'DM Mono', monospace; font-size: 11px; color: var(--muted); }
  .table-wrap {
    background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
    overflow: hidden; box-shadow: var(--card-glow); margin-bottom: 28px; overflow-x: auto;
  }
  table { width: 100%; border-collapse: collapse; min-width: 600px; }
  thead tr { border-bottom: 1px solid var(--border); background: var(--surface2); }
  th {
    text-align: left; padding: 11px 16px; font-family: 'DM Mono', monospace;
    font-size: 10px; letter-spacing: 1px; color: var(--muted); text-transform: uppercase; font-weight: 500;
  }
  td { padding: 11px 16px; font-size: 13px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tbody tr { transition: background .15s; }
  tbody tr:hover { background: var(--surface2); }
  .badge { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 500; font-family: 'DM Mono', monospace; white-space: nowrap; }
  .badge-green  { background: rgba(56,232,160,.12);  color: var(--green); }
  .badge-amber  { background: rgba(255,183,64,.12);  color: var(--amber); }
  .badge-red    { background: rgba(255,92,106,.12);  color: var(--red); }
  .badge-blue   { background: rgba(79,142,247,.12);  color: var(--accent); }
  .badge-purple { background: rgba(124,92,252,.12);  color: var(--accent2); }
  .badge-gray   { background: rgba(107,122,153,.12); color: var(--muted); }
  .empty-state { text-align: center; padding: 48px; color: var(--muted); font-size: 13px; }
  .empty-icon  { font-size: 32px; margin-bottom: 10px; opacity: .5; }
  .error-banner {
    background: rgba(255,92,106,.08); border: 1px solid rgba(255,92,106,.25);
    border-radius: 10px; padding: 12px 16px; color: var(--red);
    font-size: 13px; margin-bottom: 20px; display: flex; align-items: center; gap: 8px;
  }
  .spinner {
    width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent);
    border-radius: 50%; animation: spin .7s linear infinite; margin: 60px auto;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; }
  @media(max-width:900px) { .two-col { grid-template-columns: 1fr; } }
  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: var(--card-glow); }
  .panel-title { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; margin-bottom: 16px; }
  .timeline-item { display: flex; gap: 14px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .timeline-item:last-child { border-bottom: none; }
  .tl-dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
  .tl-meta { font-size: 11px; color: var(--muted); font-family: 'DM Mono'; margin-top: 2px; }
  .mood-bar-wrap { margin-bottom: 10px; }
  .mood-label-row { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; }
  .mood-bar-bg { height: 6px; background: var(--surface2); border-radius: 99px; overflow: hidden; }
  .mood-bar-fill { height: 100%; border-radius: 99px; }
  .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  @media(max-width:700px) { .settings-grid { grid-template-columns: 1fr; } }
  .setting-field { margin-bottom: 14px; }
  .setting-field label { display: block; font-size: 11px; color: var(--muted); margin-bottom: 6px; font-family: 'DM Mono'; text-transform: uppercase; letter-spacing: .8px; }
  .setting-field input {
    width: 100%; background: var(--surface2); border: 1px solid var(--border);
    color: var(--text); padding: 9px 12px; border-radius: 8px;
    font-size: 13px; font-family: 'DM Sans'; outline: none; transition: border .15s;
  }
  .setting-field input:focus { border-color: var(--accent); }
  .save-btn {
    background: var(--accent); color: #fff; border: none; padding: 10px 22px;
    border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer;
    font-family: 'DM Sans'; transition: opacity .15s; margin-top: 6px;
  }
  .save-btn:hover { opacity: .85; }
`;

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const fmtTime = (d) => d ? new Date(d).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—';

const riskBadge = (r) => {
  if (!r) return <span className="badge badge-gray">—</span>;
  const map = { low:'badge-green', minimal:'badge-green', moderate:'badge-amber', high:'badge-red', severe:'badge-red' };
  return <span className={`badge ${map[r.toLowerCase()] || 'badge-gray'}`}>{r}</span>;
};

const moodColor = (s) => s >= 8 ? 'var(--green)' : s >= 5 ? 'var(--accent)' : s >= 3 ? 'var(--amber)' : 'var(--red)';

const sentimentBadge = (s) => {
  if (s === 1)  return <span className="badge badge-green">Positive</span>;
  if (s === -1) return <span className="badge badge-red">Negative</span>;
  return <span className="badge badge-gray">Neutral</span>;
};

const Empty = ({ icon='📭', msg='No data found' }) => (
  <div className="empty-state"><div className="empty-icon">{icon}</div>{msg}</div>
);
const Err = ({ msg }) => msg ? <div className="error-banner">⚠️ {msg}</div> : null;
const mono = { fontFamily:'DM Mono', fontSize:11, color:'var(--muted)' };

// ── Tabs ─────────────────────────────────────────────────────────────────────

const Overview = ({ stats, users, moods, risks }) => (
  <div>
    <div className="stat-grid">
      {[
        { label:'Total Users',     value:stats.totalUsers,     icon:'👥', c:'blue'   },
        { label:'Chat Sessions',   value:stats.totalChats,     icon:'💬', c:'green'  },
        { label:'Questionnaires',  value:stats.totalResponses, icon:'📋', c:'amber'  },
        { label:'Mood Entries',    value:stats.totalMoods,     icon:'🧠', c:'purple' },
        { label:'High-Risk Users', value:stats.highRisk,       icon:'🚨', c:'red'    },
      ].map(({ label, value, icon, c }) => (
        <div key={label} className={`stat-card ${c}`}>
          <div className="stat-icon">{icon}</div>
          <div className="stat-label">{label}</div>
          <div className={`stat-value ${c}`}>{value ?? '—'}</div>
        </div>
      ))}
    </div>

    <div className="two-col">
      <div className="panel">
        <div className="panel-title">🆕 Recent Registrations</div>
        {users.length === 0 ? <Empty icon="👥" msg="No users yet" /> :
          users.slice(0,5).map(u => (
            <div className="timeline-item" key={u.id}>
              <div className="tl-dot" style={{ background:'var(--accent)' }} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:500 }}>{u.name}</div>
                <div className="tl-meta">{u.email}</div>
              </div>
              <div style={{ ...mono }}>{fmtDate(u.created_at)}</div>
            </div>
          ))
        }
      </div>

      <div className="panel">
        <div className="panel-title">🧠 Latest Mood Entries</div>
        {moods.length === 0 ? <Empty icon="😌" msg="No mood data yet" /> :
          moods.slice(0,5).map(m => (
            <div key={m.id} className="mood-bar-wrap">
              <div className="mood-label-row">
                <span>{m.user_name}</span>
                <span style={{ color:'var(--muted)' }}>{m.mood} ({m.mood_score}/10)</span>
              </div>
              <div className="mood-bar-bg">
                <div className="mood-bar-fill" style={{ width:`${(m.mood_score/10)*100}%`, background:moodColor(m.mood_score) }} />
              </div>
            </div>
          ))
        }
      </div>
    </div>

    {risks.length > 0 && (
      <div className="panel" style={{ marginBottom:28 }}>
        <div className="panel-title">🚨 High Risk Users</div>
        <div className="table-wrap" style={{ marginBottom:0 }}>
          <table>
            <thead><tr><th>User</th><th>Email</th><th>Stress</th><th>Risk</th><th>Score</th><th>Flagged</th></tr></thead>
            <tbody>
              {risks.slice(0,5).map((r,i) => (
                <tr key={i}>
                  <td style={{ fontWeight:500 }}>{r.name}</td>
                  <td style={{ ...mono }}>{r.email}</td>
                  <td><span style={{ fontFamily:'DM Mono', color:'var(--red)' }}>{r.stress_level ?? '—'}</span></td>
                  <td>{riskBadge(r.risk_level)}</td>
                  <td style={{ fontFamily:'DM Mono' }}>{r.total_score ?? '—'}</td>
                  <td style={{ ...mono }}>{fmtDate(r.flagged_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}

    <div className="panel">
      <div className="panel-title">📋 Recent Activity</div>
      {(stats.recentActivity || []).length === 0 ? <Empty icon="📋" msg="No recent activity" /> :
        (stats.recentActivity || []).slice(0,6).map((a,i) => (
          <div className="timeline-item" key={i}>
            <div className="tl-dot" style={{ background:'var(--green)' }} />
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13 }}>{a.description}</div>
              <div className="tl-meta">{fmtTime(a.created_at)}</div>
            </div>
          </div>
        ))
      }
    </div>
  </div>
);

const UsersTab = ({ users, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">Registered Users</div>
      <span className="section-count">{users.length} records</span>
    </div>
    <div className="table-wrap">
      {users.length === 0 ? <Empty icon="👥" msg="No users found" /> : (
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Age</th><th>Gender</th><th>Location</th><th>Last Login</th><th>Registered</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={{ ...mono }}>#{u.id}</td>
                <td style={{ fontWeight:500 }}>{u.name}</td>
                <td style={{ fontFamily:'DM Mono', fontSize:12 }}>{u.email}</td>
                <td>{u.age || '—'}</td>
                <td>{u.gender || '—'}</td>
                <td>{u.location || '—'}</td>
                <td style={{ ...mono }}>{fmtTime(u.last_login)}</td>
                <td style={{ ...mono }}>{fmtDate(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const ProfilesTab = ({ profiles, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">User Profiles</div>
      <span className="section-count">{profiles.length} records</span>
    </div>
    <div className="table-wrap">
      {profiles.length === 0 ? <Empty icon="🪪" msg="No profiles found" /> : (
        <table>
          <thead><tr><th>ID</th><th>User</th><th>Occupation</th><th>Education</th><th>Stress Level</th><th>Goals</th></tr></thead>
          <tbody>
            {profiles.map(p => (
              <tr key={p.id}>
                <td style={{ ...mono }}>#{p.id}</td>
                <td style={{ fontWeight:500 }}>{p.user_name}</td>
                <td>{p.occupation || '—'}</td>
                <td>{p.education || '—'}</td>
                <td>
                  {p.stress_level != null
                    ? <span style={{ fontFamily:'DM Mono', fontWeight:700, color: p.stress_level >= 8 ? 'var(--red)' : p.stress_level >= 5 ? 'var(--amber)' : 'var(--green)' }}>{p.stress_level}/10</span>
                    : '—'}
                </td>
                <td style={{ fontSize:12, color:'var(--muted)', maxWidth:200 }}>{p.goals || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const ResponsesTab = ({ responses, error }) => {
  const [expanded, setExpanded] = React.useState(null);

  const toggle = (id) => setExpanded(prev => prev === id ? null : id);

  const parseResp = (r) => {
    if (!r) return {};
    if (typeof r === 'object') return r;
    try { return JSON.parse(r); } catch { return {}; }
  };

  return (
    <div>
      <style>{`
        .resp-expand {
          background: var(--surface2);
          border-top: 1px solid var(--border);
          padding: 20px 20px 20px 52px;
          animation: fadeIn .18s ease;
        }
        @keyframes fadeIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }
        .resp-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 16px;
        }
        .resp-block { }
        .resp-block-label {
          font-family: 'DM Mono', monospace;
          font-size: 9px; letter-spacing: 1.2px;
          text-transform: uppercase; color: var(--muted);
          margin-bottom: 6px;
        }
        .resp-block-val { font-size: 13px; color: var(--text); line-height: 1.5; }
        .tag-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 2px; }
        .tag {
          font-size: 11px; padding: 2px 8px; border-radius: 20px;
          background: rgba(79,142,247,0.1); color: var(--accent);
          font-family: 'DM Mono', monospace;
        }
        .tag.green { background: rgba(56,232,160,0.1); color: var(--green); }
        .expand-btn {
          background: none; border: none; cursor: pointer;
          color: var(--muted); font-size: 14px; padding: 0 6px;
          transition: color .15s;
        }
        .expand-btn:hover { color: var(--accent); }
        .stress-bar-bg { height: 5px; background: var(--surface); border-radius: 99px; overflow: hidden; width: 120px; display:inline-block; vertical-align: middle; margin-left: 8px; }
        .stress-bar-fill { height: 100%; border-radius: 99px; }
      `}</style>

      <Err msg={error} />
      <div className="section-header">
        <div className="section-title">Questionnaire Responses</div>
        <span className="section-count">{responses.length} records</span>
      </div>

      <div className="table-wrap">
        {responses.length === 0 ? <Empty icon="📋" msg="No responses yet — they appear here after users register" /> : (
          <table>
            <thead>
              <tr>
                <th></th>
                <th>ID</th>
                <th>User</th>
                <th>Email</th>
                <th>Stress Score</th>
                <th>Risk Level</th>
                <th>Prior Support</th>
                <th>Therapy History</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {responses.map(r => {
                const parsed   = parseResp(r.responses);
                const stress   = r.total_score ?? parsed.stressLevel ?? '—';
                const isOpen   = expanded === r.id;
                const challenges  = parsed.challenges  || [];
                const prefs       = parsed.preferences || [];

                return (
                  <React.Fragment key={r.id}>
                    <tr style={{ cursor:'pointer' }} onClick={() => toggle(r.id)}>
                      <td>
                        <button className="expand-btn">{isOpen ? '▼' : '▶'}</button>
                      </td>
                      <td style={{ ...mono }}>#{r.id}</td>
                      <td style={{ fontWeight:500 }}>{r.user_name}</td>
                      <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{r.user_email}</td>
                      <td>
                        <span style={{ fontFamily:'DM Mono', fontWeight:700,
                          color: stress >= 8 ? 'var(--red)' : stress >= 5 ? 'var(--amber)' : 'var(--green)' }}>
                          {stress}/10
                        </span>
                        <span className="stress-bar-bg">
                          <span className="stress-bar-fill" style={{
                            width: `${(stress/10)*100}%`,
                            background: stress >= 8 ? 'var(--red)' : stress >= 5 ? 'var(--amber)' : 'var(--green)'
                          }} />
                        </span>
                      </td>
                      <td>{riskBadge(r.risk_level)}</td>
                      <td>
                        {parsed.priorSupport
                          ? <span className="badge badge-blue">{parsed.priorSupport}</span>
                          : '—'}
                      </td>
                      <td>
                        {parsed.therapyHistory
                          ? <span className="badge badge-purple">{parsed.therapyHistory}</span>
                          : '—'}
                      </td>
                      <td style={{ ...mono }}>{fmtDate(r.submitted_at)}</td>
                    </tr>

                    {isOpen && (
                      <tr>
                        <td colSpan={9} style={{ padding:0 }}>
                          <div className="resp-expand">
                            <div className="resp-grid">

                              <div className="resp-block">
                                <div className="resp-block-label">Challenges Faced</div>
                                {challenges.length > 0
                                  ? <div className="tag-list">{challenges.map(c => <span key={c} className="tag">{c}</span>)}</div>
                                  : <div className="resp-block-val" style={{color:'var(--muted)'}}>None selected</div>
                                }
                              </div>

                              <div className="resp-block">
                                <div className="resp-block-label">Support Preferences</div>
                                {prefs.length > 0
                                  ? <div className="tag-list">{prefs.map(p => <span key={p} className="tag green">{p}</span>)}</div>
                                  : <div className="resp-block-val" style={{color:'var(--muted)'}}>None selected</div>
                                }
                              </div>

                              <div className="resp-block">
                                <div className="resp-block-label">Education</div>
                                <div className="resp-block-val">{parsed.education || r.education || '—'}</div>
                              </div>

                              <div className="resp-block">
                                <div className="resp-block-label">Occupation</div>
                                <div className="resp-block-val">{parsed.occupation || r.occupation || '—'}</div>
                              </div>

                              <div className="resp-block" style={{ gridColumn:'1 / -1' }}>
                                <div className="resp-block-label">Goals with MindCare</div>
                                <div className="resp-block-val" style={{ color:'var(--muted)', fontStyle:'italic', lineHeight:1.6 }}>
                                  {parsed.goals || r.goals || '—'}
                                </div>
                              </div>

                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const ChatsTab = ({ chats, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">Chat Sentiment</div>
      <span className="section-count">{chats.length} records</span>
    </div>
    <div className="table-wrap">
      {chats.length === 0 ? <Empty icon="💬" msg="No chat records found" /> : (
        <table>
          <thead><tr><th>ID</th><th>User</th><th>Session</th><th>Emotion</th><th>Stress</th><th>Sentiment</th><th>Time</th></tr></thead>
          <tbody>
            {chats.map(c => (
              <tr key={c.id}>
                <td style={{ ...mono }}>#{c.id}</td>
                <td style={{ fontWeight:500 }}>{c.user_name}</td>
                <td style={{ ...mono }}>{c.session_id?.slice(0,8)}…</td>
                <td>{c.emotion ? <span className="badge badge-purple">{c.emotion}</span> : '—'}</td>
                <td>{c.stress_level != null ? <span style={{ fontFamily:'DM Mono', color: c.stress_level >= 7 ? 'var(--red)' : 'var(--muted)' }}>{c.stress_level}</span> : '—'}</td>
                <td>{sentimentBadge(c.sentiment_score)}</td>
                <td style={{ ...mono }}>{fmtTime(c.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const MoodTab = ({ moods, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">Mood Tracking</div>
      <span className="section-count">{moods.length} records</span>
    </div>
    <div className="table-wrap">
      {moods.length === 0 ? <Empty icon="😌" msg="No mood entries yet — users need to log moods from their dashboard" /> : (
        <table>
          <thead><tr><th>ID</th><th>User</th><th>Email</th><th>Mood</th><th>Score</th><th>Notes</th><th>Tracked At</th></tr></thead>
          <tbody>
            {moods.map(m => (
              <tr key={m.id}>
                <td style={{ ...mono }}>#{m.id}</td>
                <td style={{ fontWeight:500 }}>{m.user_name}</td>
                <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{m.user_email}</td>
                <td><span className="badge badge-blue">{m.mood}</span></td>
                <td><span style={{ fontFamily:'DM Mono', fontWeight:700, color:moodColor(m.mood_score) }}>{m.mood_score}/10</span></td>
                <td style={{ fontSize:12, color:'var(--muted)', maxWidth:200 }}>{m.notes || '—'}</td>
                <td style={{ ...mono }}>{fmtTime(m.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const ChallengesTab = ({ challenges, error }) => {
  // Group challenges by user for a cleaner view
  const grouped = challenges.reduce((acc, c) => {
    const key = c.user_id;
    if (!acc[key]) acc[key] = { user_name: c.user_name, user_email: c.user_email, user_id: c.user_id, items: [] };
    acc[key].items.push(c);
    return acc;
  }, {});
  const users = Object.values(grouped);

  return (
    <div>
      <Err msg={error} />
      <div className="section-header">
        <div className="section-title">User Challenges</div>
        <span className="section-count">{challenges.length} entries · {users.length} users</span>
      </div>

      {/* Grouped view */}
      {users.length > 0 && (
        <div style={{ marginBottom:20 }}>
          {users.map(u => (
            <div key={u.user_id} className="panel" style={{ marginBottom:12 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                <div>
                  <span style={{ fontWeight:600, fontSize:13 }}>{u.user_name}</span>
                  <span style={{ fontFamily:'DM Mono', fontSize:11, color:'var(--muted)', marginLeft:10 }}>{u.user_email}</span>
                </div>
                <span style={{ fontFamily:'DM Mono', fontSize:10, color:'var(--muted)' }}>{u.items.length} challenge{u.items.length > 1 ? 's' : ''}</span>
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {u.items.map(c => (
                  <span key={c.id} style={{
                    padding:'4px 12px', borderRadius:20, fontSize:12,
                    background:'rgba(79,142,247,0.1)', color:'var(--accent)',
                    fontFamily:'DM Mono', border:'1px solid rgba(79,142,247,0.15)'
                  }}>{c.challenge}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full table view */}
      <div className="table-wrap">
        {challenges.length === 0 ? <Empty icon="🎯" msg="No challenges found" /> : (
          <table>
            <thead><tr><th>ID</th><th>User</th><th>Email</th><th>Challenge</th><th>Date</th></tr></thead>
            <tbody>
              {challenges.map(c => (
                <tr key={c.id}>
                  <td style={{ ...mono }}>#{c.id}</td>
                  <td style={{ fontWeight:500 }}>{c.user_name}</td>
                  <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{c.user_email}</td>
                  <td><span className="badge badge-blue">{c.challenge}</span></td>
                  <td style={{ ...mono }}>{fmtDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const PreferencesTab = ({ prefs, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">User Preferences</div>
      <span className="section-count">{prefs.length} records</span>
    </div>
    <div className="table-wrap">
      {prefs.length === 0 ? <Empty icon="⚙️" msg="No preferences found" /> : (
        <table>
          <thead><tr><th>ID</th><th>User</th><th>Email</th><th>Preference</th><th>Date</th></tr></thead>
          <tbody>
            {prefs.map(p => (
              <tr key={p.id}>
                <td style={{ ...mono }}>#{p.id}</td>
                <td style={{ fontWeight:500 }}>{p.user_name}</td>
                <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{p.user_email}</td>
                <td><span className="badge badge-purple">{p.preference}</span></td>
                <td style={{ ...mono }}>{fmtDate(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const RiskTab = ({ risks, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">Risk Flags</div>
      <span className="section-count">{risks.length} flagged users</span>
    </div>
    <div className="table-wrap">
      {risks.length === 0 ? <Empty icon="✅" msg="No high-risk users detected" /> : (
        <table>
          <thead><tr><th>User</th><th>Email</th><th>Stress</th><th>Risk</th><th>Score</th><th>Reason</th><th>Flagged</th></tr></thead>
          <tbody>
            {risks.map((r,i) => (
              <tr key={i}>
                <td style={{ fontWeight:500 }}>{r.name}</td>
                <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{r.email}</td>
                <td>{r.stress_level != null ? <span style={{ fontFamily:'DM Mono', fontWeight:700, color: r.stress_level >= 8 ? 'var(--red)' : 'var(--amber)' }}>{r.stress_level}/10</span> : '—'}</td>
                <td>{riskBadge(r.risk_level)}</td>
                <td style={{ fontFamily:'DM Mono' }}>{r.total_score ?? '—'}</td>
                <td style={{ fontSize:12, color:'var(--muted)' }}>{r.reason}</td>
                <td style={{ ...mono }}>{fmtDate(r.flagged_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const AdminUsersTab = ({ admins, error }) => (
  <div>
    <Err msg={error} />
    <div className="section-header">
      <div className="section-title">Admin Users</div>
      <span className="section-count">{admins.length} records</span>
    </div>
    <div className="table-wrap">
      {admins.length === 0 ? <Empty icon="🔐" msg="No admin accounts found" /> : (
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Created</th></tr></thead>
          <tbody>
            {admins.map(a => (
              <tr key={a.id}>
                <td style={{ ...mono }}>#{a.id}</td>
                <td style={{ fontWeight:500 }}>{a.name}</td>
                <td style={{ fontFamily:'DM Mono', fontSize:11 }}>{a.email}</td>
                <td><span className={`badge ${a.role === 'superadmin' ? 'badge-red' : 'badge-purple'}`}>{a.role || 'admin'}</span></td>
                <td style={{ ...mono }}>{fmtDate(a.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const SettingsTab = () => (
  <div>
    <div className="section-header"><div className="section-title">Platform Settings</div></div>
    <div className="settings-grid">
      {[
        { title:'General',       fields:[['Platform Name','text','MindCare'],['Support Email','email','support@mindcare.com'],['Contact Number','tel','']] },
        { title:'Security',      fields:[['Session Timeout (min)','number','30'],['Max Login Attempts','number','5'],['2FA','text','Enabled']] },
        { title:'Notifications', fields:[['Alert Email','email',''],['Crisis Score Threshold','number','20'],['Auto-escalation Delay','text','2 hours']] },
        { title:'AI / Chat',     fields:[['AI Model','text','claude-sonnet-4-20250514'],['Max Tokens','number','1000'],['Crisis Keywords','text','harm, suicide, hopeless']] },
      ].map(sec => (
        <div className="panel" key={sec.title}>
          <div className="panel-title">{sec.title}</div>
          {sec.fields.map(([l,t,v]) => (
            <div className="setting-field" key={l}>
              <label>{l}</label><input type={t} defaultValue={v} />
            </div>
          ))}
          <button className="save-btn">Save Changes</button>
        </div>
      ))}
    </div>
  </div>
);

// ── NAV ──────────────────────────────────────────────────────────────────────
const NAV = [
  { id:'overview',    label:'Overview',         icon:'📊', section:'MAIN'   },
  { id:'users',       label:'Users',            icon:'👥', section:'DATA'   },
  { id:'profiles',    label:'User Profiles',    icon:'🪪', section:'DATA'   },
  { id:'responses',   label:'Questionnaires',   icon:'📋', section:'DATA'   },
  { id:'chats',       label:'Chat Sentiment',   icon:'💬', section:'DATA'   },
  { id:'mood',        label:'Mood Tracking',    icon:'🧠', section:'DATA'   },
  { id:'challenges',  label:'Challenges',       icon:'🎯', section:'DATA'   },
  { id:'preferences', label:'Preferences',      icon:'⚙️', section:'DATA'   },
  { id:'risks',       label:'Risk Flags',       icon:'🚨', section:'SAFETY', badge:true },
  { id:'admins',      label:'Admin Users',      icon:'🔐', section:'SYSTEM' },
  { id:'settings',    label:'Settings',         icon:'🛠️', section:'SYSTEM' },
];

const TITLES = {
  overview:'Dashboard Overview', users:'User Management', profiles:'User Profiles',
  responses:'Questionnaire Responses', chats:'Chat Sentiment', mood:'Mood Tracking',
  challenges:'User Challenges', preferences:'User Preferences',
  risks:'Risk Flags', admins:'Admin Users', settings:'Settings'
};

// ── App ──────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [tab, setTab]       = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats]   = useState({});
  const [errors, setErrors] = useState({});
  const [data, setData]     = useState({
    users:[], responses:[], moods:[], chats:[],
    challenges:[], preferences:[], profiles:[], admins:[], risks:[]
  });

  const fetchAll = async () => {
    setLoading(true);
    const errs = {};
    const safe = async (key, url) => {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      } catch (e) {
        errs[key] = e.message;
        return [];
      }
    };

    const [statsData, users, responses, moods, chats, challenges, preferences, profiles, admins, risks] =
      await Promise.all([
        safe('stats',       `${API_BASE}/api/admin/stats`),
        safe('users',       `${API_BASE}/api/admin/users`),
        safe('responses',   `${API_BASE}/api/admin/questionnaire-responses`),
        safe('moods',       `${API_BASE}/api/admin/mood-tracking`),
        safe('chats',       `${API_BASE}/api/admin/chat-sentiment`),
        safe('challenges',  `${API_BASE}/api/admin/user-challenges`),
        safe('preferences', `${API_BASE}/api/admin/user-preferences`),
        safe('profiles',    `${API_BASE}/api/admin/user-profiles`),
        safe('admins',      `${API_BASE}/api/admin/admin-users`),
        safe('risks',       `${API_BASE}/api/admin/risk-flags`),
      ]);

    setStats(Array.isArray(statsData) ? {} : statsData);
    setData({ users, responses, moods, chats, challenges, preferences, profiles, admins, risks });
    setErrors(errs);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const sections = [...new Set(NAV.map(n => n.section))];

  return (
    <>
      <style>{globalCSS}</style>
      <div className="dash-shell">
        <div className="sidebar">
          <div className="sidebar-logo"><div className="logo-dot" />MindCare</div>
          {sections.map(sec => (
            <React.Fragment key={sec}>
              <div className="nav-section-label">{sec}</div>
              {NAV.filter(n => n.section === sec).map(n => (
                <button key={n.id} className={`nav-btn ${tab===n.id?'active':''}`} onClick={() => setTab(n.id)}>
                  <span className="nav-icon">{n.icon}</span>{n.label}
                  {n.badge && data.risks.length > 0 && <span className="nav-badge">{data.risks.length}</span>}
                </button>
              ))}
            </React.Fragment>
          ))}
          <div className="sidebar-footer">
            <button className="logout-btn" onClick={() => { localStorage.removeItem('adminToken'); window.location.href='/admin/login'; }}>
              🚪 Logout
            </button>
          </div>
        </div>

        <div className="main">
          <div className="topbar">
            <div>
              <div className="topbar-title">{TITLES[tab]}</div>
              <div className="topbar-sub">MindCare Admin · {new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
            </div>
            <button className="refresh-btn" onClick={fetchAll}>↻ Refresh</button>
          </div>

          <div className="page-content">
            {loading ? <div className="spinner" /> : (
              <>
                {tab==='overview'    && <Overview    stats={stats} users={data.users} moods={data.moods} risks={data.risks} />}
                {tab==='users'       && <UsersTab       users={data.users}         error={errors.users} />}
                {tab==='profiles'    && <ProfilesTab    profiles={data.profiles}   error={errors.profiles} />}
                {tab==='responses'   && <ResponsesTab   responses={data.responses} error={errors.responses} />}
                {tab==='chats'       && <ChatsTab       chats={data.chats}         error={errors.chats} />}
                {tab==='mood'        && <MoodTab        moods={data.moods}         error={errors.moods} />}
                {tab==='challenges'  && <ChallengesTab  challenges={data.challenges} error={errors.challenges} />}
                {tab==='preferences' && <PreferencesTab prefs={data.preferences}  error={errors.preferences} />}
                {tab==='risks'       && <RiskTab        risks={data.risks}         error={errors.risks} />}
                {tab==='admins'      && <AdminUsersTab  admins={data.admins}       error={errors.admins} />}
                {tab==='settings'    && <SettingsTab />}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
