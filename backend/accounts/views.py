from django.http import JsonResponse
from django.db import DatabaseError, connection
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

def health_check(request):
    return JsonResponse({
        "status": "success",
        "message": "CampusConnect backend is running!",
        "project": "CampusConnect"
    })


@never_cache
@require_GET
def readiness_check(request):
    """Report whether the API can reach its configured database."""
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
    except DatabaseError:
        return JsonResponse({'status': 'unavailable'}, status=503)
    return JsonResponse({'status': 'ready'})
