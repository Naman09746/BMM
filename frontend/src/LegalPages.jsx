import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ContactTrigger, stayTiers, stays, usePageMeta } from "./App";
import { useLiveStays } from "./contentStore";
import { inr, priceNum } from "./stays/data";

function LegalShell({ kicker, eyebrow, title, emphasis, updated, children, testId }) {
  return (
    <main className="about-page legal-page" data-testid={testId}>
      <section className="about-hero">
        <div className="detail-kicker">
          <span>BDSM · {kicker}</span>
          <Link to="/" state={{ restore: true }}>BACK HOME</Link>
        </div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>
          {title}
          <br />
          <em>{emphasis}</em>
        </h1>
        {updated && (
          <p style={{ marginTop: 18, fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7 }}>
            Last updated: {updated}
          </p>
        )}
      </section>
      <section className="about-principles" style={{ maxWidth: 920 }}>
        {children}
      </section>
    </main>
  );
}

function LegalSection({ number, heading, children }) {
  return (
    <div style={{ marginBottom: 40, paddingBottom: 32, borderBottom: "1px solid rgba(244,239,230,0.14)" }}>
      <span className="section-index" style={{ display: "block", marginBottom: 10 }}>{number}</span>
      <h2 style={{ fontSize: "clamp(24px, 3vw, 34px)", lineHeight: 1.15, marginBottom: 14, fontWeight: 500 }}>{heading}</h2>
      <div style={{ fontSize: 15, lineHeight: 1.7, opacity: 0.88, display: "grid", gap: 12 }}>{children}</div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  usePageMeta(
    "Privacy Policy | BDSM · BDS Marvel",
    "How BDS Marvel collects, stores, uses, and protects your personal data across enquiries, consultations, and stay bookings under Indian data protection law."
  );

  return (
    <LegalShell
      kicker="PRIVACY POLICY"
      eyebrow="DATA PROTECTION & PRIVACY"
      title="Privacy"
      emphasis="Policy."
      updated="December 2026"
      testId="privacy-policy-page"
    >
      <LegalSection number="01 — WHO WE ARE" heading="Data Fiduciary & Business Contact">
        <p>
          This Privacy Policy explains how <strong>BDSMarvel</strong> (operating as <strong>BDS Marvel</strong>, “we”,
          “us”, “our”) collects, uses, stores, and protects personal information when you browse our website, submit a
          project/material enquiry, upload a consultation reference file, or book a stay.
        </p>
        <p>
          <strong>Legal Business Name:</strong> BDSMarvel<br />
          <strong>Office Location:</strong> Jaipur, Rajasthan, India<br />
          <strong>Support &amp; Privacy Contact:</strong>{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a>
        </p>
        <p style={{ fontSize: 13, opacity: 0.8 }}>
          <em>
            Notice: Full registered street address in Jaipur, customer support telephone number, applicable
            GSTIN/registration details, and named Grievance Officer contact details will be published here once
            finalized and before accepting online commercial payments.
          </em>
        </p>
      </LegalSection>

      <LegalSection number="02 — DATA WE COLLECT" heading="Personal Data Collected & Purpose">
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li>
            <strong>Project, Material &amp; Consultation Forms:</strong> Name, email address, phone number (optional on
            some forms), company/studio name, city, shipping address (for sample requests), project requirements, and
            optional reference files (JPG, PNG, WEBP, GIF, HEIC, PDF) strictly to respond to your enquiry and provide
            quotes.
          </li>
          <li>
            <strong>Guest Accounts &amp; Stay Bookings:</strong> Name, email address, phone number, check-in/check-out
            dates, guest counts, and stay notes to create your account, prevent double bookings, confirm reservations,
            and coordinate check-in. Passwords are stored using one-way bcrypt hashing and never in plaintext.
          </li>
          <li>
            <strong>Payments:</strong> When online payments are enabled, card/UPI details are handled directly by{" "}
            <strong>Razorpay</strong>. BDS Marvel never sees or stores your card number, CVV, or UPI PIN — we store
            only payment references, order IDs, amounts, and payment/refund statuses for accounting and reconciliation.
          </li>
          <li>
            <strong>Security &amp; Essential Cookies:</strong> Essential HttpOnly authentication cookies and IP-based
            rate-limiting/lockout records (auto-expiring after 24 hours) to protect accounts and prevent abuse.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="03 — THIRD-PARTY PROCESSORS" heading="Service Providers & External Resources">
        <p>We share data only with essential service providers required to operate the website:</p>
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><strong>Database &amp; Hosting Infrastructure:</strong> MongoDB Atlas / hosting providers storing enquiries, accounts, and bookings.</li>
          <li><strong>Transactional Email:</strong> Resend / configured email relay for booking confirmations and enquiry notifications.</li>
          <li><strong>Payment Gateway:</strong> Razorpay Software Pvt. Ltd. (when online payments are active).</li>
          <li><strong>Interactive Maps:</strong> OpenStreetMap tile servers on stay location maps.</li>
          <li><strong>Optional Analytics:</strong> Loaded only if you explicitly grant analytics consent via Cookie Preferences.</li>
        </ul>
      </LegalSection>

      <LegalSection number="04 — RETENTION & YOUR RIGHTS" heading="Data Principal Rights (DPDP Act, 2023)">
        <p>
          Subject to applicable Indian law (including the Digital Personal Data Protection Act, 2023 once commenced and
          applicable rules), you have the right to access your personal data, request correction, withdraw consent for
          non-essential analytics, and request erasure of your account.
        </p>
        <p>
          Signed-in guests can export their profile and booking data or delete their account directly from{" "}
          <Link to="/stays/account" style={{ textDecoration: "underline" }}>My Account</Link>. Note that statutory
          booking/tax transaction records may be retained in anonymized form where required by Indian accounting and
          tax laws. For enquiry deletion or grievance requests, email{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a>.
        </p>
      </LegalSection>

      <LegalSection number="05 — CHILDREN'S DATA" heading="Age Eligibility">
        <p>
          Our design, construction, material supply, and stay booking services are intended for adults aged 18 years or
          older. We do not knowingly solicit or collect personal data from children under 18 without verifiable parental
          consent.
        </p>
      </LegalSection>
    </LegalShell>
  );
}

export function TermsPage() {
  usePageMeta(
    "Terms & Conditions | BDSM · BDS Marvel",
    "Terms governing use of the BDS Marvel website, design & material enquiries, and stay reservations."
  );

  return (
    <LegalShell
      kicker="TERMS & CONDITIONS"
      eyebrow="LEGAL TERMS"
      title="Terms &"
      emphasis="Conditions."
      updated="December 2026"
      testId="terms-page"
    >
      <LegalSection number="01 — SCOPE" heading="Acceptance of Terms">
        <p>
          By accessing or using this website operated by <strong>BDSMarvel</strong> (Jaipur, Rajasthan, India; trading
          as <strong>BDS Marvel</strong>), submitting an enquiry, or placing a stay booking, you agree to these Terms
          &amp; Conditions and our{" "}
          <Link to="/privacy-policy" style={{ textDecoration: "underline" }}>Privacy Policy</Link> and{" "}
          <Link to="/refund-policy" style={{ textDecoration: "underline" }}>Refund &amp; Cancellation Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection number="02 — DESIGN, STONE & CONSTRUCTION ENQUIRIES" heading="Quotes, Samples & Custom Fabrication">
        <p>
          Catalogue listings, material photos, and project galleries are indicative references. Because marble,
          sandstone, granite, and natural timber vary inherently in veining and tone, final specifications, pricing,
          GST, delivery schedules, and site installation scope are confirmed solely in a written project quotation or
          contract signed with BDS Marvel.
        </p>
      </LegalSection>

      <LegalSection number="03 — STAY BOOKINGS" heading="Reservations, Pricing & House Rules">
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li>All stay totals are calculated exclusively on our server from the published nightly rate and stay duration.</li>
          <li>
            <strong>Request-to-Book Stays:</strong> Submitting a request does not guarantee a confirmed reservation
            until reviewed and approved by our host team (typically within one working day).
          </li>
          <li>
            <strong>Instant Bookings (when online payment is enabled):</strong> Confirmed upon verified Razorpay payment
            and date availability lock. If simultaneous bookings collide after payment, the later booking is flagged for
            prompt full refund.
          </li>
          <li>
            Guests must comply with published maximum guest capacity, check-in/check-out timings (2:00 PM / 11:00 AM),
            quiet hours (10:00 PM – 7:00 AM), and applicable Indian government photo ID verification at check-in.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="04 — INTELLECTUAL PROPERTY & ACCEPTABLE USE" heading="Site Content & Restrictions">
        <p>
          All original photography, text, layout designs, and brand assets on this website remain the property of BDS
          Marvel or respective licensors. Automated scraping, unauthorized access attempts, payment tampering, or upload
          of malicious files is strictly prohibited.
        </p>
      </LegalSection>

      <LegalSection number="05 — GOVERNING LAW" heading="Jurisdiction & Contact">
        <p>
          These terms are governed by the laws of India. Any disputes are subject to the jurisdiction of competent
          courts in India. Questions may be directed to <strong>BDSMarvel</strong> (Jaipur, Rajasthan, India) at{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a>.
        </p>
      </LegalSection>
    </LegalShell>
  );
}

export function RefundPolicyPage() {
  usePageMeta(
    "Refund & Cancellation Policy | BDSM · BDS Marvel",
    "Cancellation windows, refund eligibility, and processing timelines for BDS Marvel stay bookings and custom material orders."
  );

  return (
    <LegalShell
      kicker="REFUND & CANCELLATION"
      eyebrow="TRANSPARENT POLICIES"
      title="Refund &"
      emphasis="Cancellation."
      updated="December 2026"
      testId="refund-policy-page"
    >
      <LegalSection number="01 — STAY CANCELLATIONS" heading="Standard Stay Cancellation Schedule">
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li>
            <strong>More than 7 days before check-in:</strong> Free cancellation — 100% refund of any online amount paid.
          </li>
          <li>
            <strong>Within 7 days of check-in:</strong> The first night’s tariff is non-refundable; any remaining balance
            paid for additional nights is refunded.
          </li>
          <li>
            <strong>Host Decline or Payment Conflict:</strong> If a paid booking request is declined by the host or
            encounters a simultaneous date conflict, 100% of the paid amount is refunded.
          </li>
          <li>
            <strong>Unpaid Booking Requests:</strong> Requests submitted when online payment is disabled collect no
            charge and may be cancelled at no cost by emailing{" "}
            <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> with
            your booking reference.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="02 — REFUND PROCESSING TIMELINE" heading="How & When Refunds Arrive">
        <p>
          Approved refunds for online payments are initiated back to the original payment method via Razorpay within
          2–3 working days of approval, and typically reflect in your bank account, card, or UPI statement within{" "}
          <strong>5–7 working days</strong> depending on your bank’s settlement cycle.
        </p>
      </LegalSection>

      <LegalSection number="03 — BESPOKE MATERIALS & DESIGN SERVICES" heading="Custom Stone, Flooring & Turnkey Contracts">
        <p>
          Custom-quarried stone slabs, cut-to-size marble/inlay work, bespoke furniture, and turnkey construction
          engagements are governed by the milestone schedule, cancellation terms, and defect-rectification clauses
          stated in your signed project quotation.
        </p>
      </LegalSection>

      <LegalSection number="04 — REQUESTING A CANCELLATION OR REFUND" heading="Support Contact">
        <p>
          To cancel a stay or check refund status, email{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> with your
          booking reference (e.g., <code>BDS-XXXXXX</code>) and registered email address.
        </p>
      </LegalSection>
    </LegalShell>
  );
}

export function PricingPage() {
  usePageMeta(
    "Pricing | BDSM · BDS Marvel",
    "Transparent nightly stay pricing across Premium, Mid, and Budget-friendly tiers, plus how design, stone, flooring, and construction quotes are structured."
  );
  const liveStays = useLiveStays();
  const pool = Array.isArray(liveStays) && liveStays.length > 0 ? liveStays : stays;

  return (
    <LegalShell
      kicker="PRICING"
      eyebrow="TRANSPARENT PRICING"
      title="Clear rates,"
      emphasis="no hidden fees."
      updated="December 2026"
      testId="pricing-page"
    >
      <LegalSection number="01 — LIVING STUDIO & STAYS" heading="Nightly Stay Categories (INR)">
        <p>
          Every stay displays its exact nightly rate in Indian Rupees (INR) before checkout. BDS Marvel charges{" "}
          <strong>₹0 platform or convenience fees</strong>. Applicable GST / statutory taxes (if applicable for your
          tariff slab) are clearly stated before confirmation.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 18, marginTop: 12 }}>
          {stayTiers.map((tier) => {
            const tierItems = pool.filter((s) => s.tier === tier.name && s.is_active !== false);
            const prices = tierItems
              .map((s) => (Number(s.nightly) > 0 ? Number(s.nightly) : priceNum(s.price)))
              .filter((n) => n > 0);
            const minPrice = prices.length ? Math.min(...prices) : null;
            const maxPrice = prices.length ? Math.max(...prices) : null;
            return (
              <div
                key={tier.slug}
                style={{
                  border: "1px solid rgba(10,10,10,0.16)",
                  padding: 20,
                  display: "grid",
                  gap: 8,
                  alignContent: "start",
                }}
              >
                <span className="section-index">{tier.name.toUpperCase()}</span>
                <strong style={{ fontSize: 22, fontWeight: 500 }}>
                  {minPrice && maxPrice
                    ? minPrice === maxPrice
                      ? `${inr(minPrice)} / night`
                      : `${inr(minPrice)} – ${inr(maxPrice)} / night`
                    : "Custom rate"}
                </strong>
                <p style={{ fontSize: 13, lineHeight: 1.5, margin: 0 }}>{tier.copy}</p>
                <Link to={`/stays/${tier.slug}`} style={{ marginTop: 8, fontSize: 12, textDecoration: "underline", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  Explore {tier.name} stays <ArrowUpRight size={13} />
                </Link>
              </div>
            );
          })}
        </div>
      </LegalSection>

      <LegalSection number="02 — MATERIAL SUPPLY, DESIGN & TURNKEY CONSTRUCTION" heading="Project-Based Quotations">
        <p>
          Because architectural stone, SPC/engineered wood flooring, bespoke furniture, interior design, and turnkey
          construction depend on site area, material grade, finish, and city logistics, these services are priced via
          itemized written quotations after reviewing your brief or site drawings.
        </p>
        <ul style={{ paddingLeft: 20, display: "grid", gap: 6 }}>
          <li><strong>Initial Consultation &amp; Catalogue Quote:</strong> Free — reply within one working day.</li>
          <li><strong>Material Samples:</strong> Quoted upfront with courier charges (where applicable) prior to dispatch.</li>
          <li><strong>Turnkey Build / Interiors:</strong> Milestone-based billing with explicit GST breakdown on tax invoices.</li>
        </ul>
        <div style={{ marginTop: 12 }}>
          <ContactTrigger className="np-btn np-btn--solid" testId="pricing-quote-cta">
            REQUEST A PROJECT QUOTE
          </ContactTrigger>
        </div>
      </LegalSection>
    </LegalShell>
  );
}

export function NotFoundPage() {
  usePageMeta("Page Not Found | BDSM · BDS Marvel", "The page you requested could not be found on BDS Marvel.");
  return (
    <main className="about-page" data-testid="not-found-page" style={{ minHeight: "65vh", display: "grid", placeItems: "center", padding: "120px 24px 80px" }}>
      <div style={{ maxWidth: 520, textAlign: "center" }}>
        <span className="section-index">404 — NOT FOUND</span>
        <h1 style={{ fontSize: "clamp(38px, 6vw, 64px)", margin: "14px 0" }}>Page not found.</h1>
        <p style={{ opacity: 0.78, marginBottom: 28, lineHeight: 1.6 }}>
          The page you are looking for may have moved or does not exist. Explore our studio, material catalogue, or stays instead.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/" className="np-btn np-btn--solid">GO HOME <ArrowUpRight size={15} /></Link>
          <Link to="/stays" className="np-btn np-btn--ghost">EXPLORE STAYS <ArrowUpRight size={15} /></Link>
        </div>
      </div>
    </main>
  );
}
