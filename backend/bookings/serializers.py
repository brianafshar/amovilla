from rest_framework import serializers
import re

from django.utils import timezone
from properties.models import Property
from .availability import overlapping
from .models import Booking, Payment, ViewingRequest

class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ["id","listing_id","check_in","check_out","guests_count","total_amount","status","created_at"]
        read_only_fields = ["id","total_amount","status","created_at"]

class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id","booking","amount","status","gateway","created_at"]
        read_only_fields = fields


class ViewingRequestCreateSerializer(serializers.ModelSerializer):
    property = serializers.SlugRelatedField(slug_field="slug", queryset=Property.objects.filter(status=Property.Status.ACTIVE, section_type__in=["short_stay", "rent", "sale"]))

    class Meta:
        model = ViewingRequest
        fields = ["id", "property", "first_name", "last_name", "phone", "check_in", "check_out", "guests_count", "estimated_total", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    def validate_phone(self, value):
        from accounts.managers import UserManager
        value = UserManager.normalize_mobile(value)
        if not re.fullmatch(r"0\d{10}", value):
            raise serializers.ValidationError("شماره تماس معتبر نیست.")
        return value

    def validate(self, attrs):
        prop = attrs["property"]
        if prop.section_type != "short_stay":
            for field in ("check_in", "check_out", "guests_count", "estimated_total"):
                attrs[field] = None
            return attrs
        check_in, check_out, guests = attrs.get("check_in"), attrs.get("check_out"), attrs.get("guests_count")
        if not (check_in and check_out):
            raise serializers.ValidationError({"check_in": "تاریخ ورود و خروج را انتخاب کنید."})
        if check_in < timezone.localdate():
            raise serializers.ValidationError({"check_in": "تاریخ ورود نمی‌تواند گذشته باشد."})
        nights = (check_out - check_in).days
        if nights < 1:
            raise serializers.ValidationError({"check_out": "تاریخ خروج باید بعد از ورود باشد."})
        if nights < (prop.minimum_nights or 1):
            raise serializers.ValidationError({"check_out": f"حداقل مدت اقامت {prop.minimum_nights} شب است."})
        if not guests or not 1 <= guests <= 100:
            raise serializers.ValidationError({"guests_count": "تعداد نفرات را مشخص کنید."})
        if overlapping(prop.id, check_in, check_out, [Booking.Status.CONFIRMED]).exists():
            raise serializers.ValidationError({"check_in": "این تاریخ‌ها قبلاً رزرو شده‌اند. تاریخ دیگری انتخاب کنید."})
        return attrs
