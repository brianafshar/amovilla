from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", lambda request: JsonResponse({"status": "ok", "service": "amovilla-api"})),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/locations/", include("locations.urls")),
    path("api/v1/catalog/", include("catalog.urls")),
    path("api/v1/properties/", include("properties.urls")),
    path("api/v1/bookings/", include("bookings.urls")),
    path("api/v1/", include("content.urls")),
    path("api/v1/admin/", include("adminpanel.urls")),
]
# Uploaded media is served by Django only in development; in production serve MEDIA_ROOT from the web server / CDN.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
