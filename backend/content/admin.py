from django.contrib import admin
from .models import AuditLog, HomeSection, HomeSlide

@admin.register(HomeSlide)
class HomeSlideAdmin(admin.ModelAdmin):
    list_display = ("title", "is_active", "sort_order", "starts_at", "ends_at")
    list_filter = ("is_active",)

@admin.register(HomeSection)
class HomeSectionAdmin(admin.ModelAdmin):
    list_display = ("title", "section_type", "is_active", "sort_order")
    list_filter = ("section_type", "is_active")

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("created_at", "actor_mobile", "action", "entity_type", "entity_label")
    list_filter = ("action", "entity_type")
    search_fields = ("actor_mobile", "entity_label")
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False
    def has_delete_permission(self, request, obj=None): return False
