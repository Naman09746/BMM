import { nativeWordPress } from "../wordpress";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Loader2, Eye, EyeOff } from "lucide-react";
import { api, setAuthToken, useAuth } from "./store";

const GoogleMark = () => <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>;

export function AuthPanel({ onDone, returnTo }) {
  const { setUser } = useAuth();
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [totpCode, setTotpCode] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState("");
  const [status, setStatus] = useState({ busy: false, error: "" });
  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const googleOAuthUrl =
    (typeof window !== "undefined" && window.__BDS_GOOGLE_OAUTH_URL) ||
    process.env.REACT_APP_GOOGLE_OAUTH_URL ||
    "";
  const safeReturnTo = (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")) ? returnTo : null;
  const google = () => {
    if (!googleOAuthUrl) return;
    const redirectUrl = safeReturnTo ? window.location.origin + safeReturnTo : window.location.origin + window.location.pathname + window.location.search;
    const sep = googleOAuthUrl.includes("?") ? "&" : "?";
    window.location.href = `${googleOAuthUrl}${sep}redirect=${encodeURIComponent(redirectUrl)}`;
  };
  const submitForgot = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) { setStatus({ busy: false, error: "Enter your account email address." }); return; }
    setStatus({ busy: true, error: "" });
    try {
      const res = await api("/auth/forgot-password", { method: "POST", body: { email: form.email.trim() } });
      setForgotSent(res.message || "If an account exists for that email, a password reset link has been sent.");
      setStatus({ busy: false, error: "" });
    } catch (err) {
      setStatus({ busy: false, error: err.message });
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password || (tab === "register" && !form.name.trim())) { setStatus({ busy: false, error: "Please fill in every field." }); return; }
    if (tab === "register" && form.password.length < 8) { setStatus({ busy: false, error: "Password must be at least 8 characters." }); return; }
    if (tab === "register" && !agreeTerms) { setStatus({ busy: false, error: "Please confirm you are 18+ and accept the Terms & Privacy Policy." }); return; }
    setStatus({ busy: true, error: "" });
    try {
      const body = tab === "login" ? { email: form.email.trim(), password: form.password } : { name: form.name.trim(), email: form.email.trim(), password: form.password };
      const res = await api(`/auth/${tab}`, { method: "POST", body });
      if (res.mfa_required) {
        setMfaData({ mfa_token: res.mfa_token, email: form.email.trim() });
        setStatus({ busy: false, error: "" });
        return;
      }
      if (res.access_token) setAuthToken(res.access_token);
      setUser(res);
      onDone?.(res);
    } catch (err) { setStatus({ busy: false, error: err.message }); }
  };

  const submitMfa = async (e) => {
    e.preventDefault();
    if (!totpCode.trim()) {
      setStatus({ busy: false, error: "Please enter your 6-digit security code." });
      return;
    }
    setStatus({ busy: true, error: "" });
    try {
      const verified = await api("/auth/mfa-verify", {
        method: "POST",
        body: { mfa_token: mfaData.mfa_token, totp_code: totpCode.trim() }
      });
      if (verified.access_token) setAuthToken(verified.access_token);
      setUser(verified);
      onDone?.(verified);
    } catch (err) {
      setStatus({ busy: false, error: err.message });
    }
  };

  if (mfaData) {
    return (
      <div className="sx-auth" data-testid="auth-mfa-panel">
        <h3 style={{ margin: "0 0 8px", fontSize: 18 }}>Two-Factor Verification</h3>
        <p className="sx-note" style={{ margin: "0 0 16px" }}>
          Enter the 6-digit code from your authenticator app for <b>{mfaData.email}</b>.
        </p>
        <form onSubmit={submitMfa} noValidate className="sx-form" data-testid="auth-mfa-form">
          <label className="sx-field">
            <span>6-Digit Security Code</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoFocus
              value={totpCode}
              placeholder="123456"
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
              data-testid="auth-mfa-code-input"
            />
          </label>
          {status.error && <p className="sx-error" role="alert" data-testid="auth-mfa-error">{status.error}</p>}
          <button type="submit" className="sx-btn sx-btn--primary sx-btn--block" disabled={status.busy} data-testid="auth-mfa-submit">
            {status.busy ? <Loader2 size={16} className="sx-spin" /> : null}Verify & Continue
          </button>
          <button
            type="button"
            className="sx-btn sx-btn--outline sx-btn--block"
            style={{ marginTop: 10 }}
            onClick={() => { setMfaData(null); setTotpCode(""); setStatus({ busy: false, error: "" }); }}
            data-testid="auth-mfa-back"
          >
            Back to sign in
          </button>
        </form>
      </div>
    );
  }

  if (forgotMode) {
    return (
      <div className="sx-auth" data-testid="auth-forgot-panel">
        <h3 style={{ margin: "0 0 8px", fontSize: 18 }}>Reset your password</h3>
        <p className="sx-note" style={{ margin: "0 0 16px" }}>
          Enter the email linked to your guest account and we will send a single-use reset link valid for 30 minutes.
        </p>
        {forgotSent ? (
          <div data-testid="auth-forgot-sent">
            <p className="sx-note" role="status" style={{ marginBottom: 16 }}>{forgotSent}</p>
            <button type="button" className="sx-btn sx-btn--outline sx-btn--block" onClick={() => { setForgotMode(false); setForgotSent(""); }}>
              Back to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={submitForgot} noValidate className="sx-form" data-testid="auth-forgot-form">
            <label className="sx-field"><span>Email</span><input type="email" value={form.email} onChange={update("email")} autoComplete="email" data-testid="auth-forgot-email" /></label>
            {status.error && <p className="sx-error" role="alert" data-testid="auth-forgot-error">{status.error}</p>}
            <button type="submit" className="sx-btn sx-btn--primary sx-btn--block" disabled={status.busy} data-testid="auth-forgot-submit">
              {status.busy ? <Loader2 size={16} className="sx-spin" /> : null}Send reset link
            </button>
            <button type="button" className="sx-btn sx-btn--outline sx-btn--block" style={{ marginTop: 10 }} onClick={() => { setForgotMode(false); setStatus({ busy: false, error: "" }); }}>
              Back to sign in
            </button>
          </form>
        )}
      </div>
    );
  }

  return <div className="sx-auth" data-testid="auth-panel">
    <div className="sx-tabs" role="tablist">
      {[["login", "Log in"], ["register", "Sign up"]].map(([k, l]) => <button type="button" role="tab" key={k} aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => { setTab(k); setStatus({ busy: false, error: "" }); }} data-testid={`auth-tab-${k}`}>{l}</button>)}
    </div>
    <form onSubmit={submit} noValidate className="sx-form">
      {tab === "register" && <label className="sx-field"><span>Full name</span><input value={form.name} onChange={update("name")} autoComplete="name" data-testid="auth-name-input" /></label>}
      <label className="sx-field"><span>Email</span><input type="email" value={form.email} onChange={update("email")} autoComplete="email" data-testid="auth-email-input" /></label>
      <label className="sx-field">
        <span>Password</span>
        <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%" }}>
          <input
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={update("password")}
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            data-testid="auth-password-input"
            style={{ width: "100%", paddingRight: 44 }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            title={showPassword ? "Hide password" : "Show password"}
            aria-label={showPassword ? "Hide password" : "Show password"}
            data-testid="auth-password-toggle"
            style={{
              position: "absolute",
              right: 10,
              top: "50%",
              transform: "translateY(-50%)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 6,
              display: "grid",
              placeItems: "center",
              color: "#6f685c",
              borderRadius: 8,
            }}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </label>
      {tab === "register" && (
        <label className="sx-toggle" style={{ fontSize: 12.5, lineHeight: 1.5, margin: "4px 0" }}>
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            data-testid="auth-register-consent"
          />
          <span>
            I confirm I am 18+ and agree to BDSMarvel's{" "}
            <Link to="/terms" style={{ textDecoration: "underline" }}>Terms &amp; Conditions</Link> and{" "}
            <Link to="/privacy-policy" style={{ textDecoration: "underline" }}>Privacy Policy</Link> (used only for account &amp; stay bookings).
          </span>
        </label>
      )}
      {status.error && <p className="sx-error" role="alert" data-testid="auth-error">{status.error}</p>}
      <button type="submit" className="sx-btn sx-btn--primary sx-btn--block" disabled={status.busy} data-testid="auth-submit">{status.busy ? <Loader2 size={16} className="sx-spin" /> : null}{tab === "login" ? "Continue" : "Create account"}</button>
    </form>
    {tab === "login" && (
      nativeWordPress
        ? <a className="sx-link" href={window.BDS_WORDPRESS.passwordResetUrl}>Forgot your password?</a>
        : <button type="button" className="sx-link" style={{ marginTop: 10 }} onClick={() => { setForgotMode(true); setForgotSent(""); setStatus({ busy: false, error: "" }); }} data-testid="auth-forgot-link">Forgot your password?</button>
    )}
    {googleOAuthUrl && <>
      <div className="sx-or"><span>or</span></div>
      <button type="button" className="sx-btn sx-btn--outline sx-btn--block" onClick={google} data-testid="auth-google"><GoogleMark /> Continue with Google</button>
    </>}
    <p className="sx-note">Your trip details are saved — you'll come straight back to this step.</p>
  </div>;
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = (params.get("token") || "").trim();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [state, setState] = useState({ busy: false, error: "", done: false });

  const submit = async (e) => {
    e.preventDefault();
    if (!token) { setState({ busy: false, error: "Reset token is missing from this link.", done: false }); return; }
    if (password.length < 8) { setState({ busy: false, error: "Password must be at least 8 characters.", done: false }); return; }
    if (password !== confirm) { setState({ busy: false, error: "Passwords do not match.", done: false }); return; }
    setState({ busy: true, error: "", done: false });
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      setState({ busy: false, error: "", done: true });
    } catch (err) {
      setState({ busy: false, error: err.message, done: false });
    }
  };

  return (
    <main className="sx-page sx-center" data-testid="reset-password-page">
      <div className="sx-empty" style={{ maxWidth: 440, width: "100%", textAlign: "left" }}>
        <h1>Choose a new password</h1>
        {state.done ? (
          <div data-testid="reset-password-success">
            <p className="sx-note" style={{ display: "flex", alignItems: "center", gap: 8 }}><Check size={16} /> Your password has been updated and older sessions were signed out.</p>
            <Link className="sx-btn sx-btn--primary" to="/stays/account" style={{ marginTop: 14, display: "inline-flex" }}>Sign in now</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="sx-form" noValidate data-testid="reset-password-form">
            <label className="sx-field">
              <span>New password (min 8 characters)</span>
              <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%" }}>
                <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" style={{ width: "100%", paddingRight: 44 }} data-testid="reset-password-input" />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} style={{ position: "absolute", right: 10, background: "transparent", border: 0, cursor: "pointer", padding: 6 }}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label className="sx-field">
              <span>Confirm new password</span>
              <input type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" data-testid="reset-password-confirm" />
            </label>
            {state.error && <p className="sx-error" role="alert" data-testid="reset-password-error">{state.error}</p>}
            <button type="submit" className="sx-btn sx-btn--primary sx-btn--block" disabled={state.busy} data-testid="reset-password-submit">
              {state.busy ? <Loader2 size={16} className="sx-spin" /> : null}Update password
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = (params.get("token") || "").trim();
  const [state, setState] = useState({ busy: Boolean(token), error: token ? "" : "Verification token is missing.", done: false });

  useEffect(() => {
    if (!token) return;
    let live = true;
    api("/auth/verify-email", { method: "POST", body: { token } })
      .then(() => live && setState({ busy: false, error: "", done: true }))
      .catch((err) => live && setState({ busy: false, error: err.message, done: false }));
    return () => { live = false; };
  }, [token]);

  return (
    <main className="sx-page sx-center" data-testid="verify-email-page">
      <div className="sx-empty">
        <h1>Email verification</h1>
        {state.busy ? <Loader2 size={26} className="sx-spin" /> : state.done ? (
          <>
            <p className="sx-note">Your email address has been verified.</p>
            <Link className="sx-btn sx-btn--primary" to="/stays/account">Go to My Account</Link>
          </>
        ) : (
          <>
            <p className="sx-error" role="alert">{state.error}</p>
            <Link className="sx-btn sx-btn--outline" to="/stays/account">Return to account</Link>
          </>
        )}
      </div>
    </main>
  );
}

export function AuthCallback() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const done = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const sessionId = new URLSearchParams(location.hash.slice(1)).get("session_id");
    api("/auth/session", { method: "POST", body: { session_id: sessionId } })
      .then((user) => {
        if (user.access_token) setAuthToken(user.access_token);
        setUser(user);
        navigate(`${location.pathname}${location.search}`, { replace: true });
      })
      .catch((e) => { setError(e.message); setUser(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <main className="sx-page sx-center" data-testid="auth-callback">{error ? <div className="sx-empty"><h2>Sign-in didn't complete</h2><p>{error}</p><button className="sx-btn sx-btn--primary" onClick={() => navigate(`${location.pathname}${location.search}`, { replace: true })} data-testid="auth-callback-back">Back to booking</button></div> : <Loader2 className="sx-spin" size={28} />}</main>;
}
