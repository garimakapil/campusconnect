from django.db.models import Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ask.models import Question
from campus_profiles.models import Profile
from opportunities.models import Opportunity
from shares.models import Post


def clipped(value, limit=220):
    value = ' '.join((value or '').split())
    return value if len(value) <= limit else value[:limit - 1].rstrip() + '...'


class ExploreSearchView(APIView):
    permission_classes = [IsAuthenticated]
    allowed_types = {'all', 'people', 'questions', 'posts', 'opportunities'}

    def get(self, request):
        query = request.query_params.get('q', '').strip()[:120]
        item_type = request.query_params.get('type', 'all')
        if item_type not in self.allowed_types:
            return Response({'detail': 'Unknown Explore filter.'}, status=400)
        results = []

        if item_type in ('all', 'people'):
            people = Profile.objects.filter(user__verification_status='verified').exclude(user=request.user).select_related('user')
            if query:
                people = people.filter(Q(user__username__icontains=query) | Q(department__icontains=query) | Q(skills__icontains=query) | Q(company__icontains=query) | Q(job_title__icontains=query))
            for profile in people.order_by('user__username')[:50]:
                results.append({'type': 'people', 'id': profile.user_id, 'title': profile.user.username, 'summary': clipped(profile.bio or profile.job_title or profile.department or 'CampusConnect member'), 'author': profile.user.username, 'created_at': profile.updated_at, 'target_url': f'/connect/people/{profile.user_id}', 'detail': profile.user.user_type})

        if item_type in ('all', 'questions'):
            questions = Question.objects.filter(moderation_status='approved').select_related('author')
            if query:
                questions = questions.filter(Q(title__icontains=query) | Q(description__icontains=query) | Q(tags__icontains=query))
            for item in questions.order_by('-created_at')[:50]:
                results.append({'type': 'questions', 'id': item.pk, 'title': item.title, 'summary': clipped(item.description), 'author': 'Anonymous' if item.is_anonymous else item.author.username, 'created_at': item.created_at, 'target_url': f'/ask/questions/{item.pk}', 'detail': item.category})

        if item_type in ('all', 'posts'):
            posts = Post.objects.filter(moderation_status='approved').select_related('author')
            if query:
                posts = posts.filter(Q(title__icontains=query) | Q(content__icontains=query) | Q(post_type__icontains=query))
            for item in posts.order_by('-created_at')[:50]:
                results.append({'type': 'posts', 'id': item.pk, 'title': item.title or item.get_post_type_display(), 'summary': clipped(item.content), 'author': item.author.username, 'created_at': item.created_at, 'target_url': '/share', 'detail': item.get_post_type_display()})

        if item_type in ('all', 'opportunities'):
            opportunities = Opportunity.objects.filter(moderation_status='approved').select_related('author')
            if query:
                opportunities = opportunities.filter(Q(title__icontains=query) | Q(description__icontains=query) | Q(organization__icontains=query) | Q(opportunity_type__icontains=query))
            for item in opportunities.order_by('-created_at')[:50]:
                results.append({'type': 'opportunities', 'id': item.pk, 'title': item.title, 'summary': clipped(item.description), 'author': item.author.username, 'created_at': item.created_at, 'target_url': '/opportunities', 'detail': item.organization or item.get_opportunity_type_display()})

        results.sort(key=lambda item: item['created_at'], reverse=True)
        for item in results:
            item['created_at'] = item['created_at'].isoformat()
        return Response({'results': results[:100], 'query': query, 'type': item_type})
