from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from .models import Booking, Payment
from .serializers import BookingSerializer, PaymentSerializer

class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get","post","head","options"]
    def get_queryset(self):
        return Booking.objects.filter(guest=self.request.user).prefetch_related("payments")
    @transaction.atomic
    def perform_create(self, serializer):
        # Listing availability and server-side pricing are wired in the listings domain next.
        serializer.save(guest=self.request.user)
    @action(detail=True, methods=["post"], url_path="start-payment")
    def start_payment(self, request, pk=None):
        booking = self.get_object()
        if booking.status != Booking.Status.PENDING_PAYMENT:
            return Response({"detail":"این رزرو در وضعیت قابل پرداخت نیست."},status=status.HTTP_409_CONFLICT)
        payment = Payment.objects.create(booking=booking,amount=booking.total_amount)
        return Response({"payment":PaymentSerializer(payment).data,
                         "detail":"درگاه پرداخت هنوز پیکربندی نشده است."},
                        status=status.HTTP_503_SERVICE_UNAVAILABLE)
