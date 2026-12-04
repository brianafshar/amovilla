from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Province",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100, unique=True)),
                ("slug", models.SlugField(max_length=120, unique=True)),
                ("is_active", models.BooleanField(default=True)),
                ("sort_order", models.PositiveIntegerField(default=0)),
            ],
            options={"ordering": ["sort_order", "name"]},
        ),
        migrations.CreateModel(
            name="City",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100)),
                ("slug", models.SlugField(max_length=140)),
                ("cover_image_url", models.URLField(blank=True)),
                ("description", models.TextField(blank=True)),
                ("seo_title", models.CharField(max_length=160, blank=True)),
                ("seo_description", models.CharField(max_length=320, blank=True)),
                ("is_active", models.BooleanField(default=True)),
                ("show_on_home", models.BooleanField(default=False)),
                ("sort_order", models.PositiveIntegerField(default=0)),
                ("province", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="cities", to="locations.province")),
            ],
            options={"ordering": ["sort_order", "name"]},
        ),
        migrations.CreateModel(
            name="Area",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100)),
                ("slug", models.SlugField(max_length=140)),
                ("is_active", models.BooleanField(default=True)),
                ("sort_order", models.PositiveIntegerField(default=0)),
                ("city", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="areas", to="locations.city")),
            ],
            options={"ordering": ["sort_order", "name"]},
        ),
        migrations.AddConstraint(
            model_name="city",
            constraint=models.UniqueConstraint(fields=("province", "slug"), name="unique_city_slug_per_province"),
        ),
        migrations.AddConstraint(
            model_name="area",
            constraint=models.UniqueConstraint(fields=("city", "slug"), name="unique_area_slug_per_city"),
        ),
    ]
