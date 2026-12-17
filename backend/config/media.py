"""Upload helpers shared by every model that stores files (local MEDIA_ROOT storage)."""
import os
import uuid
from io import BytesIO

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".webm"}
MAX_IMAGE_SIDE = 2400


def _path(prefix: str, filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    return f"{prefix}/{uuid.uuid4().hex}{ext}"


def property_media_path(instance, filename):
    return _path("properties", filename)


def city_cover_path(instance, filename):
    return _path("cities", filename)


def slide_image_path(instance, filename):
    return _path("slides", filename)


def optimize_image(upload, max_side: int = MAX_IMAGE_SIDE, quality: int = 82) -> ContentFile:
    """Validate an uploaded image (really an image, allowed format, size) and re-encode it as WebP.

    Re-encoding also drops EXIF/metadata (GPS) and neutralises polyglot files.
    """
    if upload.size > settings.MAX_IMAGE_UPLOAD_BYTES:
        raise ValidationError(f"حجم تصویر نباید بیشتر از {settings.MAX_IMAGE_UPLOAD_BYTES // (1024 * 1024)} مگابایت باشد.")
    try:
        upload.seek(0)
        probe = Image.open(upload)
        fmt = probe.format
        probe.verify()
        upload.seek(0)
        image = Image.open(upload)
        image.load()
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise ValidationError("فایل انتخاب‌شده تصویر معتبر نیست.")
    if fmt not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError("فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود.")
    image = ImageOps.exif_transpose(image)
    if max(image.size) > max_side:
        image.thumbnail((max_side, max_side), Image.LANCZOS)
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA" if "transparency" in image.info or image.mode in ("LA", "PA") else "RGB")
    buffer = BytesIO()
    image.save(buffer, format="WEBP", quality=quality, method=4)
    return ContentFile(buffer.getvalue(), name=f"{uuid.uuid4().hex}.webp")


def validate_video(upload) -> None:
    ext = os.path.splitext(upload.name)[1].lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise ValidationError("فقط ویدئوی MP4 یا WebM پذیرفته می‌شود.")
    if upload.size > settings.MAX_VIDEO_UPLOAD_BYTES:
        raise ValidationError(f"حجم ویدئو نباید بیشتر از {settings.MAX_VIDEO_UPLOAD_BYTES // (1024 * 1024)} مگابایت باشد.")
    upload.seek(0)
    head = upload.read(16)
    upload.seek(0)
    is_mp4 = len(head) >= 12 and head[4:8] == b"ftyp"
    is_webm = head[:4] == b"\x1a\x45\xdf\xa3"
    if not (is_mp4 or is_webm):
        raise ValidationError("محتوای فایل با قالب ویدئو سازگار نیست.")
