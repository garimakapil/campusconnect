"""Create synthetic accounts in the isolated browser-test database only."""
from datetime import timedelta
from io import BytesIO
import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from ask.models import Question, Answer
from campus_profiles.models import Profile, Connection
from community.models import CampusEvent, Group
from opportunities.models import Opportunity
from shares.models import Post


class Command(BaseCommand):
    help = 'Seed synthetic browser QA data using config.test_settings and a dedicated SQLite file.'

    @transaction.atomic
    def handle(self, *args, **options):
        db = settings.DATABASES['default']
        if not getattr(settings, 'QA_FIXTURES_ENABLED', False) or db['ENGINE'] != 'django.db.backends.sqlite3' or db['NAME'] == ':memory:':
            raise CommandError('Use config.test_settings with a dedicated CAMPUSCONNECT_TEST_SQLITE file.')
        password = os.environ.get('CAMPUSCONNECT_QA_PASSWORD')
        if not password:
            raise CommandError('Set CAMPUSCONNECT_QA_PASSWORD for the isolated QA accounts.')
        users = {}
        for name, role in [('qa_student', 'student'), ('qa_alumni', 'alumni'), ('qa_faculty', 'faculty'), ('qa_staff', 'faculty')]:
            user, created = get_user_model().objects.get_or_create(username=name, defaults={
                'email': name + '@example.test', 'user_type': role, 'verification_status': 'verified', 'is_staff': name == 'qa_staff'})
            if created:
                user.set_password(password)
                user.save(update_fields=['password'])
            Profile.objects.get_or_create(user=user, defaults={'department': 'Computer Science', 'bio': 'Synthetic campus QA profile.', 'skills': 'Python, Design'})
            users[name] = user
        student, alumni, faculty = (users[name] for name in ('qa_student', 'qa_alumni', 'qa_faculty'))
        Connection.objects.get_or_create(requester=student, recipient=alumni, defaults={'status': 'accepted'})
        question, _ = Question.objects.get_or_create(author=student, title='How do I prepare for research?', defaults={'description': 'Synthetic QA question.', 'moderation_status': 'approved'})
        Answer.objects.get_or_create(question=question, author=faculty, defaults={'content': 'Start with a small literature review.', 'moderation_status': 'approved'})
        Post.objects.get_or_create(author=alumni, title='Campus project notes', defaults={'content': 'Synthetic project notes.', 'moderation_status': 'approved'})
        image = Image.new('RGB', (600, 360), '#294f42')
        ImageDraw.Draw(image).text((32, 32), 'Campus Hackathon - QA', fill='white')
        data = BytesIO()
        image.save(data, 'JPEG')
        Opportunity.objects.get_or_create(title='Campus Hackathon QA', author=alumni, defaults={
            'opportunity_type': 'hackathon', 'description': 'Synthetic poster opportunity.', 'moderation_status': 'approved',
            'poster_data': data.getvalue(), 'poster_mime': 'image/jpeg', 'deadline': timezone.localdate() + timedelta(days=7)})
        Group.objects.get_or_create(name='Campus Robotics QA', defaults={'creator': faculty, 'description': 'Robotics discussion group.'})
        CampusEvent.objects.get_or_create(title='Research seminar QA', defaults={'author': faculty, 'description': 'Synthetic seminar.',
            'location': 'Campus hall', 'starts_at': timezone.now() + timedelta(days=7), 'moderation_status': 'approved'})
        self.stdout.write(self.style.SUCCESS('Synthetic QA fixtures ready.'))
