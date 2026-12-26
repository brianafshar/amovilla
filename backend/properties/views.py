from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from bookings.availability import booked_nights
from rest_framework.permissions import AllowAny, IsAdminUser
from .models import Property
from .serializers import PropertySerializer

class PropertyViewSet(viewsets.ModelViewSet):
    serializer_class = PropertySerializer
    lookup_field = "slug"
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ["title","description","city__name","area__name"]
    ordering_fields = ["created_at","published_at","title"]
    ordering = ["-published_at"]

    def get_permissions(self):
        return [AllowAny()] if self.action in ["list","retrieve","unavailable"] else [IsAdminUser()]

    def get_queryset(self):
        qs = Property.objects.select_related("province","city","area","property_type").prefetch_related("media","amenities","attribute_values__definition")
        user = self.request.user
        # The public site shows active properties only, even to a logged-in admin; the admin panel has its own API.
        public = self.action in ("list", "retrieve", "unavailable")
        if public or not user.is_authenticated or not user.is_staff:
            qs = qs.filter(status=Property.Status.ACTIVE)
        params = self.request.query_params
        if params.get("section"):
            qs = qs.filter(section_type=params["section"])
        if params.get("city"):
            qs = qs.filter(city__slug=params["city"])
        if params.get("area"):
            qs = qs.filter(area__slug=params["area"])
        if params.get("property_type"):
            qs = qs.filter(property_type__slug=params["property_type"])
        section = params.get("section")
        price_field = {"short_stay":"base_price_per_night","rent":"monthly_rent_amount","sale":"sale_price"}.get(section)
        if price_field:
            for key, lookup in [("min_price","gte"),("max_price","lte")]:
                value = params.get(key)
                if value:
                    try:
                        qs = qs.filter(**{f"{price_field}__{lookup}":int(value)})
                    except ValueError:
                        continue
        return qs

    @action(detail=True, methods=["get"])
    def unavailable(self, request, slug=None):
        """Nights already taken by paid bookings; the public calendar closes them."""
        return Response(booked_nights(self.get_object().id))

    def perform_create(self, serializer):
        serializer.save(created_by_admin=self.request.user)
