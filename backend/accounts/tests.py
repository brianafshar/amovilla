from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from .models import CustomerProfile, OTPChallenge
from .otp import consume_otp

User = get_user_model()


@override_settings(REST_FRAMEWORK={
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_THROTTLE_RATES": {"auth_otp": "100/hour", "auth_verify": "100/hour", "auth_login": "100/hour"},
})
class AccountAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.client.get("/api/v1/auth/csrf/")

    def csrf_headers(self):
        return {"HTTP_X_CSRFTOKEN": self.client.cookies["csrftoken"].value}

    def test_me_requires_authentication(self):
        response = self.client.get("/api/v1/auth/me/")
        self.assertEqual(response.status_code, 403)

    def test_login_creates_session_for_verified_user(self):
        user = User.objects.create_user("09123456789", "StrongPass!234", mobile_verified_at=timezone.now())
        response = self.client.post("/api/v1/auth/login/", {
            "mobile": user.mobile, "password": "StrongPass!234"
        }, format="json", **self.csrf_headers())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 200)

    def test_unverified_user_cannot_login(self):
        User.objects.create_user("09123456789", "StrongPass!234")
        response = self.client.post("/api/v1/auth/login/", {
            "mobile": "09123456789", "password": "StrongPass!234"
        }, format="json", **self.csrf_headers())
        self.assertEqual(response.status_code, 403)

    def test_registration_verifies_otp_creates_profile_and_session(self):
        OTPChallenge.objects.create(
            mobile="09123456789", purpose=OTPChallenge.Purpose.REGISTER,
            code_hash=make_password("123456"), expires_at=timezone.now() + timedelta(minutes=3),
        )
        response = self.client.post("/api/v1/auth/register/verify/", {
            "mobile": "09123456789", "code": "123456", "password": "StrongPass!234",
            "first_name": "Test",
        }, format="json", **self.csrf_headers())
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(mobile="09123456789")
        self.assertIsNotNone(user.mobile_verified_at)
        self.assertTrue(CustomerProfile.objects.filter(user=user).exists())
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 200)

    def test_otp_is_single_use_and_hashed(self):
        challenge = OTPChallenge.objects.create(
            mobile="09123456789", purpose=OTPChallenge.Purpose.REGISTER,
            code_hash=make_password("123456"), expires_at=timezone.now() + timedelta(minutes=3),
        )
        consume_otp(challenge.mobile, challenge.purpose, "123456")
        challenge.refresh_from_db()
        self.assertIsNotNone(challenge.consumed_at)
        with self.assertRaises(Exception):
            consume_otp(challenge.mobile, challenge.purpose, "123456")

    def test_otp_attempts_are_limited_and_persisted(self):
        challenge = OTPChallenge.objects.create(
            mobile="09123456789", purpose=OTPChallenge.Purpose.REGISTER,
            code_hash=make_password("123456"), expires_at=timezone.now() + timedelta(minutes=3),
        )
        for expected in range(1, 6):
            with self.assertRaises(Exception):
                consume_otp(challenge.mobile, challenge.purpose, "000000")
            challenge.refresh_from_db()
            self.assertEqual(challenge.attempts, expected)
        with self.assertRaises(Exception):
            consume_otp(challenge.mobile, challenge.purpose, "123456")

    def test_login_with_otp_creates_session(self):
        User.objects.create_user("09123456789", "StrongPass!234")
        OTPChallenge.objects.create(
            mobile="09123456789", purpose=OTPChallenge.Purpose.LOGIN,
            code_hash=make_password("123456"), expires_at=timezone.now() + timedelta(minutes=3),
        )
        response = self.client.post("/api/v1/auth/login/otp/verify/", {
            "mobile": "09123456789", "code": "123456",
        }, format="json", **self.csrf_headers())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 200)

    def test_login_requires_csrf_token(self):
        client = APIClient(enforce_csrf_checks=True)
        response = client.post("/api/v1/auth/login/", {
            "mobile": "09123456789", "password": "invalid",
        }, format="json")
        self.assertEqual(response.status_code, 403)
