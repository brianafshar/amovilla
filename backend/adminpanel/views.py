from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.availability import overlapping
from bookings.models import Booking, ViewingRequest
from catalog.models import Amenity, PropertyAttributeDefinition, PropertyType
from content.models import AuditLog, Holiday, HomeSection, HomeSlide
from locations.models import Area, City, Province
from properties.models import Property, PropertyMedia

from .permissions import IsStaffAdmin
from . import serializers as S

SENSITIVE = ("phone", "owner", "password", "note")


class AdminPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 500


def _plain(value):
    if value is None or isinstance(value, (bool, int, float)):
        return value
    text = str(value)
    return text if len(text) <= 120 else text[:117] + "…"


def log_action(request, action_name, instance, summary=None, label=None):
    AuditLog.objects.create(
        actor=request.user, actor_mobile=request.user.mobile, action=action_name,
        entity_type=instance.__class__.__name__, entity_id=str(instance.pk),
        entity_label=(label or str(instance))[:200], summary=summary or {},
    )


class AdminViewSet(viewsets.ModelViewSet):
    """Staff-only CRUD with pagination, multipart uploads and an audit trail."""
    permission_classes = [IsStaffAdmin]
    pagination_class = AdminPagination
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    audit_fields: tuple = ()

    def _snapshot(self, instance, keys):
        return {k: getattr(instance, k, None) for k in keys if hasattr(instance, k)}

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(self.request, "create", instance)

    def perform_update(self, serializer):
        keys = [k for k in serializer.validated_data if k in {f.name for f in serializer.Meta.model._meta.get_fields()}]
        before = self._snapshot(serializer.instance, keys)
        instance = serializer.save()
        after = self._snapshot(instance, keys)
        changes = {}
        for k in keys:
            if before.get(k) != after.get(k):
                changes[k] = "تغییر کرد" if any(w in k for w in SENSITIVE) or hasattr(after.get(k), "name") else [_plain(before.get(k)), _plain(after.get(k))]
        log_action(self.request, "update", instance, {"changes": changes})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        label, pk, cls = str(instance), instance.pk, instance.__class__.__name__
        try:
            with transaction.atomic():
                self.perform_destroy(instance)
        except ProtectedError:
            return Response({"detail": "این مورد در جای دیگری استفاده شده و حذف نمی‌شود. به‌جای آن غیرفعالش کنید."}, status=status.HTTP_409_CONFLICT)
        AuditLog.objects.create(actor=request.user, actor_mobile=request.user.mobile, action="delete", entity_type=cls, entity_id=str(pk), entity_label=label[:200])
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProvinceAdminViewSet(AdminViewSet):
    queryset = Province.objects.annotate(city_count=Count("cities")).order_by("sort_order", "name")
    serializer_class = S.AdminProvinceSerializer
    search_fields = ["name", "slug"]


class CityAdminViewSet(AdminViewSet):
    serializer_class = S.AdminCitySerializer
    search_fields = ["name", "slug", "province__name"]

    def get_queryset(self):
        qs = City.objects.select_related("province").annotate(property_count=Count("properties")).order_by("sort_order", "name")
        if self.request.query_params.get("province"):
            qs = qs.filter(province_id=self.request.query_params["province"])
        return qs

    def perform_destroy(self, instance):
        if instance.cover_image:
            instance.cover_image.delete(save=False)
        super().perform_destroy(instance)


class AreaAdminViewSet(AdminViewSet):
    serializer_class = S.AdminAreaSerializer
    search_fields = ["name", "slug", "city__name"]

    def get_queryset(self):
        qs = Area.objects.select_related("city").order_by("sort_order", "name")
        if self.request.query_params.get("city"):
            qs = qs.filter(city_id=self.request.query_params["city"])
        return qs


class PropertyTypeAdminViewSet(AdminViewSet):
    queryset = PropertyType.objects.all()
    serializer_class = S.AdminPropertyTypeSerializer
    search_fields = ["name", "slug"]


class AmenityAdminViewSet(AdminViewSet):
    queryset = Amenity.objects.all()
    serializer_class = S.AdminAmenitySerializer
    search_fields = ["name", "slug", "group"]


class HolidayAdminViewSet(AdminViewSet):
    queryset = Holiday.objects.all()
    serializer_class = S.AdminHolidaySerializer
    search_fields = ["date", "title"]


class AttributeDefinitionAdminViewSet(AdminViewSet):
    queryset = PropertyAttributeDefinition.objects.all()
    serializer_class = S.AdminAttributeDefinitionSerializer
    search_fields = ["label", "key"]


class PropertyAdminViewSet(AdminViewSet):
    serializer_class = S.AdminPropertySerializer
    search_fields = ["title", "slug", "owner_name_private", "owner_phone_private", "city__name"]
    ordering_fields = ["created_at", "updated_at", "published_at", "title"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Property.objects.select_related("province", "city", "area", "property_type").prefetch_related(
            "media", "amenities", "attribute_values__definition")
        p = self.request.query_params
        for param, lookup in (("section", "section_type"), ("status", "status"), ("city", "city_id"), ("property_type", "property_type_id")):
            if p.get(param):
                qs = qs.filter(**{lookup: p[param]})
        if p.get("featured") in ("1", "true"):
            qs = qs.filter(is_featured=True)
        return qs

    def perform_destroy(self, instance):
        if instance.viewing_requests.exists():
            raise_protected()
        for m in instance.media.all():
            if m.file:
                m.file.delete(save=False)
        super().perform_destroy(instance)

    def perform_create(self, serializer):
        instance = serializer.save(created_by_admin=self.request.user)
        log_action(self.request, "create", instance)


def raise_protected():
    raise ProtectedError("in use", set())


class PropertyMediaAdminViewSet(AdminViewSet):
    serializer_class = S.AdminPropertyMediaSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = PropertyMedia.objects.select_related("property")
        if self.request.query_params.get("property"):
            qs = qs.filter(property_id=self.request.query_params["property"])
        return qs

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(self.request, "create", instance, label=f"{instance.property.title} · {instance.media_type}")

    def perform_destroy(self, instance):
        prop, was_cover = instance.property, instance.is_cover
        if instance.file:
            instance.file.delete(save=False)
        instance.delete()
        if was_cover:
            nxt = prop.media.filter(media_type="image").first()
            if nxt:
                nxt.is_cover = True
                nxt.save(update_fields=["is_cover"])

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        """Body: {"property": "<uuid>", "ids": [media ids in the new order]}"""
        prop_id, ids = request.data.get("property"), request.data.get("ids")
        if not prop_id or not isinstance(ids, list):
            return Response({"detail": "شناسه ملک و ترتیب رسانه‌ها لازم است."}, status=400)
        owned = set(PropertyMedia.objects.filter(property_id=prop_id).values_list("id", flat=True))
        if set(ids) != owned:
            return Response({"detail": "فهرست رسانه‌ها با رسانه‌های این ملک هم‌خوانی ندارد."}, status=400)
        with transaction.atomic():
            for position, media_id in enumerate(ids, start=1):
                PropertyMedia.objects.filter(pk=media_id).update(sort_order=position)
        prop = Property.objects.get(pk=prop_id)
        log_action(request, "reorder", prop, {"media": len(ids)})
        data = S.AdminPropertyMediaSerializer(PropertyMedia.objects.filter(property_id=prop_id), many=True, context={"request": request}).data
        return Response(data)


class HomeSlideAdminViewSet(AdminViewSet):
    queryset = HomeSlide.objects.all()
    serializer_class = S.AdminHomeSlideSerializer
    pagination_class = None
    search_fields = ["title"]

    def perform_destroy(self, instance):
        if instance.image:
            instance.image.delete(save=False)
        super().perform_destroy(instance)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        return reorder_by_ids(request, HomeSlide)


class HomeSectionAdminViewSet(AdminViewSet):
    queryset = HomeSection.objects.all()
    serializer_class = S.AdminHomeSectionSerializer
    pagination_class = None

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        return reorder_by_ids(request, HomeSection)


def reorder_by_ids(request, model):
    ids = request.data.get("ids")
    if not isinstance(ids, list) or set(ids) != set(model.objects.values_list("id", flat=True)):
        return Response({"detail": "فهرست شناسه‌ها معتبر نیست."}, status=400)
    with transaction.atomic():
        for position, pk in enumerate(ids, start=1):
            model.objects.filter(pk=pk).update(sort_order=position)
    AuditLog.objects.create(actor=request.user, actor_mobile=request.user.mobile, action="reorder", entity_type=model.__name__, summary={"count": len(ids)})
    return Response({"detail": "ترتیب ذخیره شد."})


class BookingAdminViewSet(AdminViewSet):
    serializer_class = S.AdminBookingSerializer
    http_method_names = ["get", "patch", "head", "options"]
    search_fields = ["guest__mobile", "guest__first_name", "guest__last_name", "guest_name", "guest_phone"]
    ordering_fields = ["created_at", "check_in"]

    def get_queryset(self):
        qs = Booking.objects.select_related("guest")  # guest is empty for bookings created from a request
        if self.request.query_params.get("status"):
            qs = qs.filter(status=self.request.query_params["status"])
        return qs


class ViewingRequestAdminViewSet(AdminViewSet):
    serializer_class = S.AdminViewingRequestSerializer
    http_method_names = ["get", "patch", "head", "options"]
    search_fields = ["first_name", "last_name", "phone", "property__title"]
    ordering_fields = ["created_at", "scheduled_at"]

    def get_queryset(self):
        qs = ViewingRequest.objects.select_related("property", "customer", "booking")
        p = self.request.query_params
        if p.get("section"):
            qs = qs.filter(property__section_type=p["section"])
        if p.get("status"):
            qs = qs.filter(status=p["status"])
        if p.get("property"):
            qs = qs.filter(property_id=p["property"])
        return qs


class CreateBookingFromRequestView(APIView):
    """Admin confirmed a reservation request by phone: turn it into a booking awaiting payment."""
    permission_classes = [IsStaffAdmin]

    @transaction.atomic
    def post(self, request, pk):
        vr = ViewingRequest.objects.select_related("property").select_for_update().filter(pk=pk).first()
        if not vr:
            return Response({"detail": "درخواست پیدا نشد."}, status=status.HTTP_404_NOT_FOUND)
        if vr.property.section_type != "short_stay" or not (vr.check_in and vr.check_out):
            return Response({"detail": "فقط درخواست رزرو اقامتگاه کوتاه‌مدت به رزرو تبدیل می‌شود."}, status=status.HTTP_400_BAD_REQUEST)
        if vr.status in (ViewingRequest.Status.CANCELLED, ViewingRequest.Status.CLOSED):
            return Response({"detail": "این درخواست لغو یا بسته شده است."}, status=status.HTTP_400_BAD_REQUEST)
        if Booking.objects.filter(viewing_request=vr).exists():
            return Response({"detail": "برای این درخواست قبلاً رزرو ساخته شده است."}, status=status.HTTP_409_CONFLICT)
        try:
            amount = int(request.data.get("total_amount"))
        except (TypeError, ValueError):
            amount = -1
        if amount < 0:
            return Response({"total_amount": ["مبلغ نهایی را وارد کنید."]}, status=status.HTTP_400_BAD_REQUEST)
        Property.objects.select_for_update().get(pk=vr.property_id)  # serialise concurrent confirmations of one property
        if overlapping(vr.property_id, vr.check_in, vr.check_out, [Booking.Status.CONFIRMED, Booking.Status.PENDING_PAYMENT]).exists():
            return Response({"detail": "این تاریخ‌ها با یک رزرو دیگر (در انتظار پرداخت یا پرداخت‌شده) هم‌پوشانی دارد."}, status=status.HTTP_409_CONFLICT)
        booking = Booking.objects.create(
            guest=vr.customer, guest_name=f"{vr.first_name} {vr.last_name}".strip(), guest_phone=vr.phone, viewing_request=vr,
            listing_id=vr.property_id, check_in=vr.check_in, check_out=vr.check_out, guests_count=vr.guests_count or 1,
            total_amount=amount, status=Booking.Status.PENDING_PAYMENT)
        vr.status = ViewingRequest.Status.SCHEDULED
        vr.save(update_fields=["status", "updated_at"])
        log_action(request, "create", booking, label=f"{vr.property.title} · {vr.first_name} {vr.last_name}")
        return Response({"booking_id": str(booking.id)}, status=status.HTTP_201_CREATED)


class AuditLogAdminViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsStaffAdmin]
    pagination_class = AdminPagination
    serializer_class = S.AuditLogSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["actor_mobile", "entity_type", "entity_label", "action"]

    def get_queryset(self):
        qs = AuditLog.objects.all()
        if self.request.query_params.get("entity_type"):
            qs = qs.filter(entity_type=self.request.query_params["entity_type"])
        return qs


class DashboardView(APIView):
    permission_classes = [IsStaffAdmin]

    def get(self, request):
        props = Property.objects
        by_section = {r["section_type"]: r["n"] for r in props.filter(status="active").values("section_type").annotate(n=Count("id"))}
        by_status = {r["status"]: r["n"] for r in props.values("status").annotate(n=Count("id"))}
        no_media = props.filter(status="active").annotate(m=Count("media", filter=Q(media__media_type="image"))).filter(m=0).count()
        week_ago = timezone.now() - timedelta(days=7)
        return Response({
            "properties": {"by_section": by_section, "by_status": by_status, "total": sum(by_status.values()), "active_without_image": no_media},
            "viewing_requests": {
                "new": ViewingRequest.objects.filter(status="new").count(),
                "open": ViewingRequest.objects.exclude(status__in=["done", "cancelled", "closed"]).count(),
                "last_7_days": ViewingRequest.objects.filter(created_at__gte=week_ago).count(),
            },
            "bookings": {
                "pending_payment": Booking.objects.filter(status="pending_payment").count(),
                "confirmed": Booking.objects.filter(status="confirmed").count(),
            },
            "locations": {"active_cities": City.objects.filter(is_active=True).count(), "home_cities": City.objects.filter(show_on_home=True, is_active=True).count()},
            "content": {"active_slides": HomeSlide.objects.filter(is_active=True).count(), "active_sections": HomeSection.objects.filter(is_active=True).count()},
        })
