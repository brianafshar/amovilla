from rest_framework import serializers
from .models import HomeSection, HomeSlide


def absolute(request, file_field):
    if not file_field:
        return ""
    url = file_field.url
    return request.build_absolute_uri(url) if request else url


class PublicSlideSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HomeSlide
        fields = ["id", "image_url", "title", "description", "target_url"]

    def get_image_url(self, obj):
        return absolute(self.context.get("request"), obj.image)


class PublicSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomeSection
        fields = ["id", "section_type", "title", "subtitle", "configuration", "see_all_url"]
