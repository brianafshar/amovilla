from rest_framework.routers import DefaultRouter
from .views import PropertyTypeViewSet, AmenityViewSet, AttributeDefinitionViewSet
router = DefaultRouter()
router.register("property-types", PropertyTypeViewSet, basename="property-type")
router.register("amenities", AmenityViewSet, basename="amenity")
router.register("attributes", AttributeDefinitionViewSet, basename="attribute")
urlpatterns = router.urls
