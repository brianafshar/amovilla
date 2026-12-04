import uuid
from datetime import timedelta
from django.contrib.auth.base_user import AbstractBaseUser
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.utils import timezone
from .managers import UserManager

def otp_expiry():
    return timezone.now() + timedelta(minutes=3)

class User(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    mobile = models.CharField(max_length=16, unique=True, db_index=True)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    email = models.EmailField(blank=True)
    mobile_verified_at = models.DateTimeField(null=True, blank=True)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(default=timezone.now)
    objects = UserManager()
    USERNAME_FIELD = "mobile"
    REQUIRED_FIELDS = []
    class Meta:
        ordering = ["-date_joined"]
    def save(self, *args, **kwargs):
        self.mobile = UserManager.normalize_mobile(self.mobile)
        super().save(*args, **kwargs)
    def __str__(self):
        return self.mobile

class OTPChallenge(models.Model):
    class Purpose(models.TextChoices):
        LOGIN = "login","ورود"
        REGISTER = "register","ثبت‌نام"
        RESET_PASSWORD = "reset_password","بازیابی رمز"
        CHANGE_MOBILE = "change_mobile","تغییر شماره"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    mobile = models.CharField(max_length=16, db_index=True)
    code_hash = models.CharField(max_length=128)
    purpose = models.CharField(max_length=20, choices=Purpose.choices)
    expires_at = models.DateTimeField(default=otp_expiry)
    attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["mobile","purpose","created_at"], name="accounts_o_mobile_3eaa1f_idx")]
    @property
    def is_valid(self):
        return self.consumed_at is None and self.expires_at > timezone.now() and self.attempts < 5
    def __str__(self):
        return f"{self.mobile} - {self.purpose}"

class CustomerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    avatar_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    def __str__(self):
        return f"Profile: {self.user.mobile}"
