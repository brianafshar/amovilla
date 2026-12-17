from django.db.models import Q
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import HomeSection, HomeSlide
from .serializers import PublicSectionSerializer, PublicSlideSerializer


class HomeContentView(APIView):
    """Public: the slides and sections the admin has switched on, already ordered."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        now = timezone.now()
        slides = HomeSlide.objects.filter(is_active=True).filter(
            Q(starts_at__isnull=True) | Q(starts_at__lte=now), Q(ends_at__isnull=True) | Q(ends_at__gt=now))
        sections = HomeSection.objects.filter(is_active=True)
        ctx = {"request": request}
        return Response({
            "slides": PublicSlideSerializer(slides, many=True, context=ctx).data,
            "sections": PublicSectionSerializer(sections, many=True, context=ctx).data,
        })
