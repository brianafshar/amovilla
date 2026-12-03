from django.contrib import admin
from .models import PropertyType, Amenity, PropertyAttributeDefinition
@admin.register(PropertyType)
class PropertyTypeAdmin(admin.ModelAdmin):
    list_display = ("name","slug","is_active","sort_order")
    list_filter = ("is_active",)
    search_fields = ("name","slug")
@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ("name","group","is_filterable","is_active","sort_order")
    list_filter = ("group","is_active","is_filterable")
    search_fields = ("name","slug")
@admin.register(PropertyAttributeDefinition)
class PropertyAttributeDefinitionAdmin(admin.ModelAdmin):
    list_display = ("label","key","data_type","is_required","is_filterable","is_active")
    list_filter = ("data_type","is_active","is_filterable")
    search_fields = ("label","key")
