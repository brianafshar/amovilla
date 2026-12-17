"""Starter data. Runs once; everything here is editable or deletable from /admin afterwards."""
from django.conf import settings
from django.db import migrations

# province: (slug, [(city, slug), ...])
PROVINCES = {
    "آذربایجان شرقی": ("east-azerbaijan", [("تبریز", "tabriz"), ("مراغه", "maragheh")]),
    "آذربایجان غربی": ("west-azerbaijan", [("ارومیه", "urmia"), ("خوی", "khoy")]),
    "اردبیل": ("ardabil", [("اردبیل", "ardabil"), ("سرعین", "sarein")]),
    "اصفهان": ("isfahan", [("اصفهان", "isfahan"), ("کاشان", "kashan")]),
    "البرز": ("alborz", [("کرج", "karaj"), ("کردان", "kordan")]),
    "ایلام": ("ilam", [("ایلام", "ilam")]),
    "بوشهر": ("bushehr", [("بوشهر", "bushehr")]),
    "تهران": ("tehran", [("تهران", "tehran"), ("دماوند", "damavand"), ("فیروزکوه", "firuzkuh"), ("لواسان", "lavasan")]),
    "چهارمحال و بختیاری": ("chaharmahal-bakhtiari", [("شهرکرد", "shahrekord")]),
    "خراسان جنوبی": ("south-khorasan", [("بیرجند", "birjand")]),
    "خراسان رضوی": ("razavi-khorasan", [("مشهد", "mashhad"), ("نیشابور", "neyshabur")]),
    "خراسان شمالی": ("north-khorasan", [("بجنورد", "bojnurd")]),
    "خوزستان": ("khuzestan", [("اهواز", "ahvaz"), ("دزفول", "dezful")]),
    "زنجان": ("zanjan", [("زنجان", "zanjan")]),
    "سمنان": ("semnan", [("سمنان", "semnan"), ("شاهرود", "shahroud")]),
    "سیستان و بلوچستان": ("sistan-baluchestan", [("زاهدان", "zahedan"), ("چابهار", "chabahar")]),
    "فارس": ("fars", [("شیراز", "shiraz"), ("مرودشت", "marvdasht")]),
    "قزوین": ("qazvin", [("قزوین", "qazvin")]),
    "قم": ("qom", [("قم", "qom")]),
    "کردستان": ("kurdistan", [("سنندج", "sanandaj"), ("مریوان", "marivan")]),
    "کرمان": ("kerman", [("کرمان", "kerman")]),
    "کرمانشاه": ("kermanshah", [("کرمانشاه", "kermanshah")]),
    "کهگیلویه و بویراحمد": ("kohgiluyeh-boyerahmad", [("یاسوج", "yasuj")]),
    "گلستان": ("golestan", [("گرگان", "gorgan")]),
    "گیلان": ("gilan", [("رشت", "rasht"), ("بندر انزلی", "bandar-anzali"), ("لاهیجان", "lahijan"), ("ماسال", "masal"), ("فومن", "fuman"), ("تالش", "talesh")]),
    "لرستان": ("lorestan", [("خرم‌آباد", "khorramabad")]),
    "مازندران": ("mazandaran", [("رامسر", "ramsar"), ("تنکابن", "tonekabon"), ("کلاردشت", "kelardasht"), ("چالوس", "chalus"), ("نوشهر", "nowshahr"), ("نور", "nur"), ("محمودآباد", "mahmudabad"), ("بابلسر", "babolsar"), ("ساری", "sari"), ("سوادکوه", "savadkuh")]),
    "مرکزی": ("markazi", [("اراک", "arak")]),
    "هرمزگان": ("hormozgan", [("بندرعباس", "bandar-abbas"), ("کیش", "kish"), ("قشم", "qeshm"), ("هرمز", "hormuz")]),
    "همدان": ("hamadan", [("همدان", "hamadan")]),
    "یزد": ("yazd", [("یزد", "yazd")]),
}
ON_HOME = {"ramsar", "masal", "chalus", "kish", "shiraz", "isfahan"}

SS, RENT, SALE = "short_stay", "rent", "sale"
# name, slug, sections
TYPES = [
    ("ویلا", "villa", []), ("آپارتمان", "apartment", []), ("خانه ویلایی", "house", []), ("سوئیت", "suite", [SS, RENT]),
    ("کلبه", "cottage", [SS]), ("بومگردی", "ecotourism", [SS]), ("مجتمع اقامتگاهی", "complex", [SS]),
    ("باغ", "garden", [SS, SALE]), ("زمین", "land", [SALE]),
]
# group: [(name, slug, icon, sections)]
AMENITIES = {
    "رفاهی": [("اینترنت", "wifi", "wifi", []), ("پارکینگ", "parking", "car", []), ("سیستم سرمایش", "cooling", "snowflake", []),
              ("سیستم گرمایش", "heating", "flame", []), ("آسانسور", "elevator", "arrow-up-down", []), ("انباری", "storage", "package", [RENT, SALE])],
    "تفریحی": [("استخر", "pool", "waves", []), ("جکوزی", "jacuzzi", "bath", []), ("سونا", "sauna", "thermometer", []),
               ("باربیکیو", "barbecue", "flame-kindling", [SS]), ("آلاچیق", "gazebo", "tent", [SS]), ("شومینه", "fireplace", "flame", [])],
    "آشپزخانه و لوازم": [("یخچال", "fridge", "refrigerator", [SS]), ("اجاق گاز", "stove", "cooking-pot", [SS]),
                        ("تلویزیون", "tv", "tv", [SS]), ("ماشین لباسشویی", "washer", "washing-machine", [SS])],
    "محیط و قوانین": [("ساحلی", "beachfront", "umbrella", []), ("جنگلی", "forest", "trees", []), ("حیوان خانگی مجاز", "pets-allowed", "paw-print", [SS, RENT])],
}
# key, label, type, unit, sections, required, filterable
ATTRS = [
    ("bedrooms", "تعداد خواب", "number", "", [], False, True),
    ("capacity", "ظرفیت استاندارد", "number", "نفر", [SS], False, True),
    ("max_capacity", "حداکثر ظرفیت", "number", "نفر", [SS], False, False),
    ("area_size", "متراژ بنا", "number", "متر", [], False, True),
    ("land_size", "متراژ زمین", "number", "متر", [], False, False),
    ("bathrooms", "سرویس بهداشتی", "number", "", [], False, False),
    ("build_year", "سال ساخت", "number", "", [RENT, SALE], False, False),
    ("check_in", "ساعت ورود", "text", "", [SS], False, False),
    ("check_out", "ساعت خروج", "text", "", [SS], False, False),
]
# type, title, subtitle, configuration, see_all
SECTIONS = [
    ("section_entries", "دنبال چه هستید؟", "", {}, ""),
    ("popular_destinations", "محبوب‌ترین مقصدها", "شهرهای پرطرفدار برای سفر", {"limit": 8}, ""),
    ("featured_properties", "ملک‌های ویژه", "انتخاب‌های ما برای شما", {"limit": 8}, ""),
    ("latest_properties", "تازه‌ترین ملک‌ها", "جدیدترین اقامتگاه‌ها و ملک‌ها", {"limit": 8}, ""),
    ("about", "", "", {}, ""),
    ("cta", "میزبان شوید", "ملک خود را به ما بسپارید", {"button_label": "ثبت‌نام", "button_url": "/account"}, ""),
]


def seed(apps, schema_editor):
    db = schema_editor.connection.alias
    model = lambda app, name: apps.get_model(app, name).objects.using(db)
    provinces, cities = model("locations", "Province"), model("locations", "City")

    for name, (slug, items) in PROVINCES.items():
        province = provinces.filter(name=name).first() or provinces.create(
            name=name, slug=slug if not provinces.filter(slug=slug).exists() else f"{slug}-ir")
        for city, city_slug in items:
            if not cities.filter(province=province, name=city).exists() and not cities.filter(province=province, slug=city_slug).exists():
                cities.create(province=province, name=city, slug=city_slug, show_on_home=city_slug in ON_HOME)

    types = model("catalog", "PropertyType")
    for order, (name, slug, sections) in enumerate(TYPES, 1):
        if not types.filter(name=name).exists():
            types.get_or_create(slug=slug, defaults={"name": name, "applicable_sections": sections, "sort_order": order})

    amenities = model("catalog", "Amenity")
    for group, items in AMENITIES.items():
        for order, (name, slug, icon, sections) in enumerate(items, 1):
            if not amenities.filter(name=name).exists():
                amenities.get_or_create(slug=slug, defaults={"name": name, "icon": icon, "group": group, "applicable_sections": sections, "sort_order": order})

    attrs = model("catalog", "PropertyAttributeDefinition")
    for order, (key, label, data_type, unit, sections, required, filterable) in enumerate(ATTRS, 1):
        attrs.get_or_create(key=key, defaults={"label": label, "data_type": data_type, "unit": unit, "applicable_sections": sections,
                                              "is_required": required, "is_filterable": filterable, "sort_order": order})

    home = model("content", "HomeSection")
    if not home.exists():
        for order, (kind, title, subtitle, config, link) in enumerate(SECTIONS, 1):
            home.create(section_type=kind, title=title, subtitle=subtitle, configuration=config, see_all_url=link, sort_order=order)


def seed_on_migrate(apps, schema_editor):
    if settings.SEED_DEFAULTS:
        seed(apps, schema_editor)


class Migration(migrations.Migration):
    dependencies = [("content", "0001_initial"), ("catalog", "0001_initial"), ("locations", "0002_city_cover_image_alter_city_cover_image_url")]
    operations = [migrations.RunPython(seed_on_migrate, migrations.RunPython.noop)]
