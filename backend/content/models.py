from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from config.media import slide_image_path


class HomeSlide(models.Model):
    image = models.ImageField(upload_to=slide_image_path)
    title = models.CharField(max_length=160, blank=True)
    description = models.CharField(max_length=300, blank=True)
    target_url = models.CharField(max_length=300, blank=True, help_text="مسیر داخلی مثل /short-stay/ یا لینک کامل https://")
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def clean(self):
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValidationError("پایان انتشار باید بعد از شروع باشد.")

    def __str__(self):
        return self.title or f"slide {self.pk}"


class HomeSection(models.Model):
    class Type(models.TextChoices):
        LATEST = "latest_properties", "تازه‌ترین ملک‌ها"
        FEATURED = "featured_properties", "ملک‌های ویژه"
        DESTINATIONS = "popular_destinations", "مقصدهای محبوب"
        ENTRIES = "section_entries", "ورود به سه بخش"
        ABOUT = "about", "درباره"
        CTA = "cta", "فراخوان (CTA)"

    section_type = models.CharField(max_length=24, choices=Type.choices)
    title = models.CharField(max_length=160, blank=True)
    subtitle = models.CharField(max_length=300, blank=True)
    # Validated per type in adminpanel.serializers; never executed as a query.
    configuration = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    see_all_url = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.title or self.get_section_type_display()


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="audit_logs")
    actor_mobile = models.CharField(max_length=16, blank=True)
    action = models.CharField(max_length=24)
    entity_type = models.CharField(max_length=60)
    entity_id = models.CharField(max_length=64, blank=True)
    entity_label = models.CharField(max_length=200, blank=True)
    summary = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["entity_type", "entity_id"], name="audit_entity_idx")]

    def __str__(self):
        return f"{self.actor_mobile} {self.action} {self.entity_type}#{self.entity_id}"


class Holiday(models.Model):
    """Extra holidays (lunar calendar etc.). Fixed solar holidays are built into the site."""
    date = models.CharField(max_length=10, unique=True)  # Jalali, YYYY/MM/DD
    title = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["date"]
