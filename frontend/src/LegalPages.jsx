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
    "How BDSMarvel collects, stores, uses, retains, and protects personal data under India's Digital Personal Data Protection (DPDP) Act, 2023 and IT Act, 2000."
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
      <LegalSection number="01 — DATA FIDUCIARY & CONTACT" heading="Who We Are & Grievance Contact">
        <p>
          This Privacy Policy explains how <strong>BDSMarvel</strong> (operating as <strong>BDS Marvel</strong>, “we”,
          “us”, “our”) collects, processes, stores, retains, and safeguards personal data when you visit our website,
          submit a project/material enquiry, upload consultation reference files, create a guest account, or request/book
          a stay.
        </p>
        <p>
          <strong>Legal Business Name (Data Fiduciary):</strong> BDSMarvel<br />
          <strong>Principal Office Location:</strong> Jaipur, Rajasthan, India<br />
          <strong>Privacy, Support &amp; Grievance Email:</strong>{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a><br />
          <strong>Grievance Response Standard:</strong> Acknowledgement within <strong>48 hours</strong> and
          resolution within <strong>30 days</strong> of receipt.
        </p>
        <p style={{ fontSize: 13, opacity: 0.82 }}>
          <em>
            Pre-Commercial Disclosure: Full registered street address in Jaipur, dedicated customer support telephone
            number, applicable GSTIN/registration details, and named Grievance Officer details will be published here
            once finalized and before online commercial payment collection is enabled.
          </em>
        </p>
      </LegalSection>

      <LegalSection number="02 — ITEMIZED DATA & PURPOSE" heading="What Personal Data We Collect & Why">
        <p>
          We practice data minimization and collect only the personal data strictly necessary for each requested action.
          We <strong>never sell, rent, or trade</strong> your personal data to data brokers or third-party advertisers.
        </p>
        <ul style={{ paddingLeft: 20, display: "grid", gap: 10 }}>
          <li>
            <strong>Project, Material, Sample &amp; Consultation Forms:</strong> Name, email address, phone number
            (optional on general enquiries), company/studio name, city, delivery address (optional for physical samples),
            project requirements, and optional reference files (JPG, PNG, WEBP, GIF, HEIC, PDF) — processed solely to
            evaluate your brief, prepare written quotations, and coordinate sample delivery.
          </li>
          <li>
            <strong>Guest Accounts &amp; Stay Reservations:</strong> Full name, email address, phone number, check-in
            and check-out dates, guest count, and optional arrival notes — processed solely to authenticate your account,
            check availability, prevent double bookings, confirm reservations, and coordinate check-in. Passwords are
            hashed with one-way <strong>bcrypt</strong> and never stored or transmitted in plaintext.
          </li>
          <li>
            <strong>Online Payments (Only When Enabled):</strong> Card, UPI, and net-banking credentials are entered
            directly on <strong>Razorpay</strong>’s PCI-DSS compliant checkout. BDSMarvel never sees or stores your card
            number, CVV, or UPI PIN — we record only transaction/order IDs, payable amounts, and payment/refund status
            for booking reconciliation and statutory accounting.
          </li>
          <li>
            <strong>Essential Security &amp; Abuse Prevention Logs:</strong> Strictly necessary authentication session
            cookies (<code>HttpOnly</code>, <code>Secure</code>), IP-based rate-limit counters, brute-force lockout
            records, and administrative audit trails to protect accounts from unauthorized access.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="03 — THIRD-PARTY PROCESSORS & EXTERNAL RESOURCES" heading="Where Data Is Processed">
        <p>We share data only with infrastructure and service providers required to deliver this website securely:</p>
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><strong>Edge Hosting &amp; Private Media Storage:</strong> Cloudflare (Workers CDN &amp; private R2 object storage) delivering website assets and storing uploaded files securely.</li>
          <li><strong>Application Backend &amp; Database:</strong> Render (API hosting) and MongoDB Atlas (encrypted database storage for enquiries, guest accounts, and bookings).</li>
          <li><strong>Transactional Email:</strong> Resend (for booking confirmations, email verification, password resets, and enquiry alerts — strictly transactional, no unsolicited marketing blasts).</li>
          <li><strong>Payment Gateway (When Active):</strong> Razorpay Software Pvt. Ltd. for payment processing and verified refunds.</li>
          <li><strong>Optional Google Sign-In (When Enabled):</strong> Receives only the basic profile (name, email, avatar) you authorize.</li>
          <li><strong>External Web Resources:</strong> Google Fonts (typography), Unsplash / Wikimedia Commons (reference imagery), and OpenStreetMap tile servers (interactive stay maps). Loading these resources transmits standard HTTP request metadata (including your IP address) to those providers.</li>
          <li><strong>Optional Analytics:</strong> Disabled by default and loaded <strong>only</strong> if you explicitly opt in through Cookie Preferences. Session replay and keystroke recording remain permanently disabled.</li>
        </ul>
        <p>
          <strong>Cross-Border Processing:</strong> Some cloud infrastructure providers operate servers outside India
          (e.g., Asia-Pacific, EU, or US regions). Data is transferred over encrypted TLS connections in compliance with
          Section 16 of the DPDP Act, 2023 and applicable Indian regulations.
        </p>
      </LegalSection>

      <LegalSection number="04 — RETENTION & ERASURE SCHEDULE" heading="How Long We Keep Your Data">
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><strong>Project, Quote &amp; Consultation Enquiries:</strong> Retained for up to <strong>24 months</strong> to follow up on ongoing architectural timelines, or deleted earlier upon your request.</li>
          <li><strong>Uploaded Consultation Files:</strong> Retained for up to <strong>12 months</strong> unless linked to an active signed project contract.</li>
          <li><strong>Guest Accounts:</strong> Retained while your account remains active; permanently erased upon self-service account deletion or email request.</li>
          <li><strong>Booking &amp; Statutory Financial Records:</strong> Once commercial transactions occur, minimal invoice/booking records may be retained in anonymized or statutory form for up to <strong>8 years</strong> as mandated by Indian tax and accounting laws.</li>
          <li><strong>Security Rate-Limits &amp; Brute-Force Lockouts:</strong> Automatically purged via database TTL indexes within <strong>24–48 hours</strong>.</li>
        </ul>
      </LegalSection>

      <LegalSection number="05 — YOUR RIGHTS (DPDP ACT, 2023)" heading="Data Principal Rights, Consent Withdrawal & Nomination">
        <p>
          Under India’s Digital Personal Data Protection Act, 2023 (and notified rules, as commenced), you have the right
          to:
        </p>
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><strong>Access &amp; Export:</strong> Obtain a summary/export of your personal data (signed-in guests can download a JSON copy anytime from <Link to="/stays/account" style={{ textDecoration: "underline" }}>My Account</Link>).</li>
          <li><strong>Correction &amp; Updating:</strong> Request correction or completion of inaccurate personal data.</li>
          <li><strong>Erasure:</strong> Delete your guest account directly from <Link to="/stays/account" style={{ textDecoration: "underline" }}>My Account</Link>, or email <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> to erase enquiry records.</li>
          <li><strong>Withdraw Consent:</strong> Withdraw optional analytics consent anytime via <strong>Cookie Preferences</strong> in the site footer, or withdraw enquiry processing consent by emailing us (as easily as you gave it).</li>
          <li><strong>Right to Nominate (Section 14):</strong> Nominate another individual to exercise your data rights in the event of death or incapacity by writing to <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a>.</li>
          <li><strong>Grievance Redressal &amp; Escalation:</strong> Raise any privacy complaint with us first at <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> (48-hour acknowledgement; 30-day resolution). If unresolved, you may escalate to the <strong>Data Protection Board of India (DPBI)</strong> once operational under applicable law.</li>
        </ul>
      </LegalSection>

      <LegalSection number="06 — SECURITY & BREACH NOTIFICATION" heading="How We Protect Your Data">
        <p>
          We maintain reasonable technical and organizational security safeguards including HTTPS/TLS encryption in
          transit, bcrypt password hashing, <code>HttpOnly</code> session cookies, private bucket isolation for uploaded
          files, persistent progressive brute-force lockouts, and optional TOTP two-factor authentication for staff. In
          the event of a personal data breach affecting your data, we will notify affected individuals and relevant
          authorities (including the Data Protection Board of India and CERT-In, as applicable) within statutory
          timelines.
        </p>
      </LegalSection>

      <LegalSection number="07 — CHILDREN'S DATA" heading="18+ Eligibility">
        <p>
          Our design, construction, material supply, and stay services are intended solely for individuals aged{" "}
          <strong>18 years or older</strong>. We do not knowingly collect personal data from children under 18 without
          verifiable parental consent, and we do not engage in behavioral tracking or targeted advertising directed at
          children. If you believe a minor has submitted data, email{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> for prompt
          deletion.
        </p>
      </LegalSection>
    </LegalShell>
  );
}

export function TermsPage() {
  usePageMeta(
    "Terms & Conditions | BDSM · BDS Marvel",
    "Terms governing use of the BDSMarvel website, design & material enquiries, intellectual property, liability, and stay reservations under Indian law."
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
      <LegalSection number="01 — SCOPE & ELIGIBILITY" heading="Acceptance of Terms">
        <p>
          By accessing or using this website operated by <strong>BDSMarvel</strong> (Jaipur, Rajasthan, India; trading
          as <strong>BDS Marvel</strong>), submitting an enquiry, or placing a stay booking, you confirm that you are
          at least <strong>18 years of age</strong> and legally competent to contract under the Indian Contract Act,
          1872, and that you agree to these Terms &amp; Conditions, our{" "}
          <Link to="/privacy-policy" style={{ textDecoration: "underline" }}>Privacy Policy</Link>, and our{" "}
          <Link to="/refund-policy" style={{ textDecoration: "underline" }}>Refund &amp; Cancellation Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection number="02 — INDICATIVE VISUALS, STONE & QUOTATIONS" heading="Natural Variations & Written Contracts">
        <p>
          Catalogue photographs, 3D visualizations, project case studies, stay galleries, and approximate city-level map
          pins on this website are provided for indicative illustration only. Natural marble, sandstone, granite, lime
          plaster, and timber inherently vary in veining, grain, shade, and texture. No website listing constitutes a
          binding commercial offer; final pricing, GST, country of origin, technical specifications, lead times,
          warranties, and delivery/installation obligations are binding solely when confirmed in a written quotation or
          project contract signed with BDSMarvel.
        </p>
      </LegalSection>

      <LegalSection number="03 — STAY BOOKINGS" heading="Reservations, Pricing & House Rules">
        <ul style={{ paddingLeft: 20, display: "grid", gap: 8 }}>
          <li>All stay totals are computed exclusively on our backend server from the published nightly tariff and selected dates — client-modified prices are rejected.</li>
          <li>
            <strong>Request-to-Book Stays:</strong> Submitting a booking request does not create a confirmed
            reservation until reviewed and confirmed by our host team (typically within one working day).
          </li>
          <li>
            <strong>Instant Bookings (when online payment is enabled):</strong> Confirmed upon server-verified Razorpay
            payment and availability lock. If two simultaneous requests collide after payment, the conflicting booking
            is flagged immediately for a 100% refund.
          </li>
          <li>
            <strong>Check-in &amp; Conduct:</strong> Guests must respect published occupancy limits, check-in/check-out
            hours (2:00 PM / 11:00 AM), quiet hours (10:00 PM – 7:00 AM), non-smoking rules, and present valid
            government-issued photo identification (Aadhaar, Passport, Driving Licence, or Voter ID) for all adult
            guests at check-in as required by local Indian hospitality regulations.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="04 — USER SUBMISSIONS & FILE UPLOADS" heading="Your Responsibility for Uploaded Content">
        <p>
          When uploading drawings, floor plans, or reference images via consultation forms, you represent that you own
          or have permission to share those files and that they are free from viruses, malware, or unlawful material.
          You grant BDSMarvel a limited, revocable license to review those files solely to evaluate and respond to your
          project brief.
        </p>
      </LegalSection>

      <LegalSection number="05 — INTELLECTUAL PROPERTY & TAKEDOWN" heading="Site Content, Brand Marks & Copyright Notice">
        <p>
          All original text, design layouts, custom photography, and BDSMarvel brand assets remain the intellectual
          property of BDSMarvel or its respective licensors. Third-party trademarks, client marks, or licensed stock
          photographs displayed on this website belong solely to their respective owners and are shown strictly for
          factual portfolio/illustrative reference without implying ongoing endorsement.
        </p>
        <p>
          <strong>Good-Faith Takedown Procedure:</strong> If you are a copyright or trademark owner and believe any
          image, logo, or reference on this website should be credited differently or removed, email{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> with the
          page URL and details — we acknowledge notices within <strong>48 hours</strong> and promptly remove or correct
          verified items.
        </p>
      </LegalSection>

      <LegalSection number="06 — PROHIBITED CONDUCT" heading="Acceptable Use & Security">
        <p>
          You must not attempt unauthorized access to administrative interfaces, run automated brute-force or scraping
          tools, inject scripts or malicious payloads, tamper with booking prices/payments, impersonate others, or
          interfere with site availability. We reserve the right to block IPs, suspend accounts, and report malicious
          security incidents under the Information Technology Act, 2000.
        </p>
      </LegalSection>

      <LegalSection number="07 — DISCLAIMERS, LIABILITY & FORCE MAJEURE" heading="Limitation of Liability">
        <p>
          This website is provided on an “as is” and “as available” basis without implied warranties of uninterrupted
          availability or fitness for a particular purpose. To the maximum extent permitted by applicable Indian law,
          BDSMarvel shall not be liable for indirect, incidental, special, or consequential damages arising from website
          use, temporary downtime, or third-party service outages (including hosting, map tiles, or payment networks).
          Where liability cannot be excluded, BDSMarvel’s aggregate liability for any website-placed booking or service
          shall not exceed the total amount actually paid by you to BDSMarvel for that specific booking or order.
          Nothing in these Terms limits or excludes non-waivable statutory rights available to consumers under the
          Consumer Protection Act, 2019.
        </p>
        <p>
          <strong>Force Majeure:</strong> Neither party is liable for delays or inability to perform caused by events
          beyond reasonable control, including severe weather, natural disasters, quarry/transport disruptions, power or
          internet outages, strikes, pandemics, or government orders.
        </p>
      </LegalSection>

      <LegalSection number="08 — GOVERNING LAW & DISPUTES" heading="Jurisdiction & Grievance Contact">
        <p>
          These Terms are governed by the laws of <strong>India</strong>. Subject to mandatory consumer forum
          jurisdiction available to eligible consumers under the Consumer Protection Act, 2019, courts located in{" "}
          <strong>Jaipur, Rajasthan, India</strong> shall have exclusive jurisdiction over disputes arising out of
          these Terms. Please raise any concern first with <strong>BDSMarvel</strong> at{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> so we
          can resolve it amicably within 30 days.
        </p>
      </LegalSection>
    </LegalShell>
  );
}

export function RefundPolicyPage() {
  usePageMeta(
    "Refund & Cancellation Policy | BDSM · BDS Marvel",
    "Cancellation windows, no-show terms, GST handling, refund timelines, and custom order policies for BDSMarvel stays and materials."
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
            <strong>No-Show or Early Checkout:</strong> Failure to arrive on the check-in date without prior written
            notice, or voluntary early departure after check-in, is non-refundable unless agreed otherwise in writing by
            BDSMarvel.
          </li>
          <li>
            <strong>Host Decline or Simultaneous Date Conflict:</strong> If a paid booking request is declined by the
            host or encounters a simultaneous date collision, <strong>100% of the paid amount</strong> is refunded.
          </li>
          <li>
            <strong>Unpaid Booking Requests:</strong> Requests submitted while online payment is disabled collect{" "}
            <strong>₹0</strong> and may be cancelled at no cost anytime by emailing{" "}
            <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> with
            your booking reference.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="02 — REFUND TIMELINE & TAXES" heading="How & When Refunds Arrive">
        <p>
          Approved refunds for online payments are initiated back to the <strong>original payment method</strong> via
          Razorpay within <strong>2–3 working days</strong> of approval, and typically reflect in your bank account,
          card, or UPI statement within <strong>5–7 working days</strong> depending on your bank’s settlement cycle.
          Where GST was collected on a refunded tariff component, the corresponding tax credit/adjustment is processed
          in line with Indian GST invoicing rules.
        </p>
      </LegalSection>

      <LegalSection number="03 — BESPOKE MATERIALS & DESIGN SERVICES" heading="Custom Stone, Flooring, Origin & Turnkey Contracts">
        <p>
          Custom-quarried stone slabs, cut-to-size marble/inlay work, bespoke furniture, flooring supply, and turnkey
          construction engagements are fabricated to project-specific measurements. Every written quotation specifies
          exact pricing, GST, <strong>country of origin</strong> (Indian quarries/workshops or named imported origin,
          per Consumer Protection E-Commerce Rules, 2020), milestone schedules, cancellation deductions once fabrication
          commences, and defect-rectification procedures.
        </p>
      </LegalSection>

      <LegalSection number="04 — CANCELLATIONS, REFUNDS & DISPUTES" heading="Support & Pre-Chargeback Resolution">
        <p>
          To cancel a stay, request a refund, or report a billing discrepancy, please email{" "}
          <a href="mailto:info@bdsmarvel.com" style={{ textDecoration: "underline" }}>info@bdsmarvel.com</a> with your
          booking reference (e.g., <code>BDS-XXXXXX</code>) and registered email address before initiating a bank
          chargeback. We acknowledge all billing grievances within <strong>48 hours</strong> and aim to resolve them
          within <strong>7–30 days</strong>.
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
                  border: "1px solid rgba(244,239,230,0.18)",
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
