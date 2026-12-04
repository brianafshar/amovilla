from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser
from .models import PropertyType, Amenity, PropertyAttributeDefinition
from .serializers import PropertyTypeSerializer, AmenitySerializer, AttributeDefinitionSerializer

class PublicReadAdminWriteViewSet(viewsets.ModelViewSet):
    def get_permissions(self):
        return [AllowAny()] if self.action in ["list","retrieve"] else [IsAdminUser()]

class PropertyTypeViewSet(PublicReadAdminWriteViewSet):
    queryset = PropertyType.objects.filter(is_active=True)
    serializer_class = PropertyTypeSerializer

class AmenityViewSet(PublicReadAdminWriteViewSet):
    queryset = Amenity.objects.filter(is_active=True)
    serializer_class = AmenitySerializer

class AttributeDefinitionViewSet(PublicReadAdminWriteViewSet):
    queryset = PropertyAttributeDefinition.objects.filter(is_active=True)
    serializer_class = AttributeDefinitionSerializer
