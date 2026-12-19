import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const CONSENT_KEY = "bds_cookie_consent_v1";

function readConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function applyAnalyticsConsent(analyticsGranted) {
  if (typeof window === "undefined") return;
  if (analyticsGranted) {
    if (typeof window.__bdsEnableAnalytics === "function") {
      window.__bdsEnableAnalytics();
    } else if (window.posthog && typeof window.posthog.opt_in_capturing === "function") {
      window.posthog.opt_in_capturing();
    }
  } else if (window.posthog && typeof window.posthog.opt_out_capturing === "function") {
    window.posthog.opt_out_capturing();
  }
}

export function ConsentBanner() {
  const [consent, setConsent] = useState(() => readConsent());
  const [open, setOpen] = useState(() => !readConsent());
  const [analytics, setAnalytics] = useState(() => Boolean(readConsent()?.analytics));

  useEffect(() => {
    if (consent) {
      applyAnalyticsConsent(Boolean(consent.analytics));
    }
  }, [consent]);

  useEffect(() => {
    const onOpenPrefs = () => {
      const current = readConsent();
      setAnalytics(Boolean(current?.analytics));
      setOpen(true);
    };
    window.addEventListener("open-cookie-preferences", onOpenPrefs);
    return () => window.removeEventListener("open-cookie-preferences", onOpenPrefs);
  }, []);

  const saveChoice = (allowAnalytics) => {
    const record = {
      essential: true,
      analytics: Boolean(allowAnalytics),
      updated_at: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch {}
    setConsent(record);
    setAnalytics(Boolean(allowAnalytics));
    setOpen(false);
    applyAnalyticsConsent(Boolean(allowAnalytics));
  };

  if (!open) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie and privacy preferences"
      data-testid="cookie-consent-banner"
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        bottom: 16,
        zIndex: 900,
        maxWidth: 560,
        marginLeft: "auto",
        background: "#121210",
        color: "#f5f2ea",
        border: "1px solid rgba(245, 242, 234, 0.18)",
        padding: "18px 20px",
        boxShadow: "0 18px 48px rgba(0, 0, 0, 0.32)",
        fontFamily: "inherit",
      }}
    >
      <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.7, marginBottom: 6 }}>
        Privacy &amp; Cookie Preferences
      </div>
      <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "#e8e3d6" }}>
        We use essential cookies for sign-in and stay booking security. Non-essential usage analytics stay{" "}
        <strong>off by default</strong> unless you opt in. Change or withdraw consent anytime via Cookie Preferences
        in the footer. Read our{" "}
        <Link to="/privacy-policy" style={{ color: "#f5f2ea", textDecoration: "underline" }}>
          Privacy Policy
        </Link>
        .
      </p>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          marginBottom: 14,
          cursor: "pointer",
          color: "#d8d2c4",
        }}
      >
        <input
          type="checkbox"
          checked={analytics}
          onChange={(e) => setAnalytics(e.target.checked)}
          data-testid="cookie-analytics-checkbox"
        />
        <span>Allow optional usage analytics (session replay remains permanently disabled)</span>
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <button
          type="button"
          onClick={() => saveChoice(false)}
          data-testid="cookie-reject-btn"
          style={{
            background: "#26231e",
            color: "#f5f2ea",
            border: "1px solid rgba(245,242,234,0.55)",
            padding: "8px 14px",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Essential only
        </button>
        <button
          type="button"
          onClick={() => saveChoice(analytics)}
          data-testid="cookie-save-btn"
          style={{
            background: "transparent",
            color: "#f5f2ea",
            border: "1px solid rgba(245,242,234,0.4)",
            padding: "8px 14px",
            fontSize: 11,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Save preferences
        </button>
        <button
          type="button"
          onClick={() => saveChoice(true)}
          data-testid="cookie-accept-btn"
          style={{
            background: "#efe2c6",
            color: "#121210",
            border: "1px solid #efe2c6",
            padding: "8px 14px",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Accept all
        </button>
      </div>
    </aside>
  );
}
