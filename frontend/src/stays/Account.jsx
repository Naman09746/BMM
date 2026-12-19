import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarCheck, Download, Heart, Loader2, LogOut, MapPin, Shield, Trash2, User, X } from "lucide-react";
import { fmtRange, getStay, getStays, img, inr } from "./data";
import { api, clearAuthToken, useAuth, useStays } from "./store";
import { AuthPanel } from "./Auth";
import { ListingCard } from "./Listing";
import { usePageTitle } from "./usePageTitle";

const STATUS_LABEL = { confirmed: "Confirmed", requested: "Awaiting host", declined: "Declined", cancelled: "Cancelled" };

function BookedCard({ b }) {
  const stay = getStay(b.stay_slug);
  const confirmed = b.status === "confirmed";
  return (
    <Link to={`/stays/trips/${b.id}`} state={{ booking: b }} className="sx-tripcard" data-testid={`account-booking-${b.id}`}>
      {stay && <img src={img(stay.hero, 600)} alt={b.stay} className="sx-tripcard__media" />}
      <div className="sx-tripcard__body">
        <div className="sx-tripcard__top">
          <h3>{b.stay}</h3>
          <span className={`sx-pilltag ${confirmed ? "" : "sx-pilltag--muted"}`}>{STATUS_LABEL[b.status] || b.status}</span>
        </div>
        <div className="sx-tripcard__meta"><span>{fmtRange(b.check_in, b.check_out)}</span><span>·</span><span>{b.nights} night{b.nights > 1 ? "s" : ""}</span></div>
        <div className="sx-tripcard__foot"><span className="sx-tripcard__total">{inr(b.total)}</span><span className="sx-muted sx-tripcard__ref">Ref {b.reference}</span></div>
      </div>
    </Link>
  );
}

export default function Account() {
  usePageTitle("My account | BDSM Stays");
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = location.state?.from;
  const returnTo = (typeof rawFrom === "string" && rawFrom.startsWith("/") && !rawFrom.startsWith("//")) ? rawFrom : "/stays";
  const { user, setUser, logout } = useAuth();
  const { favs, search } = useStays();
  const [state, setState] = useState({ trips: [], loading: true, error: "" });
  const [privacyState, setPrivacyState] = useState({ busy: false, error: "", message: "" });

  const exportData = async () => {
    setPrivacyState({ busy: true, error: "", message: "" });
    try {
      const payload = await api("/auth/me/export");
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bdsmarvel-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setPrivacyState({ busy: false, error: "", message: "Your personal data export has been downloaded." });
    } catch (e) {
      setPrivacyState({ busy: false, error: e.message || "Could not export data.", message: "" });
    }
  };

  const resendVerification = async () => {
    setPrivacyState({ busy: true, error: "", message: "" });
    try {
      const res = await api("/auth/resend-verification", { method: "POST" });
      setPrivacyState({ busy: false, error: "", message: res.message || "Verification email sent." });
    } catch (e) {
      setPrivacyState({ busy: false, error: e.message || "Could not send verification email.", message: "" });
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm("Delete your BDS Marvel guest account permanently? Your personal contact details will be removed while anonymized booking records required by law are retained.")) {
      return;
    }
    setPrivacyState({ busy: true, error: "", message: "" });
    try {
      await api("/auth/me", { method: "DELETE" });
      clearAuthToken();
      setUser(false);
      navigate("/");
    } catch (e) {
      setPrivacyState({ busy: false, error: e.message || "Could not delete account.", message: "" });
    }
  };

  useEffect(() => {
    if (user === null) return;
    if (user === false) { setState({ trips: [], loading: false, error: "" }); return; }
    let live = true;
    api("/stays/bookings/mine")
      .then((trips) => live && setState({ trips: Array.isArray(trips) ? trips : [], loading: false, error: "" }))
      .catch((e) => live && setState({ trips: [], loading: false, error: e.message }));
    return () => { live = false; };
  }, [user]);

  if (user === null) return <main className="sx-page sx-center"><Loader2 size={28} className="sx-spin" /></main>;

  if (user === false) return (
    <main className="sx-page sx-center">
      <button type="button" className="sx-auth-close" onClick={() => navigate(returnTo)} aria-label="Close" data-testid="account-login-close"><X size={22} /></button>
      <div className="sx-empty" data-testid="account-login">
        <h2>Sign in to BDSM Stays</h2>
        <p>Log in to see your profile, saved places and booked stays.</p>
        <AuthPanel returnTo={returnTo} onDone={() => navigate(returnTo)} />
      </div>
    </main>
  );

  const saved = getStays().filter((s) => favs.includes(s.slug));
  const memberSince = user.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : null;

  return (
    <main className="sx-page sx-page--account" data-testid="account-page">
      <motion.div className="sx-wrap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <header className="sx-acct-head">
          <div className="sx-acct-ava" aria-hidden="true">{user.picture ? <img src={user.picture} alt="" /> : (user.name || user.email || "G").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</div>
          <div>
            <h1>My account</h1>
            <p className="sx-muted">Welcome back, {user.name?.split(" ")[0] || "traveller"}.</p>
          </div>
          <button type="button" className="sx-btn sx-btn--outline sx-acct-logout" onClick={async () => { await logout(); }} data-testid="account-logout"><LogOut size={15} /> Log out</button>
        </header>

        <section className="sx-dsec" data-testid="account-profile">
          <h2><User size={18} /> Profile details</h2>
          <div className="sx-acct-grid">
            <div className="sx-acct-field"><dt>Name</dt><dd data-testid="account-name">{user.name || "—"}</dd></div>
            <div className="sx-acct-field"><dt>Email</dt><dd data-testid="account-email">{user.email}{user.email_verified === true && <span className="sx-pilltag" style={{ marginLeft: 8 }}>Verified</span>}{user.email_verified === false && <span className="sx-pilltag sx-pilltag--muted" style={{ marginLeft: 8 }}>Unverified</span>}</dd></div>
            {memberSince && <div className="sx-acct-field"><dt>Member since</dt><dd>{memberSince}</dd></div>}
            <div className="sx-acct-field"><dt>Account type</dt><dd style={{ textTransform: "capitalize" }}>{user.role || "guest"}</dd></div>
          </div>
          {user.email_verified === false && (
            <div style={{ marginTop: 12 }}>
              <button type="button" className="sx-btn sx-btn--outline" onClick={resendVerification} disabled={privacyState.busy} data-testid="account-resend-verify">
                Resend verification email
              </button>
            </div>
          )}
          {user.role === "admin" && (
            <div style={{ marginTop: 20 }}>
              <Link className="sx-btn sx-btn--primary" to="/owner" data-testid="account-owner-dashboard-link">
                Go to Owner / Admin Dashboard →
              </Link>
            </div>
          )}
        </section>

        <section className="sx-dsec" data-testid="account-saved">
          <h2><Heart size={18} /> Saved places <span className="sx-muted">({saved.length})</span></h2>
          {saved.length
            ? <div className="sx-trips-grid">{saved.map((s) => <ListingCard key={s.slug} stay={s} search={search} variant="grid" />)}</div>
            : <p className="sx-muted sx-trips-none">No saved places yet. Tap the <Heart size={13} style={{ verticalAlign: "-2px" }} /> on any stay to save it. <Link to="/stays" data-testid="account-saved-explore">Browse stays →</Link></p>}
        </section>

        <section className="sx-dsec" data-testid="account-booked">
          <h2><CalendarCheck size={18} /> Booked places</h2>
          {state.loading ? <p className="sx-muted sx-trips-none"><Loader2 size={15} className="sx-spin" style={{ verticalAlign: "-2px" }} /> Loading your bookings…</p>
            : state.error ? <p className="sx-error" role="alert">{state.error}</p>
              : state.trips.length ? <div className="sx-trips-grid">{state.trips.map((b) => <BookedCard key={b.id} b={b} />)}</div>
                : <p className="sx-muted sx-trips-none">No bookings yet. <Link to="/stays" data-testid="account-booked-explore">Find a stay →</Link></p>}
          {state.trips.length > 0 && <div style={{ marginTop: 14 }}><Link className="sx-btn sx-btn--outline" to="/stays/trips" data-testid="account-all-trips"><MapPin size={14} /> View all trips</Link></div>}
        </section>

        <section className="sx-dsec" data-testid="account-privacy">
          <h2><Shield size={18} /> Privacy &amp; data controls</h2>
          <p className="sx-muted">Export a copy of your profile and booking records, or request deletion of your guest account.</p>
          {privacyState.message && <p className="sx-note" role="status">{privacyState.message}</p>}
          {privacyState.error && <p className="sx-error" role="alert">{privacyState.error}</p>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button type="button" className="sx-btn sx-btn--outline" onClick={exportData} disabled={privacyState.busy} data-testid="account-export-data">
              <Download size={14} /> Export my data (JSON)
            </button>
            {user.role !== "admin" && (
              <button type="button" className="sx-btn sx-btn--outline" onClick={deleteAccount} disabled={privacyState.busy} data-testid="account-delete" style={{ borderColor: "#b91c1c", color: "#b91c1c" }}>
                <Trash2 size={14} /> Delete my account
              </button>
            )}
          </div>
        </section>
      </motion.div>
    </main>
  );
}
