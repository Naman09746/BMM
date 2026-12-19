"""Comprehensive automated security, billing, privacy, concurrency, and HTTP regression suite.

Exercises the real FastAPI `app` (including middleware, routing, Pydantic validation,
CORS/Origin guard, auth/RBAC/IDOR, upload isolation, SVG XSS defense, Razorpay verification,
CMS cache invalidation, and DPDP data-export/erasure) against an in-memory MongoDB double.
"""
import copy
import hashlib
import hmac
import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import server  # noqa: E402


def _matches_query(doc: dict, query: dict) -> bool:
    if not query:
        return True
    for key, cond in query.items():
        if key == "$or":
            if not any(_matches_query(doc, branch) for branch in cond):
                return False
            continue
        val = doc.get(key)
        if isinstance(cond, dict):
            for op, expected in cond.items():
                if op == "$ne":
                    if val == expected:
                        return False
                elif op == "$lt":
                    if val is None or not (val < expected):
                        return False
                elif op == "$gt":
                    if val is None or not (val > expected):
                        return False
                elif op == "$gte":
                    if val is None or not (val >= expected):
                        return False
                elif op == "$in":
                    if val not in expected:
                        return False
                elif op == "$exists":
                    if (key in doc) != bool(expected):
                        return False
                elif op == "$regex":
                    import re
                    flags = re.I if cond.get("$options") == "i" else 0
                    if not isinstance(val, str) or not re.search(expected, val, flags):
                        return False
                elif op == "$options":
                    continue
        else:
            if val != cond:
                return False
    return True


def _apply_projection(doc: dict, projection: dict | None) -> dict:
    out = copy.deepcopy(doc)
    if not projection:
        return out
    includes = [k for k, v in projection.items() if v == 1]
    excludes = [k for k, v in projection.items() if v == 0]
    if includes:
        res = {k: out[k] for k in includes if k in out}
        if "_id" in out and projection.get("_id", 1) != 0:
            res["_id"] = out["_id"]
        return res
    for k in excludes:
        out.pop(k, None)
    return out


class FakeCursor:
    def __init__(self, docs):
        self._docs = list(docs)

    def sort(self, field, direction=1):
        self._docs.sort(key=lambda d: str(d.get(field, "")), reverse=(direction == -1))
        return self

    def limit(self, n):
        self._docs = self._docs[:n]
        return self

    async def to_list(self, n):
        return copy.deepcopy(self._docs[:n])


class FakeCollection:
    def __init__(self, unique_fields=None):
        self.docs = []
        self.unique_fields = set(unique_fields or [])

    async def insert_one(self, doc):
        entry = copy.deepcopy(doc)
        entry.setdefault("_id", entry.get("id") or f"oid_{len(self.docs) + 1}")
        for uf in self.unique_fields:
            if uf in entry and any(d.get(uf) == entry[uf] for d in self.docs):
                raise server.DuplicateKeyError(f"duplicate {uf}")
        self.docs.append(entry)
        return SimpleNamespace(inserted_id=entry["_id"])

    async def find_one(self, query, projection=None):
        for d in self.docs:
            if _matches_query(d, query):
                return _apply_projection(d, projection)
        return None

    def find(self, query=None, projection=None):
        matched = [_apply_projection(d, projection) for d in self.docs if _matches_query(d, query or {})]
        return FakeCursor(matched)

    async def count_documents(self, query=None):
        return sum(1 for d in self.docs if _matches_query(d, query or {}))

    async def update_one(self, query, update, upsert=False):
        for d in self.docs:
            if _matches_query(d, query):
                for k, v in update.get("$set", {}).items():
                    d[k] = copy.deepcopy(v)
                for k, v in update.get("$inc", {}).items():
                    d[k] = d.get(k, 0) + v
                for k in update.get("$unset", {}).keys():
                    d.pop(k, None)
                return SimpleNamespace(matched_count=1, modified_count=1)
        if upsert:
            new_doc = {k: v for k, v in query.items() if not k.startswith("$") and not isinstance(v, dict)}
            for k, v in update.get("$setOnInsert", {}).items():
                new_doc[k] = copy.deepcopy(v)
            for k, v in update.get("$set", {}).items():
                new_doc[k] = copy.deepcopy(v)
            for k, v in update.get("$inc", {}).items():
                new_doc[k] = new_doc.get(k, 0) + v
            await self.insert_one(new_doc)
            return SimpleNamespace(matched_count=0, modified_count=1)
        return SimpleNamespace(matched_count=0, modified_count=0)

    async def update_many(self, query, update):
        count = 0
        for d in self.docs:
            if _matches_query(d, query):
                for k, v in update.get("$set", {}).items():
                    d[k] = copy.deepcopy(v)
                count += 1
        return SimpleNamespace(matched_count=count, modified_count=count)

    async def delete_one(self, query):
        for idx, d in enumerate(self.docs):
            if _matches_query(d, query):
                self.docs.pop(idx)
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)

    async def delete_many(self, query):
        before = len(self.docs)
        self.docs = [d for d in self.docs if not _matches_query(d, query)]
        return SimpleNamespace(deleted_count=before - len(self.docs))

    async def find_one_and_update(self, query, update, upsert=False, return_document=None):
        for d in self.docs:
            if _matches_query(d, query):
                for k, v in update.get("$set", {}).items():
                    d[k] = copy.deepcopy(v)
                for k, v in update.get("$inc", {}).items():
                    d[k] = d.get(k, 0) + v
                return copy.deepcopy(d)
        if upsert:
            new_doc = {k: v for k, v in query.items() if not k.startswith("$") and not isinstance(v, dict)}
            for k, v in update.get("$setOnInsert", {}).items():
                new_doc[k] = copy.deepcopy(v)
            for k, v in update.get("$set", {}).items():
                new_doc[k] = copy.deepcopy(v)
            for k, v in update.get("$inc", {}).items():
                new_doc[k] = new_doc.get(k, 0) + v
            await self.insert_one(new_doc)
            return copy.deepcopy(new_doc)
        return None


class FakeDB:
    def __init__(self):
        self._colls = {
            "users": FakeCollection(unique_fields=["email", "user_id"]),
            "user_sessions": FakeCollection(unique_fields=["session_token"]),
            "revoked_tokens": FakeCollection(unique_fields=["jti"]),
            "login_attempts": FakeCollection(),
            "rate_limits": FakeCollection(unique_fields=["_id"]),
            "booking_locks": FakeCollection(unique_fields=["_id"]),
            "bookings": FakeCollection(unique_fields=["id"]),
            "stays": FakeCollection(unique_fields=["slug"]),
            "catalogue": FakeCollection(unique_fields=["slug"]),
            "projects": FakeCollection(unique_fields=["slug"]),
            "site_content": FakeCollection(),
            "site_content_draft": FakeCollection(),
            "site_content_versions": FakeCollection(unique_fields=["version_id"]),
            "inquiries": FakeCollection(),
            "consultations": FakeCollection(),
            "consultation_files": FakeCollection(),
            "sample_requests": FakeCollection(),
            "quote_requests": FakeCollection(),
            "product_inquiries": FakeCollection(),
            "audit_logs": FakeCollection(),
            "admin_devices": FakeCollection(),
            "media": FakeCollection(unique_fields=["filename"]),
        }
        self.ping_ok = True

    def __getattr__(self, name):
        if name not in self._colls:
            self._colls[name] = FakeCollection()
        return self._colls[name]

    def __getitem__(self, name):
        return self.__getattr__(name)

    async def command(self, name):
        if not self.ping_ok:
            raise RuntimeError("MongoDB unavailable")
        return {"ok": 1}


class ProductionSecurityAuditTests(unittest.TestCase):
    def setUp(self):
        self.fake_db = FakeDB()
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.tmp_path = Path(self.tmp_dir.name)
        self.upload_dir = self.tmp_path / "uploads"
        self.private_dir = self.tmp_path / "private_uploads"
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.private_dir.mkdir(parents=True, exist_ok=True)

        self.patches = [
            patch.object(server, "db", self.fake_db),
            patch.object(server, "UPLOAD_DIR", self.upload_dir),
            patch.object(server, "PRIVATE_UPLOAD_DIR", self.private_dir),
            patch.object(server, "EMERGENT_KEY", ""),
            patch.object(server, "_storage_key", None),
            patch.object(server, "send_email", AsyncMock(return_value="mock-email-id")),
            patch.object(server, "_site_content_cache", None),
            patch.object(server, "_site_content_cache_ts", 0.0),
        ]
        for p in self.patches:
            p.start()
        self.client = TestClient(server.app)

        # Seed one active stay, one inactive stay, one instant stay, and one admin user
        self.fake_db.stays.docs.extend([
            {
                "id": "st_active",
                "slug": "living-studio",
                "name": "The Living Studio",
                "tier": "Premium",
                "location": "Alibaug, Maharashtra",
                "nightly": 28000,
                "guests": 6,
                "booking_mode": "request",
                "is_active": True,
            },
            {
                "id": "st_instant",
                "slug": "instant-villa",
                "name": "Instant Villa",
                "tier": "Premium",
                "location": "Goa",
                "nightly": 20000,
                "guests": 4,
                "booking_mode": "instant",
                "is_active": True,
            },
            {
                "id": "st_hidden",
                "slug": "draft-secret-stay",
                "name": "Unpublished Draft Stay",
                "tier": "Premium",
                "location": "Hidden",
                "nightly": 99000,
                "guests": 2,
                "booking_mode": "request",
                "is_active": False,
            },
        ])
        self.admin_password = "AdminStrongPassword#2026!"
        self.fake_db.users.docs.append({
            "user_id": "user_admin_1",
            "email": "owner@bdsmarvel.com",
            "name": "Owner",
            "password_hash": server.hash_password(self.admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    def tearDown(self):
        for p in reversed(self.patches):
            p.stop()
        self.tmp_dir.cleanup()

    def _register_guest(self, email="guest1@example.com", password="GuestPassword123!"):
        res = self.client.post(
            "/api/auth/register",
            json={"name": "Guest User", "email": email, "password": password, "role": "admin"},
        )
        self.assertEqual(res.status_code, 200)
        return res.json()

    def _login_admin(self):
        res = self.client.post(
            "/api/auth/login",
            json={"email": "owner@bdsmarvel.com", "password": self.admin_password},
        )
        self.assertEqual(res.status_code, 200)
        return res.json()

    # --- 1. Health, Readiness & Cache-Control ---

    def test_health_endpoints_and_readiness_probe(self):
        r1 = self.client.get("/health")
        r2 = self.client.get("/api/health")
        r3 = self.client.get("/api/ready")
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r3.status_code, 200)
        self.assertEqual(r2.json()["status"], "ok")
        self.assertEqual(r3.json()["database"], "connected")

        # Database unavailable degrades readiness cleanly to 503
        self.fake_db.ping_ok = False
        r4 = self.client.get("/api/ready")
        self.assertEqual(r4.status_code, 503)

    def test_availability_never_cached_publicly_and_security_headers_valid(self):
        r = self.client.get("/api/stays/availability")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers.get("cache-control"), "no-store")
        self.assertEqual(r.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(r.headers.get("x-frame-options"), "DENY")
        self.assertIn('"https://api.razorpay.com"', r.headers.get("permissions-policy", ""))

    # --- 2. CORS & Origin Guard ---

    def test_arbitrary_vercel_origin_blocked(self):
        r = self.client.post(
            "/api/inquiries",
            headers={"Origin": "https://evil-attacker-phish.vercel.app"},
            json={"name": "Attacker", "email": "a@example.com", "message": "Testing cross-origin CSRF."},
        )
        self.assertEqual(r.status_code, 403)

        pre = self.client.options(
            "/api/auth/status",
            headers={
                "Origin": "https://evil-attacker-phish.vercel.app",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertNotEqual(pre.headers.get("access-control-allow-origin"), "https://evil-attacker-phish.vercel.app")

    def test_untrusted_x_forwarded_host_cannot_bypass_origin_guard(self):
        r = self.client.post(
            "/api/inquiries",
            headers={
                "Origin": "https://evil-spoof.example",
                "X-Forwarded-Host": "evil-spoof.example",
            },
            json={"name": "Attacker", "email": "a@example.com", "message": "Spoofing X-Forwarded-Host."},
        )
        self.assertEqual(r.status_code, 403)

    # --- 3. Auth, Privilege Escalation, Logout Revocation & JWT Fail-Closed ---

    def test_fail_closed_jwt_secret_in_production(self):
        with patch.object(server, "_IS_PRODUCTION_ENV", True):
            with patch.dict(os.environ, {"JWT_SECRET": "bdsmarvel-insecure-dev-secret-change-in-production"}, clear=False):
                with self.assertRaises(RuntimeError):
                    server._load_jwt_secret()
            with patch.dict(os.environ, {"JWT_SECRET": "short-secret"}, clear=False):
                with self.assertRaises(RuntimeError):
                    server._load_jwt_secret()

    def test_register_cannot_self_assign_admin_role(self):
        guest = self._register_guest("escalate@example.com")
        self.assertEqual(guest["role"], "guest")
        r = self.client.get("/api/admin/overview", headers={"Authorization": f"Bearer {guest['access_token']}"})
        self.assertEqual(r.status_code, 403)

    def test_logout_revokes_bearer_jwt_and_refresh_token(self):
        guest = self._register_guest("logout-test@example.com")
        token = guest["access_token"]
        self.assertEqual(
            self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code,
            200,
        )
        out = self.client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(out.status_code, 200)
        # Replaying the exact same Bearer JWT after logout must now fail with 401
        self.assertEqual(
            self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code,
            401,
        )

    def test_login_brute_force_lockout(self):
        self._register_guest("victim@example.com", "CorrectPass123!")
        for _ in range(5):
            r = self.client.post("/api/auth/login", json={"email": "victim@example.com", "password": "WrongPassword!"})
            self.assertEqual(r.status_code, 401)
        locked = self.client.post("/api/auth/login", json={"email": "victim@example.com", "password": "CorrectPass123!"})
        self.assertEqual(locked.status_code, 429)

    # --- 4. RBAC, IDOR / BOLA & Unpublished Draft Access Control ---

    def test_idor_blocked_on_booking_detail(self):
        user_a = self._register_guest("usera@example.com")
        user_b = self._register_guest("userb@example.com")
        bk = self.client.post(
            "/api/stays/bookings",
            headers={"Authorization": f"Bearer {user_a['access_token']}"},
            json={
                "stay_slug": "living-studio",
                "check_in": "2099-06-01",
                "check_out": "2099-06-03",
                "adults": 2,
                "name": "User A",
                "email": "usera@example.com",
                "phone": "+919876543210",
            },
        )
        self.assertEqual(bk.status_code, 201)
        booking_id = bk.json()["id"]

        # User B trying to read User A's booking must get 404
        res = self.client.get(
            f"/api/stays/bookings/{booking_id}",
            headers={"Authorization": f"Bearer {user_b['access_token']}"},
        )
        self.assertEqual(res.status_code, 404)

    def test_public_all_param_cannot_leak_inactive_stays(self):
        public_res = self.client.get("/api/stays?all=true")
        self.assertEqual(public_res.status_code, 200)
        slugs = [s["slug"] for s in public_res.json()]
        self.assertNotIn("draft-secret-stay", slugs)
        self.assertEqual(self.client.get("/api/stays/draft-secret-stay").status_code, 404)

        admin = self._login_admin()
        admin_res = self.client.get("/api/stays?all=true", headers={"Authorization": f"Bearer {admin['access_token']}"})
        self.assertEqual(admin_res.status_code, 200)
        self.assertIn("draft-secret-stay", [s["slug"] for s in admin_res.json()])

    # --- 5. File Upload Isolation & SVG XSS Defense ---

    def test_svg_xss_vectors_rejected_and_served_sandboxed(self):
        for payload in (
            b'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
            b'<svg><foreignObject><body onload=alert(1)></body></foreignObject></svg>',
            b'<svg><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>',
            b'<svg><script>alert(1)</script></svg>',
        ):
            self.assertFalse(server._magic_ok("svg", payload))

        # Serving an existing benign SVG via /api/media must include CSP sandbox
        benign = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'
        self.assertTrue(server._magic_ok("svg", benign))
        (self.upload_dir / "logo_test.svg").write_bytes(benign)
        res = self.client.get("/api/media/logo_test.svg")
        self.assertEqual(res.status_code, 200)
        self.assertIn("sandbox", res.headers.get("content-security-policy", ""))

    def test_consultation_upload_rejects_svg_and_isolates_private_files(self):
        # SVG must be rejected on public consultation upload
        svg_res = self.client.post(
            "/api/consultations/upload",
            files={"file": ("evil.svg", b'<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>', "image/svg+xml")},
        )
        self.assertEqual(svg_res.status_code, 415)

        # Valid PNG goes to PRIVATE_UPLOAD_DIR and is NOT exposed on public /api/media/
        png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
        ok_res = self.client.post(
            "/api/consultations/upload",
            files={"file": ("plan.png", png_bytes, "image/png")},
        )
        self.assertEqual(ok_res.status_code, 200)
        file_id = ok_res.json()["id"]
        self.assertEqual(self.client.get(f"/api/media/{file_id}.png").status_code, 404)
        # Unauthenticated download blocked
        self.assertEqual(self.client.get(f"/api/files/{file_id}").status_code, 401)
        # Admin download succeeds
        admin = self._login_admin()
        dl = self.client.get(f"/api/files/{file_id}", headers={"Authorization": f"Bearer {admin['access_token']}"})
        self.assertEqual(dl.status_code, 200)
        self.assertEqual(dl.content, png_bytes)

    # --- 6. Billing, Payment Forgery & Concurrency ---

    def test_instant_booking_cannot_bypass_razorpay_when_enabled(self):
        guest = self._register_guest("bypass@example.com")
        with patch.object(server, "RAZORPAY_KEY_ID", "rzp_test_123"), patch.object(server, "RAZORPAY_KEY_SECRET", "rzp_sec_456"):
            res = self.client.post(
                "/api/stays/bookings",
                headers={"Authorization": f"Bearer {guest['access_token']}"},
                json={
                    "stay_slug": "instant-villa",
                    "check_in": "2099-07-01",
                    "check_out": "2099-07-03",
                    "adults": 2,
                    "name": "Bypass Attempt",
                    "email": "bypass@example.com",
                    "phone": "+919876543210",
                },
            )
            self.assertEqual(res.status_code, 402)

    def test_payment_verify_rejects_failed_status_even_with_valid_signature(self):
        guest = self._register_guest("payfail@example.com")
        self.fake_db.bookings.docs.append({
            "id": "bk_pay_fail",
            "user_id": guest["user_id"],
            "stay": "Instant Villa",
            "stay_slug": "instant-villa",
            "mode": "instant",
            "status": "payment_pending",
            "payment_status": "pending",
            "payment_provider": "razorpay",
            "razorpay_order_id": "order_abc",
            "check_in": "2099-08-01",
            "check_out": "2099-08-03",
            "total": 40000,
            "nights": 2,
            "guests": 2,
            "name": "Guest",
            "email": "payfail@example.com",
            "phone": "+919876543210",
            "reference": "BDS-PAY1",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        secret = "rzp_test_secret_999"
        sig = hmac.new(secret.encode(), b"order_abc|pay_failed_1", hashlib.sha256).hexdigest()

        fake_resp = SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: {"order_id": "order_abc", "amount": 4000000, "currency": "INR", "status": "failed"},
        )
        mock_http = AsyncMock()
        mock_http.__aenter__.return_value.get = AsyncMock(return_value=fake_resp)

        with patch.object(server, "RAZORPAY_KEY_ID", "rzp_test_1"), \
             patch.object(server, "RAZORPAY_KEY_SECRET", secret), \
             patch.object(server.httpx, "AsyncClient", return_value=mock_http):
            res = self.client.post(
                "/api/stays/payments/verify",
                headers={"Authorization": f"Bearer {guest['access_token']}"},
                json={
                    "booking_id": "bk_pay_fail",
                    "razorpay_order_id": "order_abc",
                    "razorpay_payment_id": "pay_failed_1",
                    "razorpay_signature": sig,
                },
            )
            self.assertEqual(res.status_code, 400)

    def test_refund_rejects_excess_or_negative_amount_and_escapes_html(self):
        admin = self._login_admin()
        self.fake_db.bookings.docs.append({
            "id": "bk_ref_1",
            "user_id": "u1",
            "stay": "The Living Studio",
            "reference": "BDS-REF1",
            "name": "<img src=x onerror=alert(1)>",
            "email": "guest@example.com",
            "total": 28000,
            "payment_status": "paid",
            "status": "confirmed",
        })
        hdrs = {"Authorization": f"Bearer {admin['access_token']}"}
        self.assertEqual(self.client.post("/api/admin/bookings/bk_ref_1/refund", headers=hdrs, json={"amount": -100}).status_code, 422)
        self.assertEqual(self.client.post("/api/admin/bookings/bk_ref_1/refund", headers=hdrs, json={"amount": 999999}).status_code, 422)

        ok = self.client.post("/api/admin/bookings/bk_ref_1/refund", headers=hdrs, json={"amount": 28000})
        self.assertEqual(ok.status_code, 200)
        sent_html = server.send_email.await_args.kwargs["html"]
        self.assertNotIn("<img src=x", sent_html)
        self.assertIn("&lt;img src=x", sent_html)

    def test_double_booking_prevented_on_instant_stays(self):
        guest = self._register_guest("double@example.com")
        hdrs = {"Authorization": f"Bearer {guest['access_token']}"}
        payload = {
            "stay_slug": "instant-villa",
            "check_in": "2099-09-10",
            "check_out": "2099-09-12",
            "adults": 2,
            "name": "Guest",
            "email": "double@example.com",
            "phone": "+919876543210",
        }
        with patch.object(server, "RAZORPAY_KEY_ID", ""), patch.object(server, "RAZORPAY_KEY_SECRET", ""):
            first = self.client.post("/api/stays/bookings", headers=hdrs, json=payload)
            second = self.client.post("/api/stays/bookings", headers=hdrs, json=payload)
            self.assertEqual(first.status_code, 201)
            self.assertEqual(first.json()["status"], "confirmed")
            self.assertEqual(second.status_code, 409)

    # --- 7. Functional QA, CMS Cache Invalidation & DPDP Privacy Rights ---

    def test_sample_request_allows_optional_address(self):
        res = self.client.post(
            "/api/sample-requests",
            json={
                "product": "Centre & End Tables",
                "brand": "DrawStones",
                "name": "Riya Kapoor",
                "email": "riya@example.com",
                "phone": "+919876543210",
                "address": None,
            },
        )
        self.assertEqual(res.status_code, 201)

    def test_studio_publish_invalidates_site_content_cache(self):
        # Prime cache
        r1 = self.client.get("/api/site-content")
        self.assertEqual(r1.status_code, 200)
        admin = self._login_admin()
        pub = self.client.post(
            "/api/admin/studio/publish",
            headers={"Authorization": f"Bearer {admin['access_token']}"},
            json={"note": "Update hero", "content": {"hero": {"title_1": "Updated Live Title"}}},
        )
        self.assertEqual(pub.status_code, 200)
        r2 = self.client.get("/api/site-content")
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()["hero"]["title_1"], "Updated Live Title")

    def test_dpdp_data_export_and_account_erasure(self):
        guest = self._register_guest("privacy@example.com")
        hdrs = {"Authorization": f"Bearer {guest['access_token']}"}
        bk = self.client.post(
            "/api/stays/bookings",
            headers=hdrs,
            json={
                "stay_slug": "living-studio",
                "check_in": "2099-10-01",
                "check_out": "2099-10-02",
                "adults": 1,
                "name": "Privacy User",
                "email": "privacy@example.com",
                "phone": "+919876543210",
            },
        )
        self.assertEqual(bk.status_code, 201)
        booking_id = bk.json()["id"]

        exp = self.client.get("/api/auth/me/export", headers=hdrs)
        self.assertEqual(exp.status_code, 200)
        self.assertEqual(exp.json()["profile"]["email"], "privacy@example.com")
        self.assertEqual(len(exp.json()["bookings"]), 1)

        del_res = self.client.delete("/api/auth/me", headers=hdrs)
        self.assertEqual(del_res.status_code, 200)

        # Token is immediately revoked and booking ledger is preserved but PII anonymized
        self.assertEqual(self.client.get("/api/auth/me", headers=hdrs).status_code, 401)
        kept = next(b for b in self.fake_db.bookings.docs if b["id"] == booking_id)
        self.assertEqual(kept["name"], "Deleted User")
        self.assertEqual(kept["email"], "redacted@deleted.local")
        self.assertEqual(kept["total"], 28000)

        # Admin cannot self-delete
        admin = self._login_admin()
        adm_del = self.client.delete("/api/auth/me", headers={"Authorization": f"Bearer {admin['access_token']}"})
        self.assertEqual(adm_del.status_code, 403)

    # --- 8. Auth Independence (OAuth Fail-Closed, Password Reset, Email Verification) & Idempotency ---

    def test_oauth_fails_closed_when_unconfigured(self):
        with patch.object(server, "OAUTH_SESSION_URL", ""), patch.object(server, "OAUTH_LOGIN_URL", ""):
            cfg = self.client.get("/api/config")
            self.assertEqual(cfg.status_code, 200)
            self.assertFalse(cfg.json()["google_oauth_enabled"])
            sess = self.client.post("/api/auth/session", json={"session_id": "fake-session"})
            self.assertEqual(sess.status_code, 503)

    def test_password_reset_flow_single_use_and_revokes_old_tokens(self):
        import re
        guest = self._register_guest("resetme@example.com", "OldPassword#123")
        old_token = guest["access_token"]

        # Anti-enumeration: unknown & admin emails return generic 200 without creating tokens
        for em in ("nobody@example.com", "owner@bdsmarvel.com"):
            r = self.client.post("/api/auth/forgot-password", json={"email": em})
            self.assertEqual(r.status_code, 200)
        self.assertEqual(len(self.fake_db.password_resets.docs), 0)

        # Guest email generates hashed reset token and sends reset link
        server.send_email.reset_mock()
        r = self.client.post("/api/auth/forgot-password", json={"email": "resetme@example.com"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(self.fake_db.password_resets.docs), 1)
        sent_html = server.send_email.await_args.kwargs["html"]
        m = re.search(r"/reset-password\?token=([A-Za-z0-9_\-]+)", sent_html)
        self.assertIsNotNone(m)
        raw_token = m.group(1)
        # Raw token must never be stored in plaintext
        self.assertNotEqual(self.fake_db.password_resets.docs[0]["token_hash"], raw_token)

        # Reset password succeeds, revokes old JWT, and cannot be replayed
        reset_res = self.client.post("/api/auth/reset-password", json={"token": raw_token, "password": "NewPassword#456"})
        self.assertEqual(reset_res.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {old_token}"}).status_code, 401)
        self.assertEqual(self.client.post("/api/auth/reset-password", json={"token": raw_token, "password": "AnotherPassword#789"}).status_code, 400)
        self.assertEqual(self.client.post("/api/auth/login", json={"email": "resetme@example.com", "password": "OldPassword#123"}).status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login", json={"email": "resetme@example.com", "password": "NewPassword#456"}).status_code, 200)

    def test_email_verification_flow(self):
        import re
        server.send_email.reset_mock()
        guest = self._register_guest("verifyme@example.com", "VerifyPass#123")
        self.assertFalse(guest["email_verified"])
        sent_html = server.send_email.await_args.kwargs["html"]
        m = re.search(r"/verify-email\?token=([A-Za-z0-9_\-]+)", sent_html)
        self.assertIsNotNone(m)
        raw_token = m.group(1)

        ok = self.client.post("/api/auth/verify-email", json={"token": raw_token})
        self.assertEqual(ok.status_code, 200)
        me_res = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {guest['access_token']}"})
        self.assertTrue(me_res.json()["email_verified"])
        # Single-use token replay fails
        self.assertEqual(self.client.post("/api/auth/verify-email", json={"token": raw_token}).status_code, 400)

    def test_payment_order_idempotency_and_instant_razorpay_order(self):
        guest = self._register_guest("idem@example.com", "IdemPass#123")
        hdrs = {"Authorization": f"Bearer {guest['access_token']}", "Idempotency-Key": "idem-key-001"}
        fake_order_resp = SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: {"id": "order_rzp_idem_1"},
        )
        mock_post = AsyncMock(return_value=fake_order_resp)
        mock_http = AsyncMock()
        mock_http.__aenter__.return_value.post = mock_post

        payload = {
            "stay_slug": "instant-villa",
            "check_in": "2099-11-01",
            "check_out": "2099-11-03",
            "adults": 2,
            "name": "Idem User",
            "email": "idem@example.com",
            "phone": "+919876543210",
        }
        with patch.object(server, "RAZORPAY_KEY_ID", "rzp_test_1"), \
             patch.object(server, "RAZORPAY_KEY_SECRET", "rzp_sec_1"), \
             patch.object(server.httpx, "AsyncClient", return_value=mock_http):
            r1 = self.client.post("/api/stays/payments/orders", headers=hdrs, json=payload)
            r2 = self.client.post("/api/stays/payments/orders", headers=hdrs, json=payload)
            self.assertEqual(r1.status_code, 201)
            self.assertEqual(r2.status_code, 201)
            self.assertTrue(r1.json()["payment_required"])
            self.assertEqual(r1.json()["order_id"], "order_rzp_idem_1")
            self.assertEqual(r1.json()["booking"]["id"], r2.json()["booking"]["id"])
            # Razorpay API called ONLY ONCE across retried requests
            mock_post.assert_awaited_once()

    def test_no_airbnb_trademark_or_fake_phone_in_public_ui(self):
        for rel in (
            "frontend/src/App.js",
            "frontend/src/SecondaryPages.jsx",
            "frontend/src/contentStore.js",
            "frontend/src/stays/StaysHome.jsx",
            "backend/site_content_seed.json",
        ):
            text = (ROOT / rel).read_text()
            self.assertNotIn("Air BnB", text, f"Found 'Air BnB' in {rel}")
            self.assertNotIn("AIR BNB", text, f"Found 'AIR BNB' in {rel}")
            self.assertNotIn("+91 11 4000 0000", text, f"Found placeholder phone in {rel}")

    def test_r2_sigv4_put_get_delete_and_private_isolation(self):
        r2_env = {
            "R2_ENDPOINT": "https://acct123.r2.cloudflarestorage.com",
            "R2_BUCKET": "bdsmarvel-media",
            "R2_ACCESS_KEY_ID": "test_access_key",
            "R2_SECRET_ACCESS_KEY": "test_secret_key",
            "R2_REGION": "auto",
        }
        calls = []

        def fake_request(method, url, headers=None, data=None, timeout=None):
            calls.append((method, url, headers or {}, data))
            if method == "GET" and "missing.webp" in url:
                return SimpleNamespace(status_code=404, content=b"", headers={}, raise_for_status=lambda: None)
            return SimpleNamespace(
                status_code=200,
                content=b"%PDF-1.4\nsecret",
                headers={"Content-Type": "application/pdf"},
                raise_for_status=lambda: None,
            )

        with patch.dict(os.environ, r2_env, clear=False), \
             patch.object(server.requests, "request", side_effect=fake_request):
            put_res = server.put_object("bdsmarvel/media/photo.webp", b"RIFF1234WEBP", "image/webp", private=False)
            self.assertEqual(put_res["path"], "r2://bdsmarvel/media/photo.webp")
            self.assertEqual(calls[0][0], "PUT")
            self.assertEqual(calls[0][1], "https://acct123.r2.cloudflarestorage.com/bdsmarvel-media/bdsmarvel/media/photo.webp")
            auth_hdr = calls[0][2]["Authorization"]
            self.assertIn("AWS4-HMAC-SHA256 Credential=test_access_key/", auth_hdr)
            self.assertIn("/auto/s3/aws4_request", auth_hdr)
            self.assertIn("SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date", auth_hdr)
            self.assertEqual(
                calls[0][2]["x-amz-content-sha256"],
                hashlib.sha256(b"RIFF1234WEBP").hexdigest(),
            )

            # Private consultation path blocked unless allow_private=True
            with self.assertRaises(server.HTTPException) as ctx_priv:
                server.get_object("r2://bdsmarvel/consultations/secret.pdf", allow_private=False)
            self.assertEqual(ctx_priv.exception.status_code, 400)

            # Path traversal rejected
            with self.assertRaises(server.HTTPException) as ctx_trav:
                server.get_object("r2://bdsmarvel/../../etc/passwd", allow_private=True)
            self.assertEqual(ctx_trav.exception.status_code, 400)

            # Allowed private fetch succeeds
            content, ct = server.get_object("r2://bdsmarvel/consultations/secret.pdf", allow_private=True)
            self.assertEqual(content, b"%PDF-1.4\nsecret")
            self.assertEqual(ct, "application/pdf")

            # Missing object returns 404
            with self.assertRaises(server.HTTPException) as ctx_404:
                server.get_object("bdsmarvel/media/missing.webp", allow_private=False)
            self.assertEqual(ctx_404.exception.status_code, 404)

            # Delete issues signed DELETE
            server.delete_object("bdsmarvel/media/photo.webp")
            self.assertEqual(calls[-1][0], "DELETE")
            self.assertIn("AWS4-HMAC-SHA256", calls[-1][2]["Authorization"])

    def test_cloudflare_pages_and_render_configs_present(self):
        headers_txt = (ROOT / "frontend/public/_headers").read_text()
        wrangler_txt = (ROOT / "wrangler.jsonc").read_text()
        render_txt = (ROOT / "render.yaml").read_text()
        self.assertIn("Content-Security-Policy:", headers_txt)
        self.assertIn("X-Frame-Options: DENY", headers_txt)
        self.assertIn("X-Robots-Tag: noindex, nofollow, noarchive", headers_txt)
        self.assertIn('"single-page-application"', wrangler_txt)
        self.assertIn("healthCheckPath: /api/ready", render_txt)
        self.assertIn("R2_ENDPOINT", render_txt)

    def test_admin_brute_force_progressive_lockout_and_alert(self):
        server.send_email.reset_mock()
        # 5 wrong attempts trigger Strike 1 (15 min lockout) + audit log + email alert
        for _ in range(5):
            r = self.client.post("/api/auth/login", json={"email": "owner@bdsmarvel.com", "password": "WrongPassword#1"})
            self.assertEqual(r.status_code, 401)
        # 6th attempt must be blocked with 429 + Retry-After header
        blocked = self.client.post("/api/auth/login", json={"email": "owner@bdsmarvel.com", "password": "OwnerPassword#123"})
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("Retry-After", blocked.headers)
        self.assertTrue(any(log.get("action") == "admin_login_lockout" for log in self.fake_db.audit_logs.docs))
        server.send_email.assert_awaited()

        # Expire Strike 1 manually and verify Strike 2 escalates to 60 minutes (3600s)
        past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
        for doc in self.fake_db.login_attempts.docs:
            if doc.get("identifier", "").endswith(":owner@bdsmarvel.com"):
                doc["locked_until"] = past
        for _ in range(5):
            r = self.client.post("/api/auth/login", json={"email": "owner@bdsmarvel.com", "password": "WrongPassword#2"})
            self.assertEqual(r.status_code, 401)
        blocked2 = self.client.post("/api/auth/login", json={"email": "owner@bdsmarvel.com", "password": "OwnerPassword#123"})
        self.assertEqual(blocked2.status_code, 429)
        self.assertGreaterEqual(int(blocked2.headers.get("Retry-After", "0")), 3000)

    def test_vibe_coded_production_hardening_guards(self):
        pkg_txt = (ROOT / "frontend/package.json").read_text()
        owner_txt = (ROOT / "frontend/src/owner/OwnerDashboard.jsx").read_text()
        store_txt = (ROOT / "frontend/src/stays/store.js").read_text()
        auth_txt = (ROOT / "frontend/src/stays/Auth.jsx").read_text()
        sec_txt = (ROOT / "frontend/src/SecondaryPages.jsx").read_text()
        legal_txt = (ROOT / "frontend/src/LegalPages.jsx").read_text()

        # Production source maps disabled
        self.assertIn("GENERATE_SOURCEMAP=false", pkg_txt)
        # Unauthenticated /owner renders stealth NotFoundPage + noindex meta
        self.assertIn("return <NotFoundPage />;", owner_txt)
        self.assertIn("noindex, nofollow, noarchive", owner_txt)
        # Bearer fallback stored in sessionStorage only (never written to localStorage)
        self.assertNotIn('localStorage.setItem("bds_token"', store_txt)
        self.assertNotIn('localStorage.setItem("bds_token"', auth_txt)
        self.assertNotIn('localStorage.setItem("bds_token"', owner_txt)
        # Explicit 18+ consent checkbox on registration
        self.assertIn('data-testid="auth-register-consent"', auth_txt)
        # No fabricated placeholder street addresses on ContactPage
        self.assertNotIn("Kalina, Santacruz East", sec_txt)
        self.assertNotIn("Shahpur Jat, New Delhi 110049", sec_txt)
        # Mandatory DPDP/Legal clauses present
        self.assertIn("Right to Nominate", legal_txt)
        self.assertIn("Data Protection Board of India", legal_txt)
        self.assertIn("Good-Faith Takedown Procedure", legal_txt)
        self.assertIn("Force Majeure", legal_txt)

    def test_startup_auth_heals_missing_pre_r2_media_and_handles_ttl_conflict(self):
        import asyncio
        # Seed pre-R2 broken /api/media/* refs alongside a valid R2 ref
        self.fake_db.site_content.docs.append({
            "_id": "sc_1",
            "id": "global_site_content",
            "approach": [
                {"number": "01", "title": "MATERIAL FIRST", "image": "/api/media/img_missing_1.jpeg"},
                {"number": "02", "title": "ONE TEAM", "image": "/api/media/img_valid_r2.webp"},
            ],
        })
        self.fake_db.stays.docs.append({
            "_id": "st_pent",
            "slug": "atelier-penthouse",
            "hero": "/api/media/img_missing_2.jpg",
            "gallery": ["photo-1600607687939-ce8a6c25118c", "/api/media/img_missing_3.jpg", "/api/media/img_valid_r2.webp"],
        })
        self.fake_db.media.docs.extend([
            {"filename": "img_missing_1.jpeg"},
            {"filename": "img_missing_2.jpg"},
            {"filename": "img_missing_3.jpg"},
            {"filename": "img_valid_r2.webp"},
        ])
        # Add minimal async index/command stubs on FakeCollection & FakeDB
        for col in self.fake_db._colls.values():
            col.create_index = AsyncMock()
            col.update_many = AsyncMock()
            col.count_documents = AsyncMock(return_value=1)
            col.insert_many = AsyncMock()
        # Simulate MongoDB IndexOptionsConflict on updated_at TTL upgrade
        async def _conflict_index(keys, **kwargs):
            if keys == "updated_at":
                raise RuntimeError("IndexOptionsConflict")
        self.fake_db.login_attempts.create_index = _conflict_index
        self.fake_db.command = AsyncMock(return_value={"ok": 1})

        def _fake_get_object(path, allow_private=False):
            if "img_valid_r2.webp" in path:
                return b"RIFFWEBP", "image/webp"
            raise server.HTTPException(status_code=404, detail="missing")

        with patch.object(server, "_r2_config", return_value=("https://r2", "b", "k", "s", "auto")), \
             patch.object(server, "get_object", side_effect=_fake_get_object):
            asyncio.run(server.startup_auth())

        # collMod should have handled TTL conflict cleanly
        self.fake_db.command.assert_awaited()
        # Missing refs healed to seed photo IDs; valid R2 ref untouched
        sc_doc = self.fake_db.site_content.docs[0]
        self.assertEqual(sc_doc["approach"][0]["image"], "photo-1618221195710-dd6b41faaea6")
        self.assertEqual(sc_doc["approach"][1]["image"], "/api/media/img_valid_r2.webp")
        pent = [s for s in self.fake_db.stays.docs if s.get("slug") == "atelier-penthouse"][0]
        self.assertEqual(pent["hero"], "photo-1756906838752-0b514ab37479")
        self.assertEqual(pent["gallery"][1], "photo-1600607687939-ce8a6c25118c")
        self.assertEqual(pent["gallery"][2], "/api/media/img_valid_r2.webp")
        # Dead media records removed, valid one kept
        remaining_media = [m["filename"] for m in self.fake_db.media.docs]
        self.assertEqual(remaining_media, ["img_valid_r2.webp"])

    def test_security_monitor_tracks_admin_probes_attacks_and_summary(self):
        # 1. Stealth admin probe beacon accepts whitelisted paths & rejects arbitrary junk
        p_ok = self.client.post("/api/security/probe", json={"path": "/owner"})
        self.assertEqual(p_ok.status_code, 200)
        p_bad = self.client.post("/api/security/probe", json={"path": "/random-path"})
        self.assertEqual(p_bad.status_code, 400)

        # 2. Unauthorized admin API call & blocked cross-origin POST recorded
        self.assertEqual(self.client.get("/api/admin/overview").status_code, 401)
        self.assertEqual(
            self.client.post("/api/inquiries", headers={"Origin": "https://evil.example"}, json={"name": "X", "email": "x@x.com", "message": "hi"}).status_code,
            403,
        )

        # 3. Failed logins on a guest account trigger failed_login + brute_force_lockout
        self._register_guest("victim@example.com", "VictimPass#123")
        for _ in range(5):
            self.assertEqual(self.client.post("/api/auth/login", json={"email": "victim@example.com", "password": "BadPassword#1"}).status_code, 401)

        # 4. Security summary endpoint is strictly admin-only
        self.assertEqual(self.client.get("/api/admin/security-summary").status_code, 401)
        guest = self._register_guest("viewer@example.com", "ViewerPass#123")
        self.assertEqual(
            self.client.get("/api/admin/security-summary", headers={"Authorization": f"Bearer {guest['access_token']}"}).status_code,
            403,
        )

        # 5. Admin receives accurate counts, active_lockouts, top_ips, and recent_events
        admin = self._login_admin()
        res = self.client.get("/api/admin/security-summary", headers={"Authorization": f"Bearer {admin['access_token']}"})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        counts = body["counts"]
        self.assertGreaterEqual(counts["admin_probes_24h"], 4)  # /owner probe + 3 unauth/forbidden /api/admin/* calls
        self.assertGreaterEqual(counts["failed_logins_24h"], 5)
        self.assertGreaterEqual(counts["lockouts_30d"], 1)
        self.assertGreaterEqual(counts["blocks_30d"], 1)
        self.assertEqual(counts["active_lockouts"], 1)
        self.assertEqual(len(body["active_lockouts"]), 1)
        self.assertTrue(len(body["top_ips"]) >= 1)
        event_types = {e["event_type"] for e in body["recent_events"]}
        self.assertTrue({"admin_screen_probe", "admin_api_unauthorized", "failed_login", "brute_force_lockout", "blocked_origin"}.issubset(event_types))


if __name__ == "__main__":
    unittest.main()
