from rest_framework import serializers
from .models import Property, PropertyMedia, PropertyAttributeValue

class PropertyMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyMedia
        fields = ["id","media_type","media_url","alt_text","title","is_cover","sort_order"]

class PropertyAttributeValueSerializer(serializers.ModelSerializer):
    key = serializers.CharField(source="definition.key", read_only=True)
    label = serializers.CharField(source="definition.label", read_only=True)
    class Meta:
        model = PropertyAttributeValue
        fields = ["id","key","label","value"]

class PropertySerializer(serializers.ModelSerializer):
    media = PropertyMediaSerializer(many=True, read_only=True)
    attribute_values = PropertyAttributeValueSerializer(many=True, read_only=True)
    city_name = serializers.CharField(source="city.name", read_only=True)
    province_name = serializers.CharField(source="province.name", read_only=True)
    property_type_name = serializers.CharField(source="property_type.name", read_only=True)
    amenity_names = serializers.SlugRelatedField(source="amenities", many=True, read_only=True, slug_field="name")
    class Meta:
        model = Property
        fields = [
            "id","slug","title","section_type","property_type","property_type_name","description",
            "province_name","city","city_name","province","area","address_public","latitude","longitude",
            "public_location_precision","status","is_featured","amenity_names","media","attribute_values",
            "base_price_per_night","extra_guest_price","minimum_nights","deposit_amount",
            "monthly_rent_amount","sale_price","created_at","published_at"
        ]
        read_only_fields = ["id","created_at","published_at","status","is_featured"]

    def validate(self, attrs):
        section = attrs.get("section_type", getattr(self.instance,"section_type",None))
        financial = {
            "short_stay": ["base_price_per_night"],
            "rent": ["deposit_amount","monthly_rent_amount"],
            "sale": ["sale_price"],
        }
        relevant = set(financial.get(section, []))
        for field in ["base_price_per_night","extra_guest_price","minimum_nights","deposit_amount","monthly_rent_amount","sale_price"]:
            if field not in relevant and field != "extra_guest_price" and field != "minimum_nights":
                attrs[field] = None
        if section == "short_stay":
            if attrs.get("base_price_per_night", getattr(self.instance,"base_price_per_night",None)) is None:
                raise serializers.ValidationError({"base_price_per_night":"برای اجاره کوتاه‌مدت قیمت پایه شبانه الزامی است."})
            minimum = attrs.get("minimum_nights", getattr(self.instance,"minimum_nights",None))
            if minimum is None or minimum < 1:
                raise serializers.ValidationError({"minimum_nights":"حداقل مدت اقامت باید مشخص شود."})
        if section == "rent" and attrs.get("monthly_rent_amount", getattr(self.instance,"monthly_rent_amount",None)) is None:
            raise serializers.ValidationError({"monthly_rent_amount":"مبلغ اجاره ماهانه را وارد کنید."})
        if section == "sale" and attrs.get("sale_price", getattr(self.instance,"sale_price",None)) is None:
            raise serializers.ValidationError({"sale_price":"قیمت کل ملک را وارد کنید."})
        return attrs
