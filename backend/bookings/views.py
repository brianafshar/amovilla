from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .models import Booking
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle
from .serializers import BookingSerializer, ViewingRequestCreateSerializer

class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get","post","head","options"]

    def get_queryset(self):
        return Booking.objects.filter(guest=self.request.user)

    def perform_create(self, serializer):
        raise ValidationError({"detail":"ثبت رزرو تا اتصال سرویس قیمت‌گذاری و کنترل ظرفیت اقامتگاه فعال نشده است."})

    @action(detail=True, methods=["post"], url_path="start-payment")
    def start_payment(self, request, pk=None):
        booking = self.get_object()
        if booking.status != Booking.Status.PENDING_PAYMENT:
            return Response({"detail":"این رزرو در وضعیت قابل پرداخت نیست."},status=status.HTTP_409_CONFLICT)
        return Response({"detail":"درگاه پرداخت هنوز انتخاب و پیکربندی نشده است."},status=status.HTTP_503_SERVICE_UNAVAILABLE)


class ViewingRequestCreateView(generics.CreateAPIView):
    """Rent/sale properties only have viewing requests (no payment). Open to visitors; throttled."""
    serializer_class = ViewingRequestCreateSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "viewing_request"

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(customer=user)
