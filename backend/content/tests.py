from importlib import import_module

from django.apps import apps
from django.db import connection
from django.test import TestCase

from catalog.models import PropertyType
from locations.models import City, Province


class SeedDefaultsTests(TestCase):
    def test_seed_is_complete_and_keeps_admin_data(self):
        mine = Province.objects.create(name="گیلان", slug="my-gilan")
        seed = import_module("content.migrations.0002_seed_defaults").seed
        editor = type("Editor", (), {"connection": connection})()
        seed(apps, editor)
        seed(apps, editor)
        self.assertEqual(Province.objects.count(), 31)
        self.assertEqual(Province.objects.get(name="گیلان").pk, mine.pk)
        self.assertTrue(City.objects.filter(province=mine, name="رشت").exists())
        self.assertEqual(PropertyType.objects.filter(slug="villa").count(), 1)
