import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(
            name="Booking",
            fields=[
                ("id", models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, serialize=False)),
                ("listing_id", models.UUIDField(db_index=True)),
                ("check_in", models.DateField()),
                ("check_out", models.DateField()),
                ("guests_count", models.PositiveSmallIntegerField()),
                ("total_amount", models.PositiveBigIntegerField()),
                ("status", models.CharField(max_length=24, choices=[("pending_payment","در انتظار پرداخت"),("confirmed","تأییدشده"),("cancelled","لغوشده"),("expired","منقضی‌شده")], default="pending_payment")),
                ("expires_at", models.DateTimeField(null=True, blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("guest", models.ForeignKey(to=settings.AUTH_USER_MODEL, on_delete=django.db.models.deletion.PROTECT, related_name="bookings")),
            ],
            options={"ordering":["-created_at"]},
        ),
        migrations.AddConstraint(model_name="booking", constraint=models.CheckConstraint(condition=models.Q(("check_out__gt", models.F("check_in"))), name="booking_checkout_after_checkin")),
        migrations.AddConstraint(model_name="booking", constraint=models.CheckConstraint(condition=models.Q(("guests_count__gte", 1)), name="booking_at_least_one_guest")),
        migrations.AddConstraint(model_name="booking", constraint=models.CheckConstraint(condition=models.Q(("total_amount__gte", 0)), name="booking_nonnegative_total")),
        migrations.CreateModel(
            name="Payment",
            fields=[
                ("id", models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, serialize=False)),
                ("amount", models.PositiveBigIntegerField()),
                ("status", models.CharField(max_length=16, choices=[("initiated","ایجادشده"),("pending","در انتظار تأیید"),("succeeded","موفق"),("failed","ناموفق"),("refunded","مستردشده")], default="initiated")),
                ("gateway", models.CharField(max_length=40, default="unconfigured")),
                ("authority", models.CharField(max_length=128, blank=True)),
                ("reference_id", models.CharField(max_length=128, blank=True)),
                ("idempotency_key", models.UUIDField(default=uuid.uuid4, unique=True, editable=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("verified_at", models.DateTimeField(null=True, blank=True)),
                ("booking", models.ForeignKey(to="bookings.booking", on_delete=django.db.models.deletion.PROTECT, related_name="payments")),
            ],
            options={"ordering":["-created_at"]},
        ),
    ]
