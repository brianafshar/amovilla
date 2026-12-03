from rest_framework import filters, viewsets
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
        if self.action in ["list","retrieve"]:
            return [AllowAny()]
        return [IsAdminUser()]
    def get_queryset(self):
        qs = Property.objects.select_related("province","city","area","property_type").prefetch_related("media","amenities","attribute_values__definition")
        user = self.request.user
        if not user.is_authenticated or not user.is_staff:
            qs = qs.filter(status=Property.Status.ACTIVE)
        params = self.request.query_params
        section = params.get("section")
        city = params.get("city")
        area = params.get("area")
        prop_type = params.get("property_type")
        if section: qs = qs.filter(section_type=section)
        if city: qs = qs.filter(city__slug=city)
        if area: qs = qs.filter(area__slug=area)
        if prop_type: qs = qs.filter(property_type__slug=prop_type)
        for key, field in [("min_price","sale_price"),("max_price","sale_price")]:
            value = params.get(key)
            if value:
                try:
                    number = int(value)
                except ValueError:
                    continue
                qs = qs.filter(**{f"{field}__{'gte' if key == 'min_price' else 'lte'}":number})
        return qs
