import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/home.css";

function Home() {
  const [role, setRole] = useState("user");
  const navigate = useNavigate();

  return (
    <div className="home">
      {/* Animated Background Elements */}
      <div className="bg-orbs">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>
      
      <div className="grain-overlay"></div>

      {/* Floating Elements */}
      <div className="float-element leaf-1">🍃</div>
      <div className="float-element leaf-2">🌸</div>
      <div className="float-element leaf-3">✨</div>

      {/* Header */}
      <header className="header">
        <div className="logo-container">
          <div className="logo-burst">
            <span className="burst-line"></span>
            <span className="burst-line"></span>
            <span className="burst-line"></span>
          </div>
          <div className="logo">
            <span className="logo-icon">🌿</span>
            <span className="logo-text">MindCare</span>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-content">
          <div className="title-wrapper">
            <div className="title-decoration">
              <span className="deco-line"></span>
              <span className="deco-circle"></span>
            </div>
            <h1 className="hero-title">
              <span className="title-line">Your Mental</span>
              <span className="title-line title-highlight">Health Sanctuary</span>
            </h1>
          </div>

          <p className="hero-subtitle">
            <span className="subtitle-accent">✦</span>
            MindCare is a calm, confidential space where you can understand
            your emotions, reduce stress, and talk freely with an empathetic AI.
          </p>

          {/* ROLE TOGGLE - Unique Glass Morphism Design */}
          <div className="role-section">
            <div className="role-label">Choose your path</div>
            <div className="role-toggle-home">
              <div className={`role-selector ${role === "user" ? "pos-user" : role === "admin" ? "pos-admin" : "pos-register"}`}></div>
              
              <button
                className={`role-btn ${role === "user" ? "active" : ""}`}
                onClick={() => setRole("user")}
              >
                <span className="role-icon">👤</span>
                <span className="role-text">User</span>
              </button>

              <button
                className={`role-btn ${role === "admin" ? "active" : ""}`}
                onClick={() => setRole("admin")}
              >
                <span className="role-icon">🛡️</span>
                <span className="role-text">Admin</span>
              </button>

              <button 
                className="role-btn register-special" 
                onClick={() => navigate("/register")}
              >
                <span className="role-icon sparkle">✨</span>
                <span className="role-text">Register</span>
                <span className="register-badge">New</span>
              </button>
            </div>
          </div>

          {/* CTA BUTTONS - Unique Magnetic Button */}
          <div className="cta-section">
            <button
              className="btn-magnetic"
              onClick={() =>
                navigate(role === "user" ? "/login" : "/admin/login")
              }
            >
              <span className="btn-bg"></span>
              <span className="btn-content">
                <span className="btn-icon">{role === "user" ? "👤" : "🛡️"}</span>
                <span className="btn-text">{role === "user" ? "User Login" : "Admin Login"}</span>
                <span className="btn-arrow">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M4 10h12m0 0l-4-4m4 4l-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </span>
              </span>
              <span className="btn-shine"></span>
            </button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-container">
            <div className="visual-glow"></div>
            <div className="visual-main">
              <div className="zen-circle circle-outer"></div>
              <div className="zen-circle circle-middle"></div>
              <div className="zen-circle circle-inner"></div>
              <div className="zen-symbol">🌿</div>
            </div>
            <div className="visual-particles">
              <span className="particle"></span>
              <span className="particle"></span>
              <span className="particle"></span>
              <span className="particle"></span>
              <span className="particle"></span>
            </div>
          </div>
        </div>
      </section>

      {/* WHY SECTION - Unique Card Design */}
      <section className="why">
        <div className="section-header">
          <h2 className="section-title">
            <span className="title-accent">✦</span>
            Why Choose MindCare?
            <span className="title-accent">✦</span>
          </h2>
          <div className="title-underline">
            <span className="underline-dot"></span>
            <span className="underline-line"></span>
            <span className="underline-dot"></span>
          </div>
        </div>

        <div className="features">
          <div className="feature-card card-1">
            <div className="card-glow"></div>
            <div className="feature-number">01</div>
            <div className="feature-icon-wrapper">
              <div className="icon-bg"></div>
              <div className="feature-icon">🔒</div>
            </div>
            <h3>Safe & Private</h3>
            <p>Your conversations are confidential and judgment-free.</p>
            <div className="card-shine"></div>
          </div>

          <div className="feature-card card-2">
            <div className="card-glow"></div>
            <div className="feature-number">02</div>
            <div className="feature-icon-wrapper">
              <div className="icon-bg"></div>
              <div className="feature-icon">💚</div>
            </div>
            <h3>AI with Empathy</h3>
            <p>Designed to respond gently, thoughtfully, and supportively.</p>
            <div className="card-shine"></div>
          </div>

          <div className="feature-card card-3">
            <div className="card-glow"></div>
            <div className="feature-number">03</div>
            <div className="feature-icon-wrapper">
              <div className="icon-bg"></div>
              <div className="feature-icon">📊</div>
            </div>
            <h3>Track Your Well-being</h3>
            <p>Understand patterns in mood, stress, and emotional health.</p>
            <div className="card-shine"></div>
          </div>
        </div>
      </section>

      {/* FOOTER CTA - Unique Design */}
      <section className="home-footer">
        <div className="footer-glow"></div>
        <div className="footer-content">
          <h2 className="footer-title">
            <span className="title-word">You're</span>
            <span className="title-word">not</span>
            <span className="title-word title-special">alone.</span>
          </h2>
          <p className="footer-subtitle">
            Begin your journey toward clarity and calm.
          </p>
          <button
            className="btn-footer"
            onClick={() => navigate("/register")}
          >
            <span className="btn-footer-bg"></span>
            <span className="btn-footer-text">
              <span>Start Your Journey</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

export default Home;
