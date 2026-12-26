from rest_framework import serializers
from .models import Property, PropertyMedia, PropertyAttributeValue

class PropertyMediaSerializer(serializers.ModelSerializer):
    media_url = serializers.SerializerMethodField()

    class Meta:
        model = PropertyMedia
        fields = ["id","media_type","media_url","alt_text","title","is_cover","sort_order"]

    def get_media_url(self, obj):
        # Uploaded file (absolute URL) wins; otherwise the external link.
        if obj.file:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return obj.media_url

class PropertyAttributeValueSerializer(serializers.ModelSerializer):
    key = serializers.CharField(source="definition.key", read_only=True)
    label = serializers.CharField(source="definition.label", read_only=True)
    class Meta:
        model = PropertyAttributeValue
        fields = ["id","key","label","value"]

class PropertySerializer(serializers.ModelSerializer):
    media = PropertyMediaSerializer(many=True, read_only=True)
    attribute_values = serializers.SerializerMethodField()
    contact_phone = serializers.SerializerMethodField()
    city_name = serializers.CharField(source="city.name", read_only=True)
    province_name = serializers.CharField(source="province.name", read_only=True)
    property_type_name = serializers.CharField(source="property_type.name", read_only=True)
    amenity_names = serializers.SlugRelatedField(source="amenities", many=True, read_only=True, slug_field="name")

    class Meta:
        model = Property
        fields = [
            "id","slug","title","section_type","property_type","property_type_name","description",
            "province_name","city","city_name","province","area","address_public","google_maps_url","latitude","longitude",
            "public_location_precision","status","is_featured","amenity_names","media","attribute_values",
            "contact_phone","base_price_per_night","weekend_price_per_night","extra_guest_price","minimum_nights","deposit_amount",
            "monthly_rent_amount","sale_price","created_at","published_at"
        ]
        read_only_fields = ["id","created_at","published_at","status","is_featured"]

    def get_attribute_values(self, obj):
        public = [v for v in obj.attribute_values.all() if v.definition.is_public]
        return PropertyAttributeValueSerializer(public, many=True).data

    def get_contact_phone(self, obj):
        return obj.owner_phone_private if obj.show_owner_phone else ""

    def validate(self, attrs):
        instance = self.instance
        section = attrs.get("section_type", getattr(instance,"section_type",None))
        province = attrs.get("province", getattr(instance,"province",None))
        city = attrs.get("city", getattr(instance,"city",None))
        area = attrs.get("area", getattr(instance,"area",None))
        property_type = attrs.get("property_type", getattr(instance,"property_type",None))
        if province and city and city.province_id != province.id:
            raise serializers.ValidationError({"city":"شهر انتخاب‌شده متعلق به استان انتخاب‌شده نیست."})
        if area and city and area.city_id != city.id:
            raise serializers.ValidationError({"area":"منطقه انتخاب‌شده متعلق به شهر انتخاب‌شده نیست."})
        if property_type and property_type.applicable_sections and section not in property_type.applicable_sections:
            raise serializers.ValidationError({"property_type":"این نوع ملک برای بخش انتخاب‌شده فعال نیست."})

        financial = {
            "short_stay":["base_price_per_night"],
            "rent":["deposit_amount","monthly_rent_amount"],
            "sale":["sale_price"],
        }
        relevant = set(financial.get(section,[]))
        if section != "short_stay":
            attrs["weekend_price_per_night"] = None
        for field in ["base_price_per_night","deposit_amount","monthly_rent_amount","sale_price"]:
            if field not in relevant:
                attrs[field] = None

        def value(field):
            return attrs.get(field, getattr(instance,field,None))
        if section == "short_stay":
            if value("base_price_per_night") is None:
                raise serializers.ValidationError({"base_price_per_night":"برای اجاره کوتاه‌مدت قیمت پایه شبانه الزامی است."})
            if value("minimum_nights") is None or value("minimum_nights") < 1:
                raise serializers.ValidationError({"minimum_nights":"حداقل مدت اقامت باید مشخص شود."})
        elif section == "rent" and value("monthly_rent_amount") is None:
            raise serializers.ValidationError({"monthly_rent_amount":"مبلغ اجاره ماهانه را وارد کنید."})
        elif section == "sale" and value("sale_price") is None:
            raise serializers.ValidationError({"sale_price":"قیمت کل ملک را وارد کنید."})
        return attrs
