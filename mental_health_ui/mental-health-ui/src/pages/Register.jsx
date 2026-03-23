import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/register.css";

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    age: "",
    gender: "",
    location: "",
    occupation: "",
    education: "",
    priorSupport: "",
    therapyHistory: "",
    challenges: [],
    stressLevel: 5,
    goals: "",
    preferences: [],
    emergencyName: "",
    emergencyPhone: "",
  });

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(""); // Clear error on input change
  };

  const toggleValue = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));
  };

  const validateStep = () => {
    if (step === 1) {
      if (!formData.name || !formData.email || !formData.password) {
        setError("Please fill in all required fields");
        return false;
      }
      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setError("Please enter a valid email address");
        return false;
      }
      // Password validation
      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters long");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(step + 1);
      setError("");
    }
  };

  const handleCompleteRegistration = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.post(
        'http://localhost:5000/api/auth/register-complete',
        formData
      );

      if (response.data.token) {
        // Save token and user info to localStorage
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('userId', response.data.user.id);
        localStorage.setItem('userName', response.data.user.name);
        
        alert('Registration Complete! Welcome to MindCare 🌿');
        navigate('/user-dashboard');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError(error.response?.data?.message || 'Registration failed. Please try again.');
      setLoading(false);
    }
  };

  const stepInfo = [
    { title: "Personal Info", desc: "Tell us about yourself", icon: "👤" },
    { title: "Background", desc: "Your experience", icon: "📚" },
    { title: "Mental Health", desc: "Your journey", icon: "💚" },
    { title: "Preferences", desc: "Final touches", icon: "✨" }
  ];

  return (
    <div className="register-page">
      {/* Background Elements */}
      <div className="bg-orbs">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>
      <div className="grain-overlay"></div>
      
      {/* Floating Particles */}
      <div className="particles">
        <span className="particle"></span>
        <span className="particle"></span>
        <span className="particle"></span>
        <span className="particle"></span>
        <span className="particle"></span>
      </div>

      <div className="register-container">
        <div className="register-card">
          
          {/* Header */}
          <div className="register-header">
            <button
              onClick={() => navigate("/")}
              className="close-btn"
              aria-label="Close"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
              </svg>
            </button>
            <div className="header-content">
              <div className="logo-small">
                <span className="logo-icon">🌿</span>
                <span>MindCare</span>
              </div>
              <h1>Welcome to Your Journey</h1>
              <p>Let's get to know you better - take your time, there's no rush</p>
            </div>
          </div>

          {/* Progress Section */}
          <div className="progress-section">
            {/* Step Indicators */}
            <div className="step-indicators">
              {stepInfo.map((info, idx) => {
                const stepNum = idx + 1;
                const isActive = step === stepNum;
                const isCompleted = step > stepNum;

                return (
                  <div key={stepNum} className="step-indicator">
                    <div className="step-circle-wrapper">
                      <div
                        className={`step-circle ${
                          isCompleted
                            ? "completed"
                            : isActive
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {isCompleted ? (
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path d="M4 10l4 4 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        ) : (
                          <span className="step-icon">{info.icon}</span>
                        )}
                      </div>
                      {isActive && <div className="step-glow"></div>}
                    </div>
                    <div className="step-info">
                      <div className={`step-title ${isActive ? "active" : ""}`}>
                        {info.title}
                      </div>
                      <div className="step-desc">{info.desc}</div>
                    </div>
                    {idx < stepInfo.length - 1 && (
                      <div className={`step-connector ${step > stepNum ? "completed" : ""}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Progress Bar */}
            <div className="progress-bar-container">
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${progress}%` }}
                >
                  <div className="progress-bar-shine"></div>
                </div>
              </div>
              <div className="progress-info">
                <span className="progress-text">Step {step} of {totalSteps}</span>
                <span className="progress-percent">{Math.round(progress)}%</span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-banner">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2"/>
                <path d="M10 6v4M10 14h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Form Content */}
          <div className="form-content">
            <div className="form-inner">
              
              {/* STEP 1: Personal Information */}
              {step === 1 && (
                <div className="form-step">
                  <div className="step-header">
                    <div className="step-header-icon">👤</div>
                    <h2>Personal Information</h2>
                    <p>Let's start with the basics</p>
                  </div>

                  <div className="form-grid">
                    <div className="form-section full-width">
                      <label className="form-label">
                        Full Name <span className="required">*</span>
                      </label>
                      <div className="input-wrapper">
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          placeholder="Enter your full name"
                          onChange={handleChange}
                          className="form-input"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">
                        Email Address <span className="required">*</span>
                      </label>
                      <div className="input-wrapper">
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          placeholder="your.email@example.com"
                          onChange={handleChange}
                          className="form-input"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">
                        Password <span className="required">*</span>
                      </label>
                      <div className="input-wrapper">
                        <input
                          type="password"
                          name="password"
                          value={formData.password}
                          placeholder="Create a secure password (min 6 characters)"
                          onChange={handleChange}
                          className="form-input"
                          required
                          minLength={6}
                        />
                      </div>
                    </div>

                    <div className="form-section">
                      <label className="form-label">Age</label>
                      <div className="input-wrapper">
                        <input
                          type="number"
                          name="age"
                          value={formData.age}
                          placeholder="25"
                          onChange={handleChange}
                          className="form-input"
                        />
                      </div>
                    </div>

                    <div className="form-section">
                      <label className="form-label">Gender</label>
                      <div className="input-wrapper">
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          className="form-input"
                        >
                          <option value="">Select gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="non-binary">Non-binary</option>
                          <option value="prefer-not-to-say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">Location</label>
                      <div className="input-wrapper">
                        <input
                          type="text"
                          name="location"
                          value={formData.location}
                          placeholder="City, Country"
                          onChange={handleChange}
                          className="form-input"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Background */}
              {step === 2 && (
                <div className="form-step">
                  <div className="step-header">
                    <div className="step-header-icon">📚</div>
                    <h2>Your Background</h2>
                    <p>Help us understand your current situation</p>
                  </div>

                  <div className="form-grid">
                    <div className="form-section full-width">
                      <label className="form-label">Occupation</label>
                      <div className="input-wrapper">
                        <input
                          type="text"
                          name="occupation"
                          value={formData.occupation}
                          placeholder="e.g., Student, Software Engineer, Teacher"
                          onChange={handleChange}
                          className="form-input"
                        />
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">Education Level</label>
                      <div className="input-wrapper">
                        <select
                          name="education"
                          value={formData.education}
                          onChange={handleChange}
                          className="form-input"
                        >
                          <option value="">Select education level</option>
                          <option value="high-school">High School</option>
                          <option value="bachelors">Bachelor's Degree</option>
                          <option value="masters">Master's Degree</option>
                          <option value="phd">PhD/Doctorate</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">
                        Have you sought mental health support before?
                      </label>
                      <div className="radio-group">
                        {[
                          { value: "yes", label: "Yes, I have", icon: "✓" },
                          { value: "no", label: "No, this is my first time", icon: "✨" }
                        ].map((option) => (
                          <label
                            key={option.value}
                            className={`radio-option ${
                              formData.priorSupport === option.value ? "selected" : ""
                            }`}
                          >
                            <input
                              type="radio"
                              name="priorSupport"
                              value={option.value}
                              checked={formData.priorSupport === option.value}
                              onChange={handleChange}
                              className="radio-input"
                            />
                            <span className="radio-icon">{option.icon}</span>
                            <span className="radio-label-text">{option.label}</span>
                            <div className="radio-glow"></div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">
                        Have you had therapy or counseling before?
                      </label>
                      <div className="radio-list">
                        {[
                          { value: "yes-currently", label: "Yes, currently in therapy", icon: "🔄" },
                          { value: "yes-past", label: "Yes, in the past", icon: "📖" },
                          { value: "no", label: "No, never", icon: "🌱" }
                        ].map((option) => (
                          <label
                            key={option.value}
                            className={`radio-option ${
                              formData.therapyHistory === option.value ? "selected" : ""
                            }`}
                          >
                            <input
                              type="radio"
                              name="therapyHistory"
                              value={option.value}
                              checked={formData.therapyHistory === option.value}
                              onChange={handleChange}
                              className="radio-input"
                            />
                            <span className="radio-icon">{option.icon}</span>
                            <span className="radio-label-text">{option.label}</span>
                            <div className="radio-glow"></div>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Mental Health */}
              {step === 3 && (
                <div className="form-step">
                  <div className="step-header">
                    <div className="step-header-icon">💚</div>
                    <h2>Your Mental Health Journey</h2>
                    <p>Share what brings you to MindCare</p>
                  </div>

                  <div className="form-grid">
                    <div className="form-section full-width">
                      <label className="form-label">
                        What challenges are you currently facing?
                      </label>
                      <div className="checkbox-grid">
                        {["Stress", "Anxiety", "Depression", "Burnout", "Sleep Issues", "Loneliness", "Self-esteem", "Work-life Balance"].map((c) => (
                          <label
                            key={c}
                            className={`checkbox-option ${
                              formData.challenges.includes(c) ? "selected" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={formData.challenges.includes(c)}
                              onChange={() => toggleValue("challenges", c)}
                              className="checkbox-input"
                            />
                            <span className="checkbox-check">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </span>
                            <span className="checkbox-label-text">{c}</span>
                            <div className="checkbox-glow"></div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">Current stress level</label>
                      <div className="stress-slider-container">
                        <div className="slider-header">
                          <span className="slider-emoji">😌</span>
                          <div className="slider-value">
                            <div className="slider-value-number">{formData.stressLevel}</div>
                            <div className="slider-value-text">out of 10</div>
                          </div>
                          <span className="slider-emoji">😰</span>
                        </div>
                        <div className="slider-wrapper">
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={formData.stressLevel}
                            onChange={(e) => setFormData({ ...formData, stressLevel: e.target.value })}
                            className="stress-slider"
                          />
                          <div className="slider-track">
                            <div 
                              className="slider-fill" 
                              style={{ width: `${(formData.stressLevel - 1) * 11.11}%` }}
                            ></div>
                          </div>
                        </div>
                        <div className="slider-marks">
                          {[1,2,3,4,5,6,7,8,9,10].map(num => (
                            <span key={num} className={`slider-mark ${formData.stressLevel >= num ? 'active' : ''}`}></span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="form-section full-width">
                      <label className="form-label">
                        What are your goals with MindCare?
                      </label>
                      <div className="input-wrapper">
                        <textarea
                          name="goals"
                          value={formData.goals}
                          placeholder="e.g., I want to manage my anxiety better, develop coping strategies, improve my sleep quality..."
                          onChange={handleChange}
                          rows="6"
                          className="form-textarea"
                        ></textarea>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Preferences */}
              {step === 4 && (
                <div className="form-step">
                  <div className="step-header">
                    <div className="step-header-icon">✨</div>
                    <h2>Almost Done! 🎉</h2>
                    <p>Let's customize your experience</p>
                  </div>

                  <div className="form-grid">
                    <div className="form-section full-width">
                      <label className="form-label">
                        What type of support are you looking for?
                      </label>
                      <div className="checkbox-grid">
                        {["Check-ins", "Journaling", "Meditation", "AI Chat", "Breathing Exercises", "Mood Tracking", "Goal Setting", "Crisis Support"].map((p) => (
                          <label
                            key={p}
                            className={`checkbox-option ${
                              formData.preferences.includes(p) ? "selected" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={formData.preferences.includes(p)}
                              onChange={() => toggleValue("preferences", p)}
                              className="checkbox-input"
                            />
                            <span className="checkbox-check">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </span>
                            <span className="checkbox-label-text">{p}</span>
                            <div className="checkbox-glow"></div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="emergency-box full-width">
                      <div className="emergency-header">
                        <span className="emergency-icon">🆘</span>
                        <div>
                          <h3>Emergency Contact</h3>
                          <p>Optional - Only used in case of emergency</p>
                        </div>
                      </div>

                      <div className="emergency-grid">
                        <div className="form-section">
                          <label className="form-label">Contact Name</label>
                          <div className="input-wrapper">
                            <input
                              type="text"
                              name="emergencyName"
                              value={formData.emergencyName}
                              placeholder="Contact person's name"
                              onChange={handleChange}
                              className="form-input emergency-input"
                            />
                          </div>
                        </div>

                        <div className="form-section">
                          <label className="form-label">Contact Phone</label>
                          <div className="input-wrapper">
                            <input
                              type="tel"
                              name="emergencyPhone"
                              value={formData.emergencyPhone}
                              placeholder="+1 (555) 000-0000"
                              onChange={handleChange}
                              className="form-input emergency-input"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="register-footer">
            <button
              onClick={() => (step === 1 ? navigate("/") : setStep(step - 1))}
              className="btn btn-back"
              disabled={loading}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M12 16l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>{step === 1 ? "Cancel" : "Previous"}</span>
            </button>

            {step < totalSteps ? (
              <button
                onClick={handleNext}
                className="btn btn-next"
              >
                <span>Next Step</span>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M8 4l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            ) : (
              <button
                onClick={handleCompleteRegistration}
                className="btn btn-complete"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M4 10l4 4 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span>Complete Registration</span>
                  </>
                )}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
