import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q
from locations.models import Province, City, Area
from catalog.models import PropertyType, Amenity
from config.media import property_media_path

class Property(models.Model):
    class Section(models.TextChoices):
        SHORT_STAY = "short_stay","اجاره کوتاه‌مدت"
        RENT = "rent","رهن و اجاره"
        SALE = "sale","خرید و فروش"
    class Status(models.TextChoices):
        DRAFT = "draft","پیش‌نویس"
        ACTIVE = "active","فعال"
        INACTIVE = "inactive","غیرفعال"
        SOLD = "sold","فروخته‌شده"
        RENTED = "rented","اجاره‌داده‌شده"
        ARCHIVED = "archived","بایگانی"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(max_length=180, unique=True)
    title = models.CharField(max_length=180)
    section_type = models.CharField(max_length=16, choices=Section.choices, db_index=True)
    property_type = models.ForeignKey(PropertyType, on_delete=models.PROTECT, related_name="properties")
    description = models.TextField(blank=True)
    province = models.ForeignKey(Province, on_delete=models.PROTECT, related_name="properties")
    city = models.ForeignKey(City, on_delete=models.PROTECT, related_name="properties")
    area = models.ForeignKey(Area, on_delete=models.PROTECT, null=True, blank=True, related_name="properties")
    address_public = models.CharField(max_length=300, blank=True)
    google_maps_url = models.URLField(max_length=500, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    public_location_precision = models.CharField(max_length=20, default="approximate")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    is_featured = models.BooleanField(default=False)
    owner_name_private = models.CharField(max_length=160, blank=True)
    owner_phone_private = models.CharField(max_length=20, blank=True)
    show_owner_phone = models.BooleanField(default=False)
    created_by_admin = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_properties")
    amenities = models.ManyToManyField(Amenity, blank=True, related_name="properties")
    # Section-specific financial fields; only the relevant group is populated.
    base_price_per_night = models.PositiveBigIntegerField(null=True, blank=True)
    weekend_price_per_night = models.PositiveBigIntegerField(null=True, blank=True)  # empty = base price
    extra_guest_price = models.PositiveBigIntegerField(null=True, blank=True)
    minimum_nights = models.PositiveSmallIntegerField(null=True, blank=True)
    deposit_amount = models.PositiveBigIntegerField(null=True, blank=True)
    monthly_rent_amount = models.PositiveBigIntegerField(null=True, blank=True)
    sale_price = models.PositiveBigIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    class Meta:
        ordering = ["-published_at","-created_at"]
        constraints = [
            models.CheckConstraint(condition=Q(latitude__isnull=True) | Q(latitude__gte=-90, latitude__lte=90), name="property_latitude_valid"),
            models.CheckConstraint(condition=Q(longitude__isnull=True) | Q(longitude__gte=-180, longitude__lte=180), name="property_longitude_valid"),
            models.CheckConstraint(condition=Q(minimum_nights__isnull=True) | Q(minimum_nights__gte=1), name="property_minimum_nights_positive"),
        ]
        indexes = [models.Index(fields=["section_type","status","city"], name="prop_section_status_city_idx"), models.Index(fields=["is_featured","status"], name="prop_featured_status_idx")]
    def __str__(self):
        return self.title

class PropertyMedia(models.Model):
    class MediaType(models.TextChoices):
        IMAGE = "image","تصویر"
        VIDEO = "video","ویدئو"
        TOUR = "virtual_tour","تور مجازی"
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="media")
    media_type = models.CharField(max_length=16, choices=MediaType.choices, default=MediaType.IMAGE)
    file = models.FileField(upload_to=property_media_path, blank=True)
    media_url = models.URLField(max_length=1000, blank=True, help_text="لینک خارجی؛ فقط وقتی فایل آپلود نشده است.")
    alt_text = models.CharField(max_length=250, blank=True)
    title = models.CharField(max_length=180, blank=True)
    is_cover = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["sort_order","id"]
    def __str__(self):
        return f"{self.property.title} - {self.media_type}"
    def clean(self):
        from django.core.exceptions import ValidationError
        if not self.file and not self.media_url:
            raise ValidationError("یک فایل آپلود کنید یا لینک رسانه را وارد کنید.")

class PropertyAttributeValue(models.Model):
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="attribute_values")
    definition = models.ForeignKey("catalog.PropertyAttributeDefinition", on_delete=models.PROTECT, related_name="values")
    value = models.JSONField()
    class Meta:
        constraints = [models.UniqueConstraint(fields=["property","definition"], name="unique_property_attribute_value")]
