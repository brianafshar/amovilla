import uuid

from django.conf import settings
from django.db import migrations, models
from django.db.models import Q
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("catalog", "0001_initial"),
        ("locations", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Property",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("slug", models.SlugField(max_length=180, unique=True)),
                ("title", models.CharField(max_length=180)),
                ("section_type", models.CharField(choices=[("short_stay", "اجاره کوتاه‌مدت"), ("rent", "رهن و اجاره"), ("sale", "خرید و فروش")], db_index=True, max_length=16)),
                ("description", models.TextField(blank=True)),
                ("address_public", models.CharField(blank=True, max_length=300)),
                ("latitude", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("longitude", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("public_location_precision", models.CharField(default="approximate", max_length=20)),
                ("status", models.CharField(choices=[("draft", "پیش‌نویس"), ("active", "فعال"), ("inactive", "غیرفعال"), ("sold", "فروخته‌شده"), ("rented", "اجاره‌داده‌شده"), ("archived", "بایگانی")], db_index=True, default="draft", max_length=12)),
                ("is_featured", models.BooleanField(default=False)),
                ("owner_name_private", models.CharField(blank=True, max_length=160)),
                ("owner_phone_private", models.CharField(blank=True, max_length=20)),
                ("show_owner_phone", models.BooleanField(default=False)),
                ("base_price_per_night", models.PositiveBigIntegerField(blank=True, null=True)),
                ("extra_guest_price", models.PositiveBigIntegerField(blank=True, null=True)),
                ("minimum_nights", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("deposit_amount", models.PositiveBigIntegerField(blank=True, null=True)),
                ("monthly_rent_amount", models.PositiveBigIntegerField(blank=True, null=True)),
                ("sale_price", models.PositiveBigIntegerField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("published_at", models.DateTimeField(blank=True, null=True)),
                ("area", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="properties", to="locations.area")),
                ("city", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="properties", to="locations.city")),
                ("created_by_admin", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="created_properties", to=settings.AUTH_USER_MODEL)),
                ("property_type", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="properties", to="catalog.propertytype")),
                ("province", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="properties", to="locations.province")),
                ("amenities", models.ManyToManyField(blank=True, related_name="properties", to="catalog.amenity")),
            ],
            options={
                "ordering": ["-published_at", "-created_at"],
                "indexes": [
                    models.Index(fields=["section_type", "status", "city"], name="prop_section_status_city_idx"),
                    models.Index(fields=["is_featured", "status"], name="prop_featured_status_idx"),
                ],
            },
        ),
        migrations.AddConstraint(
            model_name="property",
            constraint=models.CheckConstraint(condition=Q(latitude__isnull=True) | Q(latitude__gte=-90, latitude__lte=90), name="property_latitude_valid"),
        ),
        migrations.AddConstraint(
            model_name="property",
            constraint=models.CheckConstraint(condition=Q(longitude__isnull=True) | Q(longitude__gte=-180, longitude__lte=180), name="property_longitude_valid"),
        ),
        migrations.AddConstraint(
            model_name="property",
            constraint=models.CheckConstraint(condition=Q(minimum_nights__isnull=True) | Q(minimum_nights__gte=1), name="property_minimum_nights_positive"),
        ),
        migrations.CreateModel(
            name="PropertyMedia",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("media_type", models.CharField(choices=[("image", "تصویر"), ("video", "ویدئو"), ("virtual_tour", "تور مجازی")], default="image", max_length=16)),
                ("media_url", models.URLField(max_length=1000)),
                ("alt_text", models.CharField(blank=True, max_length=250)),
                ("title", models.CharField(blank=True, max_length=180)),
                ("is_cover", models.BooleanField(default=False)),
                ("sort_order", models.PositiveIntegerField(default=0)),
                ("property", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="media", to="properties.property")),
            ],
            options={"ordering": ["sort_order", "id"]},
        ),
        migrations.CreateModel(
            name="PropertyAttributeValue",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("value", models.JSONField()),
                ("definition", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="values", to="catalog.propertyattributedefinition")),
                ("property", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="attribute_values", to="properties.property")),
            ],
        ),
        migrations.AddConstraint(
            model_name="propertyattributevalue",
            constraint=models.UniqueConstraint(fields=("property", "definition"), name="unique_property_attribute_value"),
        ),
    ]
