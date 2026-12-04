import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q

class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING_PAYMENT = "pending_payment", "در انتظار پرداخت"
        CONFIRMED = "confirmed", "تأییدشده"
        CANCELLED = "cancelled", "لغوشده"
        EXPIRED = "expired", "منقضی‌شده"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    guest = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="bookings")
    listing_id = models.UUIDField(db_index=True)
    check_in = models.DateField()
    check_out = models.DateField()
    guests_count = models.PositiveSmallIntegerField()
    total_amount = models.PositiveBigIntegerField()
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.PENDING_PAYMENT)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(condition=Q(check_out__gt=models.F("check_in")), name="booking_checkout_after_checkin"),
            models.CheckConstraint(condition=Q(guests_count__gte=1), name="booking_at_least_one_guest"),
            models.CheckConstraint(condition=Q(total_amount__gte=0), name="booking_nonnegative_total"),
        ]

class Payment(models.Model):
    class Status(models.TextChoices):
        INITIATED = "initiated", "ایجادشده"
        PENDING = "pending", "در انتظار تأیید"
        SUCCEEDED = "succeeded", "موفق"
        FAILED = "failed", "ناموفق"
        REFUNDED = "refunded", "مستردشده"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name="payments")
    amount = models.PositiveBigIntegerField()
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.INITIATED)
    gateway = models.CharField(max_length=40, default="unconfigured")
    authority = models.CharField(max_length=128, blank=True)
    reference_id = models.CharField(max_length=128, blank=True)
    idempotency_key = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    class Meta:
        ordering = ["-created_at"]
