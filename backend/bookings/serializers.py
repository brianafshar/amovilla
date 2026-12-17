from rest_framework import serializers
import re
from properties.models import Property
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
    property = serializers.SlugRelatedField(slug_field="slug", queryset=Property.objects.filter(status=Property.Status.ACTIVE, section_type__in=["rent", "sale"]))

    class Meta:
        model = ViewingRequest
        fields = ["id", "property", "first_name", "last_name", "phone", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    def validate_phone(self, value):
        from accounts.managers import UserManager
        value = UserManager.normalize_mobile(value)
        if not re.fullmatch(r"0\d{10}", value):
            raise serializers.ValidationError("شماره تماس معتبر نیست.")
        return value
