from django.contrib import admin
from .models import Booking, Payment, ViewingRequest

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id","guest","listing_id","check_in","check_out","status","total_amount")
    list_filter = ("status","check_in")
    search_fields = ("id","listing_id","guest__username")

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("id","booking","amount","status","gateway","created_at")
    list_filter = ("status","gateway")


@admin.register(ViewingRequest)
class ViewingRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "property", "first_name", "last_name", "phone", "status", "scheduled_at", "created_at")
    list_filter = ("status",)
    search_fields = ("first_name", "last_name", "phone", "property__title")
