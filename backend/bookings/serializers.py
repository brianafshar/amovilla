from rest_framework import serializers
from .models import Booking, Payment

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
