from django.urls import path

from .views import (
    LoginOTPView, LoginOTPVerifyView, LoginView, LogoutView, MeView, PasswordResetConfirmView,
    PasswordResetOTPView, ProfileUpdateView, RegisterOTPView,
    RegisterVerifyView, csrf_cookie,
)

urlpatterns = [
    path("csrf/", csrf_cookie, name="csrf-cookie"),
    path("register/otp/", RegisterOTPView.as_view(), name="register-otp"),
    path("register/verify/", RegisterVerifyView.as_view(), name="register-verify"),
    path("login/", LoginView.as_view(), name="login"),
    path("login/otp/", LoginOTPView.as_view(), name="login-otp"),
    path("login/otp/verify/", LoginOTPVerifyView.as_view(), name="login-otp-verify"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("profile/", ProfileUpdateView.as_view(), name="profile-update"),
    path("password/reset/otp/", PasswordResetOTPView.as_view(), name="password-reset-otp"),
    path("password/reset/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
]
