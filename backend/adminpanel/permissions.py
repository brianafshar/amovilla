from rest_framework.permissions import BasePermission


class IsStaffAdmin(BasePermission):
    """Active staff user. Version 1 has one central admin role (is_staff)."""
    message = "دسترسی به پنل ادمین فقط برای مدیران مجاز است."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.is_staff)
