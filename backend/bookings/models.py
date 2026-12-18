import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q

class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING_PAYMENT = "pending_payment", "در انتظار پرداخت"
        CONFIRMED = "confirmed", "پرداخت‌شده"
        CANCELLED = "cancelled", "لغوشده"
        EXPIRED = "expired", "منقضی‌شده"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    guest = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT, related_name="bookings")
    # Bookings made by the admin from a reservation request have no account: keep the contact details here.
    guest_name = models.CharField(max_length=200, blank=True)
    guest_phone = models.CharField(max_length=20, blank=True)
    viewing_request = models.OneToOneField("ViewingRequest", null=True, blank=True, on_delete=models.SET_NULL, related_name="booking")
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


class ViewingRequest(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "جدید"
        REVIEWING = "reviewing", "در انتظار بررسی"
        COORDINATING = "coordinating", "در حال هماهنگی"
        SCHEDULED = "scheduled", "زمان تأیید شد"
        DONE = "done", "بازدید انجام شد"
        CANCELLED = "cancelled", "لغو شد"
        CLOSED = "closed", "بسته شد"

    class Interest(models.TextChoices):
        UNSET = "", "ثبت نشده"
        INTERESTED = "interested", "علاقه‌مندم"
        NEEDS_REVIEW = "needs_review", "نیاز به بررسی بیشتر دارم"
        NOT_INTERESTED = "not_interested", "تمایلی ندارم"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    property = models.ForeignKey("properties.Property", on_delete=models.PROTECT, related_name="viewing_requests")
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="viewing_requests")
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    # Reservation requests for short stays (no online payment yet): the admin calls the guest to finalise.
    check_in = models.DateField(null=True, blank=True)
    check_out = models.DateField(null=True, blank=True)
    guests_count = models.PositiveSmallIntegerField(null=True, blank=True)
    estimated_total = models.PositiveBigIntegerField(null=True, blank=True)  # the price the guest saw; not binding
    status = models.CharField(max_length=14, choices=Status.choices, default=Status.NEW, db_index=True)
    admin_note = models.TextField(blank=True)  # internal; never exposed to the customer
    scheduled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    customer_interest_status = models.CharField(max_length=16, choices=Interest.choices, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
