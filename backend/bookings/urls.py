from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import BookingViewSet, ViewingRequestCreateView
router = DefaultRouter()
router.register("", BookingViewSet, basename="booking")
urlpatterns = [path("viewing-requests/", ViewingRequestCreateView.as_view(), name="viewing-request-create")] + router.urls
