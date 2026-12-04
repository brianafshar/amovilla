from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser
from .models import Province, City, Area
from .serializers import ProvinceSerializer, CitySerializer, AreaSerializer

class PublicReadAdminWriteViewSet(viewsets.ModelViewSet):
    def get_permissions(self):
        return [AllowAny()] if self.action in ["list","retrieve"] else [IsAdminUser()]

class ProvinceViewSet(PublicReadAdminWriteViewSet):
    queryset = Province.objects.filter(is_active=True)
    serializer_class = ProvinceSerializer

class CityViewSet(PublicReadAdminWriteViewSet):
    queryset = City.objects.filter(is_active=True, province__is_active=True).select_related("province")
    serializer_class = CitySerializer

class AreaViewSet(PublicReadAdminWriteViewSet):
    queryset = Area.objects.filter(is_active=True, city__is_active=True, city__province__is_active=True).select_related("city")
    serializer_class = AreaSerializer
