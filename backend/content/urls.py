from django.urls import path
from .views import HomeContentView

urlpatterns = [path("home/", HomeContentView.as_view(), name="home-content")]
