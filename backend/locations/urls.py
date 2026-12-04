from rest_framework.routers import DefaultRouter
from .views import ProvinceViewSet, CityViewSet, AreaViewSet
router = DefaultRouter()
router.register("provinces", ProvinceViewSet, basename="province")
router.register("cities", CityViewSet, basename="city")
router.register("areas", AreaViewSet, basename="area")
urlpatterns = router.urls
