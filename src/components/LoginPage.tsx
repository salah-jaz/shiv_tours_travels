import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { WaterBackdrop } from "@/components/WaterThemeEffects";
import { loadAgencySettings, type AgencySettings } from "@/lib/agency-settings";

type LoginPageProps = {
  onLogin: (identifier: string, password: string) => { ok: boolean; error?: string };
  isDark: boolean;
  onToggleTheme: () => void;
  agencySettings?: AgencySettings;
};

export function LoginPage({ onLogin, isDark, onToggleTheme, agencySettings }: LoginPageProps) {
  const settings = agencySettings ?? loadAgencySettings();
  const brandName = settings.companyName.trim() || "Shiv Travels and Holidays";
  const brandShort = settings.brandShortName.trim() || "SHIV";
  const brandLogo = settings.logoDataUrl.trim();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showDemoHints, setShowDemoHints] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    const result = onLogin(identifier, password);
    if (!result.ok) {
      setErrorMessage(result.error ?? "Invalid credentials.");
    }
  };

  const fillCredentials = (email: string, pwd: string) => {
    setIdentifier(email);
    setPassword(pwd);
    setErrorMessage("");
  };

  return (
    <div className={isDark ? "shiv-app dark login-shell" : "shiv-app login-shell"}>
      <WaterBackdrop />

      <div className="login-page-toolbar">
        <div className="login-brand" aria-label={brandName}>
          <span className="brand-mark" data-has-logo={Boolean(brandLogo)}>
            {brandLogo ? (
              <img src={brandLogo} alt={brandName} className="brand-logo-img" />
            ) : (
              <Compass size={18} />
            )}
          </span>
          <span className="brand-copy">
            <span className="brand-caption">Travel Desk</span>
            <span className="brand-word">{brandName}</span>
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="header-icon-btn"
          onClick={onToggleTheme}
          aria-label={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
          title={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </Button>
      </div>

      <main className="login-main">
        <section className="login-card" aria-label="Desk sign in">
          <div className="login-card-accent" aria-hidden="true" />

          <div className="login-card-head">
            <div className="login-card-icon">
              <KeyRound size={18} />
            </div>
            <div>
              <span className="eyebrow">Authorized Access</span>
              <h1 className="login-card-title">Sign in to {brandShort} Desk</h1>
            </div>
          </div>

          <p className="login-card-sub">
            Sign in with your <strong>Admin</strong> or <strong>Staff User</strong> credentials to
            open your workspace.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="login-identifier">
              Email or Username
              <input
                id="login-identifier"
                aria-label="Email or username"
                className="field-control"
                type="text"
                autoComplete="username"
                autoFocus
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="admin@shivtravels.com or username"
              />
            </label>

            <label className="field-label" htmlFor="login-password">
              Password
              <div className="login-password-wrap">
                <input
                  id="login-password"
                  aria-label="Password"
                  className="field-control"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errorMessage) setErrorMessage("");
                  }}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            {errorMessage && (
              <div className="login-error-alert" role="alert">
                {errorMessage}
              </div>
            )}

            <Button type="submit" className="button-hero login-submit-btn">
              <span>Sign In to Desk</span>
              <ArrowRight size={15} />
            </Button>
          </form>

          <div className="login-demo-box">
            <button
              type="button"
              className="login-demo-toggle"
              aria-expanded={showDemoHints}
              onClick={() => setShowDemoHints((prev) => !prev)}
            >
              <ShieldCheck size={14} />
              <span>
                {showDemoHints ? "Hide default credentials" : "Need default Admin / Staff login?"}
              </span>
            </button>

            {showDemoHints && (
              <div className="login-demo-list">
                <div className="login-demo-item">
                  <div>
                    <strong>Admin (Full Desk + Users)</strong>
                    <span>admin@shivtravels.com · admin123</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fillCredentials("admin@shivtravels.com", "admin123")}
                  >
                    Fill Admin
                  </Button>
                </div>
                <div className="login-demo-item">
                  <div>
                    <strong>Staff User (Irfan)</strong>
                    <span>irfan@shivtravels.com · user123</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fillCredentials("irfan@shivtravels.com", "user123")}
                  >
                    Fill Staff
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
