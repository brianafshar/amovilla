from rest_framework import serializers
from .models import Province, City, Area

class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = ["id","name","slug"]

class CitySerializer(serializers.ModelSerializer):
    province = ProvinceSerializer(read_only=True)
    cover_image_url = serializers.SerializerMethodField()

    def get_cover_image_url(self, obj):
        if obj.cover_image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or None

    class Meta:
        model = City
        fields = ["id","name","slug","province","cover_image_url","description","show_on_home"]

class AreaSerializer(serializers.ModelSerializer):
    city_name = serializers.CharField(source="city.name", read_only=True)
    class Meta:
        model = Area
        fields = ["id","name","slug","city","city_name"]
