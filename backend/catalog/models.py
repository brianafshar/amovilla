from django.db import models

SECTIONS = [("short_stay","اجاره کوتاه‌مدت"),("rent","رهن و اجاره"),("sale","خرید و فروش")]

class PropertyType(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    applicable_sections = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["sort_order","name"]
    def __str__(self):
        return self.name

class Amenity(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=80, blank=True)
    group = models.CharField(max_length=80, blank=True)
    applicable_sections = models.JSONField(default=list, blank=True)
    is_filterable = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    class Meta:
        ordering = ["group","sort_order","name"]
    def __str__(self):
        return self.name

class PropertyAttributeDefinition(models.Model):
    class DataType(models.TextChoices):
        TEXT = "text","متن"
        NUMBER = "number","عدد"
        BOOLEAN = "boolean","بله/خیر"
        CHOICE = "choice","انتخابی"
    key = models.SlugField(max_length=80, unique=True)
    label = models.CharField(max_length=100)
    data_type = models.CharField(max_length=12, choices=DataType.choices)
    unit = models.CharField(max_length=30, blank=True)
    choices = models.JSONField(default=list, blank=True)
    applicable_sections = models.JSONField(default=list, blank=True)
    is_required = models.BooleanField(default=False)
    is_filterable = models.BooleanField(default=False)
    is_public = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    class Meta:
        ordering = ["sort_order","label"]
    def __str__(self):
        return self.label
