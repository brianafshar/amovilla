import io
import shutil
import tempfile
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from unittest import mock

from django.core.cache import cache
from bookings.models import Booking, ViewingRequest
from catalog.models import PropertyAttributeDefinition, PropertyType
from content.models import AuditLog, HomeSlide
from locations.models import City, Province
from properties.models import Property, PropertyMedia

User = get_user_model()
TMP_MEDIA = tempfile.mkdtemp(prefix="amv-test-media-")


def image_file(name="a.png", size=(300, 200), fmt="PNG", color=(200, 30, 30)):
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format=fmt)
    return SimpleUploadedFile(name, buf.getvalue(), content_type=f"image/{fmt.lower()}")


@override_settings(MEDIA_ROOT=TMP_MEDIA)
class AdminPanelTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(TMP_MEDIA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.admin = User.objects.create_user("09120000001", "pass12345!", is_staff=True, mobile_verified_at=timezone.now())
        self.customer = User.objects.create_user("09120000002", "pass12345!", mobile_verified_at=timezone.now())
        self.client = APIClient()
        self.client.force_login(self.admin)
        self.province = Province.objects.create(name="مازندران", slug="mazandaran")
        self.city = City.objects.create(province=self.province, name="رامسر", slug="ramsar")
        self.ptype = PropertyType.objects.create(name="ویلا", slug="villa", applicable_sections=["short_stay", "sale"])

    def prop_payload(self, **over):
        data = {"title": "ویلا تست", "section_type": "short_stay", "property_type": self.ptype.id, "province": self.province.id,
                "city": self.city.id, "base_price_per_night": 3000000, "minimum_nights": 1, "status": "draft"}
        data.update(over)
        return data

    def make_property(self, **over):
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(**over), format="json")
        self.assertEqual(r.status_code, 201, r.content)
        return r.json()

    def upload(self, prop_id, **extra):
        data = {"property": prop_id, "media_type": "image", "file": image_file(), **extra}
        return self.client.post("/api/v1/admin/media/", data, format="multipart")

    # ---- permissions ----
    def test_admin_api_requires_staff(self):
        anon = APIClient()
        self.assertIn(anon.get("/api/v1/admin/properties/").status_code, (401, 403))
        anon.force_login(self.customer)
        self.assertEqual(anon.get("/api/v1/admin/properties/").status_code, 403)
        self.assertEqual(anon.get("/api/v1/admin/dashboard/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/admin/dashboard/").status_code, 200)

    def test_me_exposes_is_staff(self):
        self.assertTrue(self.client.get("/api/v1/auth/me/").json()["is_staff"])

    # ---- locations with image upload ----
    def test_city_cover_upload_is_reencoded_to_webp_and_slug_generated(self):
        r = self.client.post("/api/v1/admin/cities/", {"province": self.province.id, "name": "نوشهر", "cover_image": image_file(size=(4000, 2500), fmt="JPEG")}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        body = r.json()
        self.assertTrue(body["slug"].startswith("city-"))
        city = City.objects.get(pk=body["id"])
        self.assertTrue(city.cover_image.name.endswith(".webp"))
        with Image.open(city.cover_image.path) as im:
            self.assertEqual(im.format, "WEBP")
            self.assertLessEqual(max(im.size), 2400)
        self.assertTrue(body["cover"].startswith("http"))

    def test_non_image_upload_rejected(self):
        bad = SimpleUploadedFile("x.png", b"<?php echo 1; ?>", content_type="image/png")
        r = self.client.post("/api/v1/admin/cities/", {"province": self.province.id, "name": "ساری", "cover_image": bad}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertFalse(City.objects.filter(name="ساری").exists())

    def test_gif_rejected(self):
        r = self.client.post("/api/v1/admin/cities/", {"province": self.province.id, "name": "گرگان", "cover_image": image_file("a.gif", fmt="GIF")}, format="multipart")
        self.assertEqual(r.status_code, 400)

    def test_protected_delete_returns_409(self):
        self.make_property()
        self.assertEqual(self.client.delete(f"/api/v1/admin/cities/{self.city.id}/").status_code, 409)
        self.assertTrue(City.objects.filter(pk=self.city.id).exists())

    # ---- properties & media ----
    def test_property_business_rules(self):
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(base_price_per_night=None), format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(property_type=self.ptype.id, section_type="rent", monthly_rent_amount=1), format="json")
        self.assertEqual(r.status_code, 400)  # type not enabled for rent
        other = City.objects.create(province=Province.objects.create(name="گیلان", slug="gilan"), name="رشت", slug="rasht")
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(city=other.id), format="json")
        self.assertEqual(r.status_code, 400)  # city outside province

    def test_inactive_property_is_hidden_publicly_even_from_admin(self):
        t = PropertyType.objects.create(name="ویلا", slug="vh", applicable_sections=[])
        mk = lambda slug, st: Property.objects.create(created_by_admin=self.admin, province=self.province, city=self.city, property_type=t, title=slug, slug=slug, section_type="short_stay", base_price_per_night=5, status=st)
        mk("on-1", "active"); mk("off-1", "inactive"); mk("draft-x", "draft")
        for client in (self.client, APIClient()):  # self.client is logged in as staff
            slugs = [x["slug"] for x in client.get("/api/v1/properties/").json()]
            self.assertEqual(slugs, ["on-1"])
            self.assertEqual(client.get("/api/v1/properties/off-1/").status_code, 404)
            self.assertEqual(client.get("/api/v1/properties/off-1/unavailable/").status_code, 404)
            self.assertEqual(client.get("/api/v1/properties/on-1/").status_code, 200)
        # the admin panel still lists everything
        self.assertEqual(self.client.get("/api/v1/admin/properties/?search=off-1").json()["count"], 1)

    def test_google_maps_link_must_be_google(self):
        post = lambda url: self.client.post("/api/v1/admin/properties/", self.prop_payload(google_maps_url=url), format="json")
        self.assertEqual(post("https://evil.example/maps").status_code, 400)
        self.assertEqual(post("https://notgoogle.com/maps").status_code, 400)
        with mock.patch("adminpanel.serializers.coords_from_maps_url", return_value=(35.7, 51.4)):
            r = post("https://maps.app.goo.gl/abc123")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()["google_maps_url"], "https://maps.app.goo.gl/abc123")
        self.assertEqual((r.json()["latitude"], r.json()["longitude"]), ("35.700000", "51.400000"))  # filled from the link
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(google_maps_url="https://maps.app.goo.gl/x", latitude="30.5", longitude="50.5"), format="json")
        self.assertEqual(r.json()["latitude"], "30.500000")  # typed coordinates win

    def test_parse_coords_from_google_links(self):
        from properties.maps import coords_from_maps_url, parse_coords
        self.assertEqual(parse_coords("https://www.google.com/maps/place/X/@35.7219,51.3347,17z/data=!3m1"), (35.7219, 51.3347))
        self.assertEqual(parse_coords("https://www.google.com/maps/place/X/data=!4m6!3d35.72!4d51.33"), (35.72, 51.33))
        self.assertEqual(parse_coords("https://maps.google.com/?q=35.72,51.33"), (35.72, 51.33))
        self.assertIsNone(parse_coords("https://maps.app.goo.gl/abc123"))
        self.assertIsNone(coords_from_maps_url("https://evil.example/@35.7,51.3"))  # only Google hosts are trusted

    def test_cannot_publish_without_image_then_publish_sets_date_and_shows_publicly(self):
        prop = self.make_property()
        pid = prop["id"]
        self.assertTrue(prop["slug"].startswith("property-"))
        self.assertEqual(APIClient().get("/api/v1/properties/").json(), [])  # draft hidden from visitors
        r = self.client.patch(f"/api/v1/admin/properties/{pid}/", {"status": "active"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.upload(pid).status_code, 201)
        r = self.client.patch(f"/api/v1/admin/properties/{pid}/", {"status": "active"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIsNotNone(r.json()["published_at"])
        public = APIClient().get("/api/v1/properties/").json()
        results = public["results"] if isinstance(public, dict) else public
        self.assertEqual(len(results), 1)
        self.assertTrue(results[0]["media"][0]["media_url"].startswith("http"))
        self.assertNotIn("owner_phone_private", results[0])

    def test_media_cover_reorder_delete(self):
        pid = self.make_property()["id"]
        a = self.upload(pid, alt_text="اول").json()
        b = self.upload(pid, alt_text="دوم").json()
        c = self.upload(pid, alt_text="سوم").json()
        self.assertTrue(a["is_cover"] and not b["is_cover"])
        r = self.client.patch(f"/api/v1/admin/media/{b['id']}/", {"is_cover": True}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(list(PropertyMedia.objects.filter(property_id=pid, is_cover=True).values_list("id", flat=True)), [b["id"]])
        r = self.client.post("/api/v1/admin/media/reorder/", {"property": pid, "ids": [c["id"], a["id"], b["id"]]}, format="json")
        self.assertEqual([m["id"] for m in r.json()], [c["id"], a["id"], b["id"]])
        self.assertEqual(self.client.post("/api/v1/admin/media/reorder/", {"property": pid, "ids": [a["id"]]}, format="json").status_code, 400)
        path = PropertyMedia.objects.get(pk=b["id"]).file.path
        self.assertEqual(self.client.delete(f"/api/v1/admin/media/{b['id']}/").status_code, 204)
        import os
        self.assertFalse(os.path.exists(path))
        self.assertEqual(PropertyMedia.objects.filter(property_id=pid, is_cover=True).count(), 1)  # cover promoted

    def test_media_rules(self):
        pid = self.make_property()["id"]
        r = self.client.post("/api/v1/admin/media/", {"property": pid, "media_type": "image"}, format="json")
        self.assertEqual(r.status_code, 400)  # neither file nor url
        r = self.client.post("/api/v1/admin/media/", {"property": pid, "media_type": "virtual_tour", "media_url": "javascript:alert(1)"}, format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/v1/admin/media/", {"property": pid, "media_type": "virtual_tour", "media_url": "https://tour.example.com/x"}, format="json")
        self.assertEqual(r.status_code, 201)
        fake_video = SimpleUploadedFile("v.mp4", b"not really a video at all", content_type="video/mp4")
        r = self.client.post("/api/v1/admin/media/", {"property": pid, "media_type": "video", "file": fake_video}, format="multipart")
        self.assertEqual(r.status_code, 400)
        mp4 = SimpleUploadedFile("v.mp4", b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 64, content_type="video/mp4")
        r = self.client.post("/api/v1/admin/media/", {"property": pid, "media_type": "video", "file": mp4}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertFalse(r.json()["is_cover"])

    def test_attributes_validation_and_required_on_publish(self):
        num = PropertyAttributeDefinition.objects.create(key="bedrooms", label="خواب", data_type="number", is_required=True)
        choice = PropertyAttributeDefinition.objects.create(key="view", label="منظره", data_type="choice", choices=["دریا", "جنگل"])
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(attributes=[{"definition": choice.id, "value": "کویر"}]), format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(attributes=[{"definition": num.id, "value": "abc"}]), format="json")
        self.assertEqual(r.status_code, 400)
        pid = self.make_property(attributes=[{"definition": choice.id, "value": "جنگل"}])["id"]
        self.upload(pid)
        r = self.client.patch(f"/api/v1/admin/properties/{pid}/", {"status": "active"}, format="json")
        self.assertEqual(r.status_code, 400)  # required attribute missing
        r = self.client.patch(f"/api/v1/admin/properties/{pid}/", {"status": "active", "attributes": [{"definition": num.id, "value": "3"}]}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        values = {v["key"]: v["value"] for v in r.json()["attribute_values"]}
        self.assertEqual(values, {"bedrooms": 3})  # choice attribute dropped: not in the new list

    def test_owner_phone_flag_requires_phone(self):
        r = self.client.post("/api/v1/admin/properties/", self.prop_payload(show_owner_phone=True), format="json")
        self.assertEqual(r.status_code, 400)

    # ---- home content ----
    def test_slides_and_public_home_schedule(self):
        r = self.client.post("/api/v1/admin/slides/", {"image": image_file(size=(1600, 900)), "title": "سلام", "target_url": "/short-stay/"}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        bad = self.client.post("/api/v1/admin/slides/", {"image": image_file(), "target_url": "javascript:alert(1)"}, format="multipart")
        self.assertEqual(bad.status_code, 400)
        future = (timezone.now() + timedelta(days=2)).isoformat()
        r2 = self.client.post("/api/v1/admin/slides/", {"image": image_file(), "title": "بعداً", "starts_at": future}, format="multipart")
        self.assertEqual(r2.status_code, 201)
        off = self.client.post("/api/v1/admin/slides/", {"image": image_file(), "title": "خاموش", "is_active": False}, format="multipart")
        self.assertEqual(off.status_code, 201)
        slides = APIClient().get("/api/v1/home/").json()["slides"]
        self.assertEqual([s["title"] for s in slides], ["سلام"])
        self.assertTrue(slides[0]["image_url"].startswith("http"))
        # update without a new image keeps the old one
        sid = r.json()["id"]
        self.assertEqual(self.client.patch(f"/api/v1/admin/slides/{sid}/", {"title": "تازه"}, format="json").status_code, 200)
        self.assertTrue(HomeSlide.objects.get(pk=sid).image)

    def test_sections_configuration_is_validated(self):
        ok = self.client.post("/api/v1/admin/sections/", {"section_type": "latest_properties", "title": "تازه‌ها", "configuration": {"limit": 6, "section": "rent"}}, format="json")
        self.assertEqual(ok.status_code, 201, ok.content)
        for cfg in ({"limit": 99}, {"limit": "5"}, {"query": "DROP TABLE"}, {"section": "x"}):
            r = self.client.post("/api/v1/admin/sections/", {"section_type": "latest_properties", "configuration": cfg}, format="json")
            self.assertEqual(r.status_code, 400, cfg)
        r = self.client.post("/api/v1/admin/sections/", {"section_type": "cta", "configuration": {"button_label": "تماس", "button_url": "javascript:x"}}, format="json")
        self.assertEqual(r.status_code, 400)
        a = self.client.post("/api/v1/admin/sections/", {"section_type": "about", "is_active": False}, format="json").json()
        order = [s["id"] for s in self.client.get("/api/v1/admin/sections/").json()]
        r = self.client.post("/api/v1/admin/sections/reorder/", {"ids": list(reversed(order))}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([s["id"] for s in self.client.get("/api/v1/admin/sections/").json()], list(reversed(order)))
        public = APIClient().get("/api/v1/home/").json()["sections"]
        self.assertNotIn(a["id"], [s["id"] for s in public])

    # ---- bookings & viewing requests ----
    def test_booking_status_transitions(self):
        b = Booking.objects.create(guest=self.customer, listing_id="00000000-0000-0000-0000-000000000001", check_in="2027-01-01", check_out="2027-01-03", guests_count=2, total_amount=100)
        r = self.client.patch(f"/api/v1/admin/bookings/{b.id}/", {"status": "confirmed"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(self.client.patch(f"/api/v1/admin/bookings/{b.id}/", {"status": "pending_payment"}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(f"/api/v1/admin/bookings/{b.id}/", {"total_amount": 1}, format="json").json()["total_amount"], 100)
        self.assertEqual(self.client.get("/api/v1/admin/bookings/").json()["results"][0]["guest_mobile"], "09120000002")

    def test_viewing_requests_public_create_and_admin_flow(self):
        cache.clear()
        rent_type = PropertyType.objects.create(name="آپارتمان", slug="apt", applicable_sections=[])
        mk = lambda **kw: Property.objects.create(created_by_admin=self.admin, province=self.province, city=self.city, property_type=rent_type, **kw)
        rent = mk(title="رهن", slug="rent-1", section_type="rent", monthly_rent_amount=5, status="active")
        stay = mk(title="اقامت", slug="stay-1", section_type="short_stay", base_price_per_night=5, minimum_nights=1, status="active")
        draft = mk(title="پیش‌نویس", slug="draft-1", section_type="sale", sale_price=5, status="draft")
        anon = APIClient()
        body = {"first_name": "علی", "last_name": "رضایی", "phone": "۰۹۱۲۳۴۵۶۷۸۹"}
        r = anon.post("/api/v1/bookings/viewing-requests/", {**body, "property": "rent-1"}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(ViewingRequest.objects.get().phone, "09123456789")
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**body, "property": "draft-1"}, format="json").status_code, 400)
        # short stay = reservation request: dates and guests are required
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**body, "property": "stay-1"}, format="json").status_code, 400)
        ci, co = timezone.localdate() + timedelta(days=5), timezone.localdate() + timedelta(days=7)
        stay_body = {**body, "property": "stay-1", "check_in": str(ci), "check_out": str(co), "guests_count": 3, "estimated_total": 10}
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**stay_body, "check_in": str(timezone.localdate() - timedelta(days=1))}, format="json").status_code, 400)
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**stay_body, "check_out": str(ci)}, format="json").status_code, 400)
        r2 = anon.post("/api/v1/bookings/viewing-requests/", stay_body, format="json")
        self.assertEqual(r2.status_code, 201, r2.content)
        row = self.client.get("/api/v1/admin/viewing-requests/").json()["results"][0]
        self.assertEqual((row["check_in"], row["guests_count"], row["property_section"]), (str(ci), 3, "short_stay"))
        sid = r2.json()["id"]
        self.assertEqual(self.client.patch(f"/api/v1/admin/viewing-requests/{sid}/", {"status": "scheduled"}, format="json").status_code, 200)  # no visit time for stays
        vid = r.json()["id"]
        r = self.client.patch(f"/api/v1/admin/viewing-requests/{vid}/", {"status": "scheduled"}, format="json")
        self.assertEqual(r.status_code, 400)  # needs a time
        when = (timezone.now() + timedelta(days=1)).isoformat()
        r = self.client.patch(f"/api/v1/admin/viewing-requests/{vid}/", {"status": "scheduled", "scheduled_at": when, "admin_note": "هماهنگ شد"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        r = self.client.patch(f"/api/v1/admin/viewing-requests/{vid}/", {"status": "done", "first_name": "هکر"}, format="json")
        self.assertIsNotNone(r.json()["completed_at"])
        self.assertEqual(r.json()["first_name"], "علی")  # customer fields are read-only for admin

    def test_reservation_request_to_paid_booking_closes_dates(self):
        cache.clear()  # the public form is throttled per hour
        t = PropertyType.objects.create(name="ویلا", slug="vl", applicable_sections=[])
        stay = Property.objects.create(created_by_admin=self.admin, province=self.province, city=self.city, property_type=t, title="اقامت", slug="stay-9", section_type="short_stay", base_price_per_night=5, minimum_nights=1, status="active")
        rent = Property.objects.create(created_by_admin=self.admin, province=self.province, city=self.city, property_type=t, title="رهن", slug="rent-9", section_type="rent", monthly_rent_amount=5, status="active")
        anon, day = APIClient(), timezone.localdate()
        body = {"first_name": "سارا", "last_name": "احمدی", "phone": "09351234567", "guests_count": 2, "estimated_total": 20}
        dates = lambda a, b: {"check_in": str(day + timedelta(days=a)), "check_out": str(day + timedelta(days=b))}
        vid = anon.post("/api/v1/bookings/viewing-requests/", {**body, **dates(10, 12), "property": "stay-9"}, format="json").json()["id"]
        anon.post("/api/v1/bookings/viewing-requests/", {**body, "first_name": "دیگر", **dates(11, 13), "property": "stay-9"}, format="json")
        rid = anon.post("/api/v1/bookings/viewing-requests/", {"first_name": "ب", "last_name": "ج", "phone": "09351234568", "property": "rent-9"}, format="json").json()["id"]
        # section filter
        self.assertEqual(self.client.get("/api/v1/admin/viewing-requests/?section=short_stay").json()["count"], 3 - 1)
        self.assertEqual(self.client.get("/api/v1/admin/viewing-requests/?section=rent").json()["count"], 1)
        # only stays turn into bookings
        self.assertEqual(self.client.post(f"/api/v1/admin/viewing-requests/{rid}/create-booking/", {"total_amount": 1}, format="json").status_code, 400)
        self.assertEqual(self.client.post(f"/api/v1/admin/viewing-requests/{vid}/create-booking/", {}, format="json").status_code, 400)
        r = self.client.post(f"/api/v1/admin/viewing-requests/{vid}/create-booking/", {"total_amount": 25}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(self.client.post(f"/api/v1/admin/viewing-requests/{vid}/create-booking/", {"total_amount": 25}, format="json").status_code, 409)
        row = [x for x in self.client.get("/api/v1/admin/viewing-requests/").json()["results"] if x["id"] == vid][0]
        self.assertEqual((row["status"], row["booking_status"]), ("scheduled", "pending_payment"))
        booking = self.client.get("/api/v1/admin/bookings/").json()["results"][0]
        self.assertEqual((booking["guest_name"], booking["guest_mobile"], booking["status"]), ("سارا احمدی", "09351234567", "pending_payment"))
        # unpaid bookings do not close the calendar
        self.assertEqual(anon.get("/api/v1/properties/stay-9/unavailable/").json(), [])
        self.assertEqual(self.client.patch(f"/api/v1/admin/bookings/{booking['id']}/", {"status": "confirmed"}, format="json").status_code, 200)
        nights = anon.get("/api/v1/properties/stay-9/unavailable/").json()
        self.assertEqual(nights, [str(day + timedelta(days=10)), str(day + timedelta(days=11))])  # check-out day stays free
        # paid dates cannot be requested again
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**body, **dates(11, 13), "property": "stay-9"}, format="json").status_code, 400)
        self.assertEqual(anon.post("/api/v1/bookings/viewing-requests/", {**body, **dates(12, 14), "property": "stay-9"}, format="json").status_code, 201)

    # ---- audit & dashboard ----
    def test_audit_log_masks_sensitive_values(self):
        pid = self.make_property()["id"]
        self.client.patch(f"/api/v1/admin/properties/{pid}/", {"owner_phone_private": "09121111111", "title": "عنوان جدید"}, format="json")
        log = AuditLog.objects.filter(action="update", entity_type="Property").latest("id")
        self.assertEqual(log.actor_mobile, "09120000001")
        self.assertEqual(log.summary["changes"]["owner_phone_private"], "تغییر کرد")
        self.assertEqual(log.summary["changes"]["title"], ["ویلا تست", "عنوان جدید"])
        self.assertNotIn("09121111111", str(log.summary))
        self.assertEqual(self.client.get("/api/v1/admin/audit-log/").json()["count"], AuditLog.objects.count())

    def test_dashboard_counts(self):
        self.make_property()
        data = self.client.get("/api/v1/admin/dashboard/").json()
        self.assertEqual(data["properties"]["by_status"], {"draft": 1})
