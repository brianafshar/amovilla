from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views as v

router = DefaultRouter()
router.register("properties", v.PropertyAdminViewSet, basename="admin-property")
router.register("media", v.PropertyMediaAdminViewSet, basename="admin-media")
router.register("provinces", v.ProvinceAdminViewSet, basename="admin-province")
router.register("cities", v.CityAdminViewSet, basename="admin-city")
router.register("areas", v.AreaAdminViewSet, basename="admin-area")
router.register("property-types", v.PropertyTypeAdminViewSet, basename="admin-property-type")
router.register("amenities", v.AmenityAdminViewSet, basename="admin-amenity")
router.register("holidays", v.HolidayAdminViewSet, basename="admin-holiday")
router.register("attribute-definitions", v.AttributeDefinitionAdminViewSet, basename="admin-attribute")
router.register("slides", v.HomeSlideAdminViewSet, basename="admin-slide")
router.register("sections", v.HomeSectionAdminViewSet, basename="admin-section")
router.register("bookings", v.BookingAdminViewSet, basename="admin-booking")
router.register("viewing-requests", v.ViewingRequestAdminViewSet, basename="admin-viewing")
router.register("audit-log", v.AuditLogAdminViewSet, basename="admin-audit")

urlpatterns = [
    path("dashboard/", v.DashboardView.as_view(), name="admin-dashboard"),
    path("viewing-requests/<uuid:pk>/create-booking/", v.CreateBookingFromRequestView.as_view(), name="admin-create-booking"),
] + router.urls
