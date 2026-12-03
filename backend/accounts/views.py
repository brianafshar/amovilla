from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from django.http import JsonResponse
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import CustomerProfile, OTPChallenge
from .otp import consume_otp, issue_otp
from .serializers import (
    CurrentUserSerializer, LoginSerializer, OTPRequestSerializer, OTPVerifySerializer,
    ProfileUpdateSerializer, RegisterSerializer, ResetPasswordSerializer,
)

User = get_user_model()


@ensure_csrf_cookie
def csrf_cookie(request):
    return JsonResponse({"detail": "CSRF cookie set."})


@method_decorator(csrf_protect, name="dispatch")
class RegisterOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_otp"

    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mobile = serializer.validated_data["mobile"]
        if User.objects.filter(mobile=mobile).exists():
            return Response({"detail": "با این شماره موبایل قبلاً حساب ساخته شده است."}, status=400)
        try:
            issue_otp(mobile, OTPChallenge.Purpose.REGISTER)
        except ImproperlyConfigured:
            return Response({"detail": "سرویس ارسال پیامک پیکربندی نشده است."}, status=503)
        return Response({"detail": "در صورت آماده بودن سرویس پیامک، کد تأیید ارسال شد."}, status=202)


@method_decorator(csrf_protect, name="dispatch")
class RegisterVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_verify"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        consume_otp(data["mobile"], OTPChallenge.Purpose.REGISTER, data["code"])
        with transaction.atomic():
            user = User.objects.create_user(
                mobile=data["mobile"], password=data["password"],
                first_name=data.get("first_name", ""), last_name=data.get("last_name", ""),
                mobile_verified_at=timezone.now(),
            )
            CustomerProfile.objects.create(user=user)
        login(request, user)
        return Response(CurrentUserSerializer(user).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request, mobile=serializer.validated_data["mobile"],
            password=serializer.validated_data["password"],
        )
        if not user:
            return Response({"detail": "شماره موبایل یا رمز عبور اشتباه است."}, status=400)
        if not user.mobile_verified_at:
            return Response({"detail": "ابتدا شماره موبایل خود را تأیید کنید."}, status=403)
        if not user.is_active:
            return Response({"detail": "این حساب غیرفعال است."}, status=403)
        login(request, user)
        return Response(CurrentUserSerializer(user).data)



@method_decorator(csrf_protect, name="dispatch")
class LoginOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_otp"

    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mobile = serializer.validated_data["mobile"]
        if User.objects.filter(mobile=mobile, is_active=True).exists():
            try:
                issue_otp(mobile, OTPChallenge.Purpose.LOGIN)
            except ImproperlyConfigured:
                return Response({"detail": "سرویس ارسال پیامک پیکربندی نشده است."}, status=503)
        return Response({"detail": "اگر حساب فعالی با این شماره وجود داشته باشد، کد ارسال می‌شود."}, status=202)


@method_decorator(csrf_protect, name="dispatch")
class LoginOTPVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_verify"

    def post(self, request):
        serializer = OTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.filter(mobile=data["mobile"], is_active=True).first()
        if not user:
            return Response({"detail": "کد تأیید نامعتبر یا منقضی شده است."}, status=400)
        consume_otp(data["mobile"], OTPChallenge.Purpose.LOGIN, data["code"])
        if not user.mobile_verified_at:
            user.mobile_verified_at = timezone.now()
            user.save(update_fields=["mobile_verified_at"])
        login(request, user)
        return Response(CurrentUserSerializer(user).data)

@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


@method_decorator(csrf_protect, name="dispatch")
class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(CurrentUserSerializer(request.user).data)


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_otp"

    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mobile = serializer.validated_data["mobile"]
        if User.objects.filter(mobile=mobile, is_active=True).exists():
            try:
                issue_otp(mobile, OTPChallenge.Purpose.RESET_PASSWORD)
            except ImproperlyConfigured:
                return Response({"detail": "سرویس ارسال پیامک پیکربندی نشده است."}, status=503)
        return Response({"detail": "اگر حساب فعالی با این شماره وجود داشته باشد، کد ارسال می‌شود."}, status=202)


@method_decorator(csrf_protect, name="dispatch")
class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_verify"

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.filter(mobile=data["mobile"], is_active=True).first()
        if not user:
            return Response({"detail": "درخواست بازیابی معتبر نیست."}, status=400)
        consume_otp(data["mobile"], OTPChallenge.Purpose.RESET_PASSWORD, data["code"])
        with transaction.atomic():
            user = User.objects.select_for_update().get(pk=user.pk)
            user.set_password(data["password"])
            user.save(update_fields=["password"])
        return Response({"detail": "رمز عبور با موفقیت تغییر کرد."})


@method_decorator(csrf_protect, name="dispatch")
class ProfileUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(CurrentUserSerializer(request.user).data)
