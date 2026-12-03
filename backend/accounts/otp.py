import secrets
from datetime import timedelta

from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import Throttled, ValidationError

from .models import OTPChallenge
from .sms import get_sms_backend

OTP_LENGTH = 6
OTP_TTL_MINUTES = 3
MAX_ATTEMPTS = 5
HOURLY_LIMIT = 3
RESEND_DELAY_SECONDS = 60


def issue_otp(mobile: str, purpose: str) -> OTPChallenge:
    now = timezone.now()
    recent = OTPChallenge.objects.filter(
        mobile=mobile, purpose=purpose, created_at__gte=now - timedelta(hours=1)
    ).count()
    if recent >= HOURLY_LIMIT:
        raise Throttled(detail="تعداد درخواست کد بیش از حد مجاز است. بعداً دوباره تلاش کنید.")
    latest = OTPChallenge.objects.filter(mobile=mobile, purpose=purpose).first()
    if latest and latest.created_at > now - timedelta(seconds=RESEND_DELAY_SECONDS):
        raise Throttled(detail="برای درخواست کد جدید کمی صبر کنید.")

    code = f"{secrets.randbelow(10 ** OTP_LENGTH):0{OTP_LENGTH}d}"
    challenge = OTPChallenge.objects.create(
        mobile=mobile,
        purpose=purpose,
        code_hash=make_password(code),
        expires_at=now + timedelta(minutes=OTP_TTL_MINUTES),
    )
    try:
        get_sms_backend().send(mobile, f"کد تأیید عموویلا: {code}")
    except Exception:
        challenge.delete()
        raise
    return challenge


def consume_otp(mobile: str, purpose: str, code: str) -> OTPChallenge:
    challenge = None
    invalid = False
    with transaction.atomic():
        challenge = (
            OTPChallenge.objects.select_for_update()
            .filter(mobile=mobile, purpose=purpose, consumed_at__isnull=True)
            .order_by("-created_at")
            .first()
        )
        if (
            not challenge
            or challenge.expires_at <= timezone.now()
            or challenge.attempts >= MAX_ATTEMPTS
        ):
            invalid = True
        elif not check_password(code, challenge.code_hash):
            challenge.attempts += 1
            challenge.save(update_fields=["attempts"])
            invalid = True
        else:
            challenge.consumed_at = timezone.now()
            challenge.save(update_fields=["consumed_at"])
    if invalid:
        raise ValidationError({"code": "کد تأیید نامعتبر یا منقضی شده است."})
    return challenge
