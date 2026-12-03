from rest_framework import serializers
from .models import Province, City, Area

class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = ["id","name","slug"]

class CitySerializer(serializers.ModelSerializer):
    province = ProvinceSerializer(read_only=True)
    class Meta:
        model = City
        fields = ["id","name","slug","province","cover_image_url","description"]

class AreaSerializer(serializers.ModelSerializer):
    city_name = serializers.CharField(source="city.name", read_only=True)
    class Meta:
        model = Area
        fields = ["id","name","slug","city","city_name"]
