from django.contrib import admin
from .models import Property, PropertyMedia, PropertyAttributeValue

class PropertyMediaInline(admin.TabularInline):
    model = PropertyMedia
    extra = 0

class PropertyAttributeInline(admin.TabularInline):
    model = PropertyAttributeValue
    extra = 0

@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ("title","section_type","city","status","is_featured","created_at")
    list_filter = ("section_type","status","is_featured","province","city")
    search_fields = ("title","slug","owner_name_private","owner_phone_private")
    prepopulated_fields = {"slug":("title",)}
    filter_horizontal = ("amenities",)
    inlines = [PropertyMediaInline,PropertyAttributeInline]
    readonly_fields = ("created_at","updated_at","published_at")
