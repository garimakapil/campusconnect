import os
from datetime import date, timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from accounts.models import User
from ask.models import Answer, Comment, Question
from campus_profiles.models import Connection, Follow, Profile
from messaging.models import Conversation, Message, MessageReport
from notifications.models import Notification
from opportunities.models import Opportunity
from shares.models import Post


STUDENT_NAMES = [
    ('Asha', 'Rao'), ('Dev', 'Nair'), ('Ira', 'Sen'), ('Kabir', 'Mehta'),
    ('Leena', 'Das'), ('Milan', 'Shah'), ('Nia', 'Kapoor'), ('Omar', 'Iyer'),
    ('Rhea', 'Roy'), ('Sameer', 'Khan'), ('Tara', 'Menon'), ('Vihaan', 'Bose'),
]
ALUMNI_NAMES = [
    ('Anika', 'Bhat'), ('Farah', 'Dutta'), ('Kiran', 'Joshi'), ('Neel', 'Varma'), ('Zoya', 'Malik'),
]
FACULTY_NAMES = [
    ('Arun', 'Reddy'), ('Maya', 'Chandra'), ('Ravi', 'Fernandes'),
]
DEPARTMENTS = [
    'Computer Science', 'Information Systems', 'Electrical Engineering',
    'Design', 'Business Administration', 'Mechanical Engineering',
]
SKILLS = ['Python, data analysis, public speaking', 'React, accessibility, UI design', 'Research, writing, mentoring', 'Java, algorithms, cloud systems']
INTERESTS = ['Open-source projects and peer learning', 'Campus events and community building', 'Applied research and product design', 'Career mentoring and technology']

POSTS = [
    ('Notes from my first hackathon', 'experience', 'Our team learned to divide a big idea into small, testable steps. The most useful part was asking for feedback early.'),
    ('A practical guide to study groups', 'article', 'A small group works best when everyone arrives with one question and leaves with one clear next step.'),
    ('Portfolio review checklist', 'career_advice', 'Show the problem, your process, and the result. A concise case study makes the work easier to understand.'),
    ('A campus map prototype', 'project', 'We built a small wayfinding prototype for a design studio exercise and documented the research behind each choice.'),
    ('Peer mentor recognition', 'achievement', 'Grateful to the mentors who shared their time and helped new students feel at home.'),
    ('Free research paper tools', 'resource', 'A short list of reference managers and public repositories that helped with our literature review.'),
    ('Debugging with smaller examples', 'technical', 'Reducing an input to the smallest failing case made the issue easier to reproduce and explain.'),
    ('The best quiet corners on campus', 'college', 'A few calm places to read between classes, with enough seating and good natural light.'),
    ('What I learned from a summer internship', 'experience', 'Weekly notes and a short demo at the end of each sprint helped me keep track of what I was learning.'),
    ('Preparing for a research interview', 'career_advice', 'Read the lab\'s recent work, prepare thoughtful questions, and be ready to discuss how you approach uncertainty.'),
    ('A simple project planning template', 'resource', 'Our team uses a short brief with a goal, owner, deadline, and a definition of done.'),
    ('Prototype testing with classmates', 'project', 'Five short sessions surfaced confusing labels that our team had stopped noticing.'),
    ('An introduction to accessible colour', 'article', 'Contrast, redundant status cues, and visible focus states made this interface work better for more people.'),
    ('Building confidence in presentations', 'experience', 'Practicing the opening and keeping a one-page outline helped me stay focused during questions.'),
    ('Scholarship application reminders', 'college', 'Start early, keep a checklist of required documents, and ask for feedback before the deadline.'),
    ('A small data visualisation study', 'technical', 'We compared different chart encodings and wrote down what readers could answer without extra explanation.'),
    ('Internship search notes', 'career_advice', 'Tracking application dates and follow-ups in one place prevented last-minute surprises.'),
    ('Student research showcase', 'achievement', 'It was rewarding to present our semester project and hear how other teams approached the same question.'),
    ('Useful writing references', 'resource', 'A few style guides and plain-language references that helped our group edit technical documentation.'),
    ('A reading list for new developers', 'article', 'Start with the tools you need for a small project, then learn the deeper concepts as questions arise.'),
    ('Community garden volunteer day', 'college', 'We spent the afternoon planning planting beds and making a maintenance rota for the semester.'),
    ('Testing an API with clear examples', 'technical', 'A request collection with realistic success and error cases made review more repeatable.'),
    ('Designing a student club flyer', 'project', 'We tested the hierarchy at phone size and made the date and location the easiest details to find.'),
    ('Advice for a first-year student', 'career_advice', 'Ask questions, meet people outside your usual circle, and give yourself time to explore.'),
]

QUESTION_TITLES = [
    'How do you plan a balanced semester?',
    'What helped you prepare for your first internship interview?',
    'Which tools work well for small research teams?',
    'How can I get better at presenting technical projects?',
    'What should a useful student portfolio include?',
    'How do you find a faculty mentor for a project?',
    'Any advice for joining a campus club mid-semester?',
    'How do you keep a study group productive?',
    'What is a good way to learn a new programming language?',
    'How can teams make group projects more inclusive?',
    'Where do you look for scholarship opportunities?',
    'How do you collect feedback on an early prototype?',
]


class Command(BaseCommand):
    help = 'Create repeatable fictional CampusConnect accounts and activity in the isolated staging database.'

    def handle(self, *args, **options):
        if settings.APP_ENV != 'staging' or not settings.STAGING_DATABASE_ISOLATED:
            raise CommandError('Refusing to seed data: set CAMPUSCONNECT_ENV=staging and pass the staging database isolation checks first.')
        if connection.vendor != 'postgresql':
            raise CommandError('Refusing to seed data: staging must use PostgreSQL.')

        password = os.getenv('STAGING_TEST_PASSWORD', '')
        if len(password) < 12:
            raise CommandError('Set STAGING_TEST_PASSWORD to a staging-only password of at least 12 characters.')

        with transaction.atomic():
            users = self._seed_users(password)
            self._seed_follows(users)
            self._seed_connections(users)
            self._seed_posts(users)
            questions = self._seed_questions(users)
            conversations = self._seed_conversations(users)
            self._seed_notifications(users)
            self._seed_reports(conversations)

        self.stdout.write(self.style.SUCCESS(
            'Staging data ready: 12 students, 5 alumni, 3 faculty, 24 posts, '
            f'{len(questions)} questions, {len(conversations)} conversations, and report/moderation scenarios.'
        ))
        self.stdout.write('All test usernames start with TEST_. Passwords are not printed; use STAGING_TEST_PASSWORD.')

    def _seed_users(self, password):
        # Build predictable TEST-prefixed usernames while preserving exact role totals.
        records = []
        for index, (first, last) in enumerate(STUDENT_NAMES, 1):
            records.append((f'TEST_STUDENT_{index:02d}', first, last, 'student'))
        for index, (first, last) in enumerate(ALUMNI_NAMES, 1):
            records.append((f'TEST_ALUMNI_{index:02d}', first, last, 'alumni'))
        for index, (first, last) in enumerate(FACULTY_NAMES, 1):
            records.append((f'TEST_FACULTY_{index:02d}', first, last, 'faculty'))

        users = []
        for index, (username, first, last, user_type) in enumerate(records):
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    'email': f'{username.lower()}@campusconnect.test',
                    'first_name': first,
                    'last_name': last,
                    'user_type': user_type,
                    'verification_status': User.VerificationStatus.VERIFIED,
                    'is_active': True,
                    'is_staff': False,
                },
            )
            if not created:
                user.first_name = first
                user.last_name = last
                user.user_type = user_type
                user.verification_status = User.VerificationStatus.VERIFIED
                user.is_active = True
                user.is_staff = False
            user.set_password(password)
            user.save()

            department = DEPARTMENTS[index % len(DEPARTMENTS)]
            Profile.objects.update_or_create(
                user=user,
                defaults={
                    'department': department,
                    'batch_year': f'{2023 + (index % 4)}-{2027 + (index % 4)}' if user_type == 'student' else '',
                    'graduation_year': 2027 + (index % 4) if user_type == 'student' else (2021 + (index % 5) if user_type == 'alumni' else None),
                    'bio': f'{first} is a fictional {user_type} account for staging workflow checks in {department}.',
                    'skills': SKILLS[index % len(SKILLS)],
                    'interests': INTERESTS[index % len(INTERESTS)],
                    'education': f'{department} program at CampusConnect Test University.',
                    'experience': 'Fictional experience prepared only for staging QA.' if user_type != 'student' else '',
                    'projects': 'A fictional campus project used to exercise profile display and search.',
                    'company': f'Test Works {index:02d}' if user_type == 'alumni' else '',
                    'job_title': ['Research Fellow', 'Product Designer', 'Software Engineer', 'Faculty Mentor', 'Data Analyst'][index % 5] if user_type == 'alumni' else ('Faculty Member' if user_type == 'faculty' else ''),
                },
            )
            users.append(user)
        return users

    def _seed_follows(self, users):
        for index in range(30):
            follower = users[index % len(users)]
            following = users[(index * 3 + 4) % len(users)]
            if follower.pk != following.pk:
                Follow.objects.get_or_create(follower=follower, following=following)

    def _seed_connections(self, users):
        pairs = [
            (0, 1, 'accepted'), (2, 3, 'accepted'), (4, 5, 'accepted'), (6, 7, 'accepted'),
            (8, 9, 'accepted'), (10, 12, 'accepted'), (13, 14, 'accepted'), (15, 16, 'accepted'),
            (1, 10, 'pending'), (3, 11, 'pending'), (5, 12, 'rejected'),
        ]
        for requester_index, recipient_index, status in pairs:
            Connection.objects.get_or_create(
                requester=users[requester_index],
                recipient=users[recipient_index],
                defaults={'status': status},
            )

    def _seed_posts(self, users):
        for index, (title, post_type, content) in enumerate(POSTS):
            moderation_status = 'pending' if index in {3, 11, 19, 23} else 'approved'
            Post.objects.get_or_create(
                author=users[index % len(users)],
                title=title,
                defaults={
                    'post_type': post_type,
                    'content': content,
                    'moderation_status': moderation_status,
                },
            )

    def _seed_questions(self, users):
        questions = []
        categories = ['academics', 'career', 'technology', 'general', 'placements', 'internships']
        for index, title in enumerate(QUESTION_TITLES):
            question, _ = Question.objects.get_or_create(
                author=users[(index + 2) % len(users)],
                title=title,
                defaults={
                    'description': f'Fictional staging question {index + 1}. Share a practical approach or resource that helped you.',
                    'category': categories[index % len(categories)],
                    'tags': 'staging, campus, peer advice',
                    'is_anonymous': index == 10,
                    'moderation_status': 'pending' if index in {2, 7, 10} else 'approved',
                },
            )
            questions.append(question)

            for answer_index in range(2):
                answer, _ = Answer.objects.get_or_create(
                    question=question,
                    author=users[(index + answer_index + 5) % len(users)],
                    defaults={
                        'content': f'Fictional staging answer {answer_index + 1} for: {title} A useful first step is to make the goal specific, compare a couple of approaches, and ask a peer to review the plan.',
                        'moderation_status': 'pending' if index == 7 and answer_index == 1 else 'approved',
                        'is_accepted': index == 0 and answer_index == 0,
                    },
                )
                if answer_index == 0:
                    for comment_index in range(2):
                        Comment.objects.get_or_create(
                            answer=answer,
                            author=users[(index + comment_index + 8) % len(users)],
                            defaults={
                                'content': f'Fictional staging comment {comment_index + 1}: thanks for sharing a practical example.',
                                'moderation_status': 'pending' if index == 4 and comment_index == 1 else 'approved',
                            },
                        )

        opportunity_types = ['internship', 'scholarship', 'workshop', 'research', 'event', 'job', 'hackathon', 'competition']
        for index, opportunity_type in enumerate(opportunity_types):
            Opportunity.objects.get_or_create(
                author=users[(index + 12) % len(users)],
                title=f'TEST {opportunity_type.title()} opportunity {index + 1:02d}',
                defaults={
                    'opportunity_type': opportunity_type,
                    'organization': f'Test Organization {index + 1:02d}',
                    'description': 'Fictional staging opportunity for list, detail, filtering, and moderation QA.',
                    'application_url': f'https://example.com/staging-opportunity-{index + 1:02d}',
                    'deadline': date.today() + timedelta(days=30 + index),
                    'moderation_status': 'pending' if index in {2, 6} else 'approved',
                },
            )
        return questions

    def _seed_conversations(self, users):
        pairs = [(0, 1), (2, 3), (4, 5), (6, 7), (8, 9), (10, 12), (13, 14), (15, 16)]
        conversations = []
        for pair_index, (left, right) in enumerate(pairs):
            participant_one, participant_two = sorted((users[left], users[right]), key=lambda user: user.pk)
            conversation, _ = Conversation.objects.get_or_create(
                participant_one=participant_one,
                participant_two=participant_two,
            )
            conversations.append(conversation)
            messages = [
                (participant_one, f'Hello! This is a fictional staging conversation {pair_index + 1}.'),
                (participant_two, 'Thanks for the introduction. I am checking the messages workflow in staging.'),
            ]
            for sender, body in messages:
                Message.objects.get_or_create(conversation=conversation, sender=sender, body=body)
        return conversations

    def _seed_notifications(self, users):
        entries = [
            ('follow', ' started following you.', '/connect'),
            ('connection_request', ' sent you a connection request.', '/connect'),
            ('connection_accepted', ' accepted your connection request.', '/connect'),
            ('answer', ' answered your question.', '/ask'),
            ('comment', ' commented on an answer.', '/ask'),
            ('answer_accepted', ' marked your answer as accepted.', '/ask'),
            ('share', ' shared a new post.', '/share'),
            ('message', ' sent you a message.', '/messages'),
        ]
        for index in range(24):
            recipient = users[index % len(users)]
            actor = users[(index + 1) % len(users)]
            kind, suffix, target = entries[index % len(entries)]
            text = f'{actor.username}{suffix}'
            Notification.objects.get_or_create(
                recipient=recipient,
                actor=actor,
                notification_type=kind,
                text=text,
                target_url=target,
            )

    def _seed_reports(self, conversations):
        for index in range(3):
            conversation = conversations[index]
            message = conversation.messages.first()
            reporter = conversation.participant_one
            reported_user = conversation.participant_two
            MessageReport.objects.get_or_create(
                reporter=reporter,
                reported_user=reported_user,
                message=message,
                reason=['spam', 'harassment', 'inappropriate'][index],
                defaults={
                    'details': f'Fictional open moderation report {index + 1} for staging QA only.',
                    'status': 'open',
                },
            )
