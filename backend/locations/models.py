from django.db import models
from config.media import city_cover_path

class Province(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["sort_order", "name"]
    def __str__(self):
        return self.name

class City(models.Model):
    province = models.ForeignKey(Province, on_delete=models.PROTECT, related_name="cities")
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=140)
    cover_image = models.ImageField(upload_to=city_cover_path, blank=True)
    cover_image_url = models.URLField(blank=True, help_text="لینک خارجی؛ فقط وقتی تصویر آپلود نشده است.")
    description = models.TextField(blank=True)
    seo_title = models.CharField(max_length=160, blank=True)
    seo_description = models.CharField(max_length=320, blank=True)
    is_active = models.BooleanField(default=True)
    show_on_home = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["sort_order", "name"]
        constraints = [models.UniqueConstraint(fields=["province", "slug"], name="unique_city_slug_per_province")]
    def __str__(self):
        return f"{self.name}، {self.province.name}"

class Area(models.Model):
    city = models.ForeignKey(City, on_delete=models.PROTECT, related_name="areas")
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=140)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["sort_order", "name"]
        constraints = [models.UniqueConstraint(fields=["city", "slug"], name="unique_area_slug_per_city")]
    def __str__(self):
        return f"{self.name}، {self.city.name}"
