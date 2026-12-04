from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .forms import UserChangeForm, UserCreationForm
from .models import User, OTPChallenge, CustomerProfile

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    form = UserChangeForm
    add_form = UserCreationForm
    ordering = ("mobile",)
    list_display = ("mobile","first_name","last_name","is_staff","is_active")
    search_fields = ("mobile","first_name","last_name")
    fieldsets = (
        (None,{"fields":("mobile","password")}),
        ("اطلاعات شخصی",{"fields":("first_name","last_name","email")}),
        ("دسترسی",{"fields":("is_active","is_staff","is_superuser","groups","user_permissions")}),
        ("زمان‌ها",{"fields":("last_login","date_joined")}),
    )
    add_fieldsets = ((None,{"classes":("wide",),"fields":("mobile","first_name","last_name","password1","password2","is_staff","is_superuser")}),)
    readonly_fields = ("last_login","date_joined")
    filter_horizontal = ("groups","user_permissions")

@admin.register(OTPChallenge)
class OTPChallengeAdmin(admin.ModelAdmin):
    list_display = ("mobile","purpose","attempts","expires_at","consumed_at","created_at")
    list_filter = ("purpose","consumed_at")
    search_fields = ("mobile",)
    readonly_fields = ("mobile","code_hash","purpose","expires_at","attempts","consumed_at","created_at")
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False

@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("user","created_at","updated_at")
    search_fields = ("user__mobile","user__first_name","user__last_name")
