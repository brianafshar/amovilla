from django.contrib import admin
from .models import Province, City, Area
@admin.register(Province)
class ProvinceAdmin(admin.ModelAdmin):
    list_display = ("name","is_active","sort_order")
    list_filter = ("is_active",)
    search_fields = ("name",)
@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ("name","province","is_active","show_on_home","sort_order")
    list_filter = ("province","is_active","show_on_home")
    search_fields = ("name","province__name")
@admin.register(Area)
class AreaAdmin(admin.ModelAdmin):
    list_display = ("name","city","is_active","sort_order")
    list_filter = ("city","is_active")
    search_fields = ("name","city__name")
