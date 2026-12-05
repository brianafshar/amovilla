from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from config.media import optimize_image


class OptimizedImageField(serializers.ImageField):
    """Accepts JPEG/PNG/WebP, validates it is really an image and stores a compressed WebP."""

    def to_internal_value(self, data):
        upload = super().to_internal_value(data)
        try:
            return optimize_image(upload)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)
