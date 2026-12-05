import re

from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .managers import UserManager
from .models import CustomerProfile

User = get_user_model()


class MobileField(serializers.CharField):
    def to_internal_value(self, data):
        value = UserManager.normalize_mobile(data)
        if not re.fullmatch(r"09\d{9}", value):
            raise serializers.ValidationError("شماره موبایل باید با فرمت 09xxxxxxxxx وارد شود.")
        return value


class OTPRequestSerializer(serializers.Serializer):
    mobile = MobileField(max_length=16)


class OTPVerifySerializer(OTPRequestSerializer):
    code = serializers.RegexField(r"^\d{6}$", error_messages={"invalid": "کد باید ۶ رقم باشد."})


class RegisterSerializer(OTPVerifySerializer):
    password = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def validate_password(self, value):
        try:
            password_validation.validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def validate_mobile(self, value):
        if User.objects.filter(mobile=value).exists():
            raise serializers.ValidationError("با این شماره موبایل قبلاً حساب ساخته شده است.")
        return value


class LoginSerializer(serializers.Serializer):
    mobile = MobileField(max_length=16)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class ResetPasswordSerializer(OTPVerifySerializer):
    password = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)

    def validate_password(self, value):
        try:
            password_validation.validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value


class CustomerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerProfile
        fields = ("avatar_url",)


class CurrentUserSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "mobile", "first_name", "last_name", "email", "mobile_verified_at", "is_staff", "profile")
        read_only_fields = fields

    def get_profile(self, obj):
        profile = getattr(obj, "profile", None)
        return CustomerProfileSerializer(profile).data if profile else None


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("first_name", "last_name", "email")
