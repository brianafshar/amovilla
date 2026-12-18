from django.urls import path
from .views import HomeContentView

urlpatterns = [path("home/", HomeContentView.as_view(), name="home-content")]

from django.http import JsonResponse
from .models import Holiday

urlpatterns += [path("holidays/", lambda request: JsonResponse(list(Holiday.objects.values_list("date", flat=True)), safe=False))]
