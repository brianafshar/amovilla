import re
import uuid

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Max
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers

from bookings.availability import overlapping
from properties.maps import coords_from_maps_url
from bookings.models import Booking, ViewingRequest
from catalog.models import Amenity, PropertyAttributeDefinition, PropertyType
from config.media import validate_video
from content.models import AuditLog, Holiday, HomeSection, HomeSlide
from locations.models import Area, City, Province
from properties.models import Property, PropertyAttributeValue, PropertyMedia
from properties.serializers import PropertySerializer

from .fields import OptimizedImageField

SECTION_KEYS = {"short_stay", "rent", "sale"}


def make_slug(text: str, prefix: str) -> str:
    base = slugify(text or "")
    return base or f"{prefix}-{uuid.uuid4().hex[:6]}"


def unique_slug(model, wanted: str, prefix: str, exclude_pk=None, **scope) -> str:
    slug = make_slug(wanted, prefix)
    candidate, n = slug, 2
    while model.objects.filter(slug=candidate, **scope).exclude(pk=exclude_pk).exists():
        candidate = f"{slug}-{n}"
        n += 1
    return candidate


ACTIVE_DEFAULT = {"is_active": {"default": True}}


def validate_sections(value):
    if not isinstance(value, list) or any(v not in SECTION_KEYS for v in value):
        raise serializers.ValidationError("بخش‌های انتخاب‌شده معتبر نیستند.")
    return value


def validate_link(value: str) -> str:
    value = (value or "").strip()
    if not value:
        return value
    if value.startswith("/") and not value.startswith("//"):
        return value
    if re.match(r"^https?://", value, re.I):
        return value
    raise serializers.ValidationError("لینک باید با / یا https:// شروع شود.")


class SlugMixin:
    """Slug is optional on write: generated from the name (or random when the name is Persian)."""
    slug_source = "name"
    slug_prefix = "item"
    slug_scope: tuple = ()

    def _fill_slug(self, attrs):
        instance = self.instance
        slug = (attrs.get("slug") or "").strip()
        scope = {f: attrs.get(f, getattr(instance, f, None)) for f in self.slug_scope}
        if slug:
            if self.Meta.model.objects.filter(slug=slug, **scope).exclude(pk=getattr(instance, "pk", None)).exists():
                raise serializers.ValidationError({"slug": "این اسلاگ قبلاً استفاده شده است."})
            attrs["slug"] = slug
        elif instance is None or "slug" in attrs:
            source = attrs.get(self.slug_source, getattr(instance, self.slug_source, ""))
            attrs["slug"] = unique_slug(self.Meta.model, source, self.slug_prefix, getattr(instance, "pk", None), **scope)
        return attrs


# ---------- locations ----------
class AdminProvinceSerializer(SlugMixin, serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True, max_length=120)
    city_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Province
        fields = ["id", "name", "slug", "is_active", "sort_order", "city_count"]
        extra_kwargs = ACTIVE_DEFAULT

    def validate(self, attrs):
        return self._fill_slug(attrs)


class AdminCitySerializer(SlugMixin, serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True, max_length=140)
    slug_prefix = "city"
    slug_scope = ("province",)
    province_name = serializers.CharField(source="province.name", read_only=True)
    cover_image = OptimizedImageField(required=False, allow_null=True)
    cover = serializers.SerializerMethodField()
    property_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = City
        fields = ["id", "province", "province_name", "name", "slug", "cover_image", "cover", "cover_image_url", "description",
                  "seo_title", "seo_description", "is_active", "show_on_home", "sort_order", "property_count"]
        validators = []
        extra_kwargs = ACTIVE_DEFAULT

    def get_cover(self, obj):
        if obj.cover_image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ""

    def validate(self, attrs):
        return self._fill_slug(attrs)


class AdminAreaSerializer(SlugMixin, serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True, max_length=140)
    slug_prefix = "area"
    slug_scope = ("city",)
    city_name = serializers.CharField(source="city.name", read_only=True)

    class Meta:
        model = Area
        fields = ["id", "city", "city_name", "name", "slug", "is_active", "sort_order"]
        validators = []
        extra_kwargs = ACTIVE_DEFAULT

    def validate(self, attrs):
        return self._fill_slug(attrs)


# ---------- catalog ----------
class AdminPropertyTypeSerializer(SlugMixin, serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    slug_prefix = "type"
    applicable_sections = serializers.JSONField(required=False, validators=[validate_sections])

    class Meta:
        model = PropertyType
        fields = ["id", "name", "slug", "applicable_sections", "is_active", "sort_order"]
        extra_kwargs = ACTIVE_DEFAULT

    def validate(self, attrs):
        return self._fill_slug(attrs)


class AdminAmenitySerializer(SlugMixin, serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    slug_prefix = "amenity"
    applicable_sections = serializers.JSONField(required=False, validators=[validate_sections])

    class Meta:
        model = Amenity
        fields = ["id", "name", "slug", "icon", "group", "applicable_sections", "is_filterable", "is_active", "sort_order"]
        extra_kwargs = {"is_active": {"default": True}, "is_filterable": {"default": True}}

    def validate(self, attrs):
        return self._fill_slug(attrs)


class AdminAttributeDefinitionSerializer(serializers.ModelSerializer):
    key = serializers.SlugField(max_length=80)
    applicable_sections = serializers.JSONField(required=False, validators=[validate_sections])
    choices = serializers.JSONField(required=False)

    class Meta:
        model = PropertyAttributeDefinition
        fields = ["id", "key", "label", "data_type", "unit", "choices", "applicable_sections", "is_required",
                  "is_filterable", "is_public", "sort_order", "is_active"]
        extra_kwargs = {"is_active": {"default": True}, "is_public": {"default": True}}

    def validate_choices(self, value):
        if not isinstance(value, list) or any(not isinstance(v, str) or not v.strip() or len(v) > 100 for v in value):
            raise serializers.ValidationError("گزینه‌ها باید فهرستی از متن‌های کوتاه باشند.")
        return [v.strip() for v in value]

    def validate(self, attrs):
        data_type = attrs.get("data_type", getattr(self.instance, "data_type", None))
        choices = attrs.get("choices", getattr(self.instance, "choices", []))
        if data_type == "choice" and not choices:
            raise serializers.ValidationError({"choices": "برای نوع «انتخابی» حداقل یک گزینه لازم است."})
        if data_type != "choice":
            attrs["choices"] = []
        return attrs


# ---------- properties ----------
class AdminPropertyMediaSerializer(serializers.ModelSerializer):
    file = serializers.FileField(required=False, allow_null=True, write_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = PropertyMedia
        fields = ["id", "property", "media_type", "file", "media_url", "url", "alt_text", "title", "is_cover", "sort_order"]
        extra_kwargs = {"media_url": {"required": False, "allow_blank": True}, "sort_order": {"required": False}}

    def get_url(self, obj):
        if obj.file:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return obj.media_url

    def validate(self, attrs):
        inst = self.instance
        media_type = attrs.get("media_type", getattr(inst, "media_type", PropertyMedia.MediaType.IMAGE))
        upload = attrs.get("file")
        has_file = bool(upload) or bool(inst and inst.file and "file" not in attrs)
        link = attrs.get("media_url", getattr(inst, "media_url", ""))
        if not has_file and not link:
            raise serializers.ValidationError({"file": "یک فایل آپلود کنید یا لینک رسانه را وارد کنید."})
        if media_type == PropertyMedia.MediaType.TOUR:
            if upload:
                raise serializers.ValidationError({"file": "تور مجازی فقط با لینک ثبت می‌شود."})
        if upload:
            try:
                if media_type == PropertyMedia.MediaType.IMAGE:
                    from config.media import optimize_image
                    attrs["file"] = optimize_image(upload)
                else:
                    validate_video(upload)
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"file": exc.messages})
        if link:
            if not re.match(r"^https?://", link, re.I):
                raise serializers.ValidationError({"media_url": "لینک رسانه باید با https:// شروع شود."})
        if attrs.get("is_cover") and media_type != PropertyMedia.MediaType.IMAGE:
            raise serializers.ValidationError({"is_cover": "فقط تصویر می‌تواند کاور باشد."})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        prop = validated_data["property"]
        if validated_data.get("sort_order") is None:
            validated_data["sort_order"] = (prop.media.aggregate(m=Max("sort_order"))["m"] or 0) + 1
        is_image = validated_data.get("media_type", "image") == "image"
        if is_image and not prop.media.filter(is_cover=True).exists():
            validated_data["is_cover"] = True
        instance = super().create(validated_data)
        if instance.is_cover:
            prop.media.exclude(pk=instance.pk).update(is_cover=False)
        return instance

    @transaction.atomic
    def update(self, instance, validated_data):
        validated_data.pop("property", None)  # media never moves between properties
        old_file = instance.file if "file" in validated_data else None
        instance = super().update(instance, validated_data)
        if instance.is_cover:
            instance.property.media.exclude(pk=instance.pk).update(is_cover=False)
        if old_file:
            old_file.delete(save=False)
        return instance


class AdminAttributeInputSerializer(serializers.Serializer):
    definition = serializers.PrimaryKeyRelatedField(queryset=PropertyAttributeDefinition.objects.filter(is_active=True))
    value = serializers.JSONField()


class AdminPropertySerializer(PropertySerializer):
    media = AdminPropertyMediaSerializer(many=True, read_only=True)
    amenities = serializers.PrimaryKeyRelatedField(many=True, queryset=Amenity.objects.all(), required=False)
    attributes = AdminAttributeInputSerializer(many=True, required=False, write_only=True)
    attribute_values = serializers.SerializerMethodField()
    slug = serializers.SlugField(required=False, allow_blank=True, max_length=180)
    cover_url = serializers.SerializerMethodField()
    media_count = serializers.SerializerMethodField()
    amenity_names = None  # drop the public read-only field; `amenities` (ids) is writable here

    class Meta(PropertySerializer.Meta):
        fields = [
            "id", "slug", "title", "section_type", "property_type", "property_type_name", "description",
            "province", "province_name", "city", "city_name", "area", "address_public", "google_maps_url", "latitude", "longitude",
            "public_location_precision", "status", "is_featured", "amenities", "attributes", "attribute_values",
            "owner_name_private", "owner_phone_private", "show_owner_phone",
            "base_price_per_night", "weekend_price_per_night", "extra_guest_price", "minimum_nights", "deposit_amount", "monthly_rent_amount",
            "sale_price", "media", "cover_url", "media_count", "created_at", "updated_at", "published_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "published_at"]

    def get_media_count(self, obj):
        return len(obj.media.all())

    def get_cover_url(self, obj):
        images = [m for m in obj.media.all() if m.media_type == "image"]
        cover = next((m for m in images if m.is_cover), images[0] if images else None)
        if not cover:
            return ""
        if cover.file:
            request = self.context.get("request")
            return request.build_absolute_uri(cover.file.url) if request else cover.file.url
        return cover.media_url

    def get_attribute_values(self, obj):
        return [{"definition": v.definition_id, "key": v.definition.key, "label": v.definition.label, "value": v.value}
                for v in obj.attribute_values.all()]

    # -- validation --
    def validate_google_maps_url(self, value):
        from urllib.parse import urlparse
        host = (urlparse(value).hostname or "").lower()
        if value and not (host == "google.com" or host.endswith(".google.com") or host in ("maps.app.goo.gl", "goo.gl")):
            raise serializers.ValidationError("لینک باید از گوگل مپ باشد (مثلاً https://maps.app.goo.gl/...).")
        return value

    def validate(self, attrs):
        url = attrs.get("google_maps_url")
        had_coords = attrs.get("latitude") is not None or (self.instance is not None and self.instance.latitude is not None)
        if url and not had_coords and (self.instance is None or url != self.instance.google_maps_url):
            found = coords_from_maps_url(url)  # fills the map preview when the admin only pasted the link
            if found:
                attrs["latitude"], attrs["longitude"] = round(found[0], 6), round(found[1], 6)
        attrs = super().validate(attrs)  # financial / location / type rules shared with the public serializer
        inst = self.instance
        section = attrs.get("section_type", getattr(inst, "section_type", None))
        status = attrs.get("status", getattr(inst, "status", Property.Status.DRAFT))
        phone = attrs.get("owner_phone_private", getattr(inst, "owner_phone_private", ""))
        if attrs.get("show_owner_phone", getattr(inst, "show_owner_phone", False)) and not phone:
            raise serializers.ValidationError({"show_owner_phone": "برای نمایش شماره مالک، ابتدا شماره او را وارد کنید."})
        if section != "short_stay":
            attrs["minimum_nights"] = None
            attrs["extra_guest_price"] = None
        # attributes: type, section and required checks
        provided = attrs.get("attributes")
        values_by_def = {}
        if provided is not None:
            for item in provided:
                d = item["definition"]
                if d.applicable_sections and section not in d.applicable_sections:
                    raise serializers.ValidationError({"attributes": f"ویژگی «{d.label}» برای این بخش فعال نیست."})
                values_by_def[d.pk] = self._clean_value(d, item["value"])
            attrs["attributes"] = [{"definition": PropertyAttributeDefinition.objects.get(pk=k), "value": v} for k, v in values_by_def.items()]
        if status == Property.Status.ACTIVE:
            if not inst or not inst.media.filter(media_type="image").exists():
                raise serializers.ValidationError({"status": "برای انتشار، حداقل یک تصویر برای ملک ثبت کنید."})
            existing = {v.definition_id for v in inst.attribute_values.all()} if inst else set()
            have = set(values_by_def) if provided is not None else existing
            missing = PropertyAttributeDefinition.objects.filter(is_active=True, is_required=True).exclude(pk__in=have)
            missing = [d.label for d in missing if not d.applicable_sections or section in d.applicable_sections]
            if missing:
                raise serializers.ValidationError({"attributes": "ویژگی‌های اجباری تکمیل نشده‌اند: " + "، ".join(missing)})
        return attrs

    @staticmethod
    def _clean_value(d, value):
        err = serializers.ValidationError({"attributes": f"مقدار «{d.label}» معتبر نیست."})
        if d.data_type == "number":
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                try:
                    value = float(str(value).replace(",", "").strip())
                except ValueError:
                    raise err
            if value != value or abs(value) > 1e12:
                raise err
            return int(value) if float(value).is_integer() else value
        if d.data_type == "boolean":
            if not isinstance(value, bool):
                raise err
            return value
        if not isinstance(value, str) or len(value) > 500:
            raise err
        value = value.strip()
        if d.data_type == "choice" and value not in d.choices:
            raise err
        return value

    # -- persistence --
    def _apply_publish(self, validated):
        if validated.get("status") == Property.Status.ACTIVE and not (self.instance and self.instance.published_at):
            validated["published_at"] = timezone.now()

    def _save_attributes(self, prop, attributes):
        if attributes is None:
            return
        keep = []
        for item in attributes:
            obj, _ = PropertyAttributeValue.objects.update_or_create(property=prop, definition=item["definition"], defaults={"value": item["value"]})
            keep.append(obj.pk)
        prop.attribute_values.exclude(pk__in=keep).delete()

    @transaction.atomic
    def create(self, validated_data):
        attributes = validated_data.pop("attributes", None)
        amenities = validated_data.pop("amenities", [])
        if not validated_data.get("slug"):
            validated_data["slug"] = unique_slug(Property, validated_data["title"], "property")
        elif Property.objects.filter(slug=validated_data["slug"]).exists():
            raise serializers.ValidationError({"slug": "این اسلاگ قبلاً استفاده شده است."})
        self._apply_publish(validated_data)
        prop = Property.objects.create(**validated_data)
        prop.amenities.set(amenities)
        self._save_attributes(prop, attributes)
        return prop

    @transaction.atomic
    def update(self, instance, validated_data):
        attributes = validated_data.pop("attributes", None)
        amenities = validated_data.pop("amenities", None)
        slug = validated_data.get("slug")
        if slug is not None:
            if slug == "":
                validated_data.pop("slug")
            elif Property.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
                raise serializers.ValidationError({"slug": "این اسلاگ قبلاً استفاده شده است."})
        self._apply_publish(validated_data)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        if amenities is not None:
            instance.amenities.set(amenities)
        self._save_attributes(instance, attributes)
        return instance


# ---------- content ----------
class AdminHomeSlideSerializer(serializers.ModelSerializer):
    image = OptimizedImageField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HomeSlide
        fields = ["id", "image", "image_url", "title", "description", "target_url", "is_active", "sort_order", "starts_at", "ends_at"]
        extra_kwargs = {"sort_order": {"required": False}, "is_active": {"default": True}}

    def get_image_url(self, obj):
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if obj.image and request else (obj.image.url if obj.image else "")

    def to_internal_value(self, data):
        # On update the image is optional (keep the current one).
        if self.instance is not None:
            self.fields["image"].required = False
        return super().to_internal_value(data)

    def validate_target_url(self, value):
        return validate_link(value)

    def validate(self, attrs):
        start = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        end = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if start and end and end <= start:
            raise serializers.ValidationError({"ends_at": "پایان انتشار باید بعد از شروع باشد."})
        return attrs

    def create(self, validated_data):
        if validated_data.get("sort_order") is None:
            validated_data["sort_order"] = (HomeSlide.objects.aggregate(m=Max("sort_order"))["m"] or 0) + 1
        return super().create(validated_data)


SECTION_CONFIG_RULES = {
    "latest_properties": {"limit": (int, 1, 12), "section": (str, ("", "short_stay", "rent", "sale"))},
    "featured_properties": {"limit": (int, 1, 12), "section": (str, ("", "short_stay", "rent", "sale"))},
    "popular_destinations": {"limit": (int, 1, 12)},
    "section_entries": {},
    "about": {},
    "cta": {"button_label": (str, None), "button_url": (str, None)},
}


class AdminHomeSectionSerializer(serializers.ModelSerializer):
    configuration = serializers.JSONField(required=False)

    class Meta:
        model = HomeSection
        fields = ["id", "section_type", "title", "subtitle", "configuration", "is_active", "sort_order", "see_all_url"]
        extra_kwargs = {"sort_order": {"required": False}, "is_active": {"default": True}}

    def validate_see_all_url(self, value):
        return validate_link(value)

    def validate(self, attrs):
        stype = attrs.get("section_type", getattr(self.instance, "section_type", None))
        config = attrs.get("configuration", getattr(self.instance, "configuration", {})) or {}
        rules = SECTION_CONFIG_RULES.get(stype, {})
        if not isinstance(config, dict) or set(config) - set(rules):
            raise serializers.ValidationError({"configuration": "تنظیمات این سکشن معتبر نیست."})
        clean = {}
        for key, value in config.items():
            kind, *rest = rules[key]
            if kind is int:
                lo, hi = rest
                if isinstance(value, bool) or not isinstance(value, int) or not lo <= value <= hi:
                    raise serializers.ValidationError({"configuration": f"«{key}» باید عددی بین {lo} و {hi} باشد."})
            else:
                if not isinstance(value, str) or len(value) > 200 or (rest[0] and value not in rest[0]):
                    raise serializers.ValidationError({"configuration": f"مقدار «{key}» معتبر نیست."})
                if key == "button_url":
                    value = validate_link(value)
            clean[key] = value
        attrs["configuration"] = clean
        return attrs

    def create(self, validated_data):
        if validated_data.get("sort_order") is None:
            validated_data["sort_order"] = (HomeSection.objects.aggregate(m=Max("sort_order"))["m"] or 0) + 1
        return super().create(validated_data)


# ---------- bookings & viewing requests ----------
BOOKING_TRANSITIONS = {
    Booking.Status.PENDING_PAYMENT: {Booking.Status.CONFIRMED, Booking.Status.CANCELLED, Booking.Status.EXPIRED},
    Booking.Status.CONFIRMED: {Booking.Status.CANCELLED},
    Booking.Status.CANCELLED: set(),
    Booking.Status.EXPIRED: set(),
}


class AdminBookingSerializer(serializers.ModelSerializer):
    guest_mobile = serializers.SerializerMethodField()
    guest_name = serializers.SerializerMethodField()
    property_title = serializers.SerializerMethodField()
    property_slug = serializers.SerializerMethodField()
    allowed_transitions = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = ["id", "guest_mobile", "guest_name", "listing_id", "property_title", "property_slug", "check_in", "check_out",
                  "guests_count", "total_amount", "status", "allowed_transitions", "created_at", "updated_at"]
        read_only_fields = [f for f in fields if f != "status"]

    def _prop(self, obj):
        cache = self.context.setdefault("_props", {})
        if obj.listing_id not in cache:
            cache[obj.listing_id] = Property.objects.filter(pk=obj.listing_id).only("title", "slug").first()
        return cache[obj.listing_id]

    def get_guest_mobile(self, obj):
        return obj.guest_phone or (obj.guest.mobile if obj.guest else "")

    def get_guest_name(self, obj):
        return obj.guest_name or (f"{obj.guest.first_name} {obj.guest.last_name}".strip() if obj.guest else "")

    def get_property_title(self, obj):
        p = self._prop(obj)
        return p.title if p else "ملک حذف‌شده"

    def get_property_slug(self, obj):
        p = self._prop(obj)
        return p.slug if p else ""

    def get_allowed_transitions(self, obj):
        return sorted(BOOKING_TRANSITIONS.get(obj.status, set()))

    def validate_status(self, value):
        if value != self.instance.status and value not in BOOKING_TRANSITIONS.get(self.instance.status, set()):
            raise serializers.ValidationError("این تغییر وضعیت برای رزرو مجاز نیست.")
        if value == Booking.Status.CONFIRMED and overlapping(self.instance.listing_id, self.instance.check_in, self.instance.check_out, [Booking.Status.CONFIRMED], self.instance.pk).exists():
            raise serializers.ValidationError("این تاریخ‌ها قبلاً با یک رزرو پرداخت‌شده پر شده است.")
        return value


class AdminViewingRequestSerializer(serializers.ModelSerializer):
    property_title = serializers.CharField(source="property.title", read_only=True)
    property_slug = serializers.CharField(source="property.slug", read_only=True)
    property_section = serializers.CharField(source="property.section_type", read_only=True)
    customer_mobile = serializers.CharField(source="customer.mobile", read_only=True, default="")
    booking_id = serializers.SerializerMethodField()
    booking_status = serializers.SerializerMethodField()

    class Meta:
        model = ViewingRequest
        fields = ["id", "property", "property_title", "property_slug", "property_section", "customer_mobile", "first_name", "last_name",
                  "phone", "check_in", "check_out", "guests_count", "estimated_total", "booking_id", "booking_status", "status", "admin_note", "scheduled_at", "completed_at", "customer_interest_status", "created_at", "updated_at"]
        read_only_fields = ["id", "property", "first_name", "last_name", "phone", "check_in", "check_out", "guests_count", "estimated_total", "booking_id", "booking_status", "completed_at", "customer_interest_status", "created_at", "updated_at"]

    def get_booking_id(self, obj):
        b = getattr(obj, "booking", None)
        return str(b.id) if b else None

    def get_booking_status(self, obj):
        b = getattr(obj, "booking", None)
        return b.status if b else None

    def validate(self, attrs):
        status = attrs.get("status", self.instance.status)
        scheduled = attrs.get("scheduled_at", self.instance.scheduled_at)
        if status == ViewingRequest.Status.SCHEDULED and not scheduled and self.instance.property.section_type != "short_stay":
            raise serializers.ValidationError({"scheduled_at": "برای وضعیت «زمان تأیید شد» زمان بازدید را وارد کنید."})
        return attrs

    def update(self, instance, validated_data):
        if validated_data.get("status") == ViewingRequest.Status.DONE and not instance.completed_at:
            validated_data["completed_at"] = timezone.now()
        return super().update(instance, validated_data)


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = ["id", "actor_mobile", "action", "entity_type", "entity_id", "entity_label", "summary", "created_at"]


# ---------- holidays ----------
class AdminHolidaySerializer(serializers.ModelSerializer):
    date = serializers.CharField(max_length=20)

    class Meta:
        model = Holiday
        fields = ["id", "date", "title"]

    def validate_date(self, value):
        parts = value.strip().replace("-", "/").split("/")
        try:
            year, month, day = (int(p) for p in parts)  # int() also reads Persian digits
        except ValueError:
            raise serializers.ValidationError("تاریخ را مثل 1405/10/13 وارد کنید.")
        if not (1400 <= year <= 1500 and 1 <= month <= 12 and 1 <= day <= (31 if month <= 6 else 30)):
            raise serializers.ValidationError("تاریخ معتبر نیست.")
        date = f"{year}/{month:02d}/{day:02d}"
        if Holiday.objects.filter(date=date).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError("این تاریخ قبلاً ثبت شده است.")
        return date
