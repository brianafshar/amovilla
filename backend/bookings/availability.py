from datetime import timedelta

from django.utils import timezone

from .models import Booking


def overlapping(listing_id, check_in, check_out, statuses, exclude_pk=None):
    """Bookings of this listing whose stay overlaps [check_in, check_out); check-out day stays free."""
    qs = Booking.objects.filter(listing_id=listing_id, status__in=statuses, check_in__lt=check_out, check_out__gt=check_in)
    return qs.exclude(pk=exclude_pk) if exclude_pk else qs


def booked_nights(listing_id):
    """ISO dates of nights that are taken by paid bookings (what the public calendar closes)."""
    today = timezone.localdate()
    nights = set()
    for b in Booking.objects.filter(listing_id=listing_id, status=Booking.Status.CONFIRMED, check_out__gt=today):
        d = max(b.check_in, today)
        while d < b.check_out:
            nights.add(d.isoformat())
            d += timedelta(days=1)
    return sorted(nights)
