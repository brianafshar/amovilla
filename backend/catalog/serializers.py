from rest_framework import serializers
from .models import PropertyType, Amenity, PropertyAttributeDefinition

class PropertyTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyType
        fields = ["id","name","slug","applicable_sections"]

class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ["id","name","slug","icon","group","applicable_sections","is_filterable"]

class AttributeDefinitionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyAttributeDefinition
        fields = ["id","key","label","data_type","unit","choices","applicable_sections","is_required","is_filterable"]
