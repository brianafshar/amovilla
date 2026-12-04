from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


class ConsoleSMSBackend:
    """Development-only SMS backend. OTPs are printed to the backend console."""

    def send(self, mobile: str, message: str) -> None:
        if not settings.DEBUG:
            raise ImproperlyConfigured("Console SMS backend is only allowed when DEBUG=1.")
        print(f"[AMOVILLA SMS][{mobile}] {message}")


def get_sms_backend():
    backend_path = getattr(settings, "SMS_BACKEND", "")
    if not backend_path:
        raise ImproperlyConfigured("SMS provider is not configured. Set SMS_BACKEND.")
    from django.utils.module_loading import import_string
    backend_class = import_string(backend_path)
    return backend_class()
