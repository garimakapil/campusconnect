
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from .models import Question, Answer, Comment
from .serializers import QuestionSerializer, AnswerSerializer, CommentSerializer
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound


class QuestionListCreateView(generics.ListCreateAPIView):
    serializer_class = QuestionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Question.objects.filter(
            moderation_status='approved'
        ).select_related('author').order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(
            author=self.request.user,
            moderation_status='pending'
        )





from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import NotFound
from .models import Question, Answer
from .serializers import QuestionSerializer, AnswerSerializer


class AnswerListCreateView(generics.ListCreateAPIView):
    serializer_class = AnswerSerializer
    permission_classes = [IsAuthenticated]

    def get_question(self):
        try:
            return Question.objects.get(
                id=self.kwargs['question_id'],
                moderation_status='approved'
            )
        except Question.DoesNotExist:
            raise NotFound('Question not found.')

    def get_queryset(self):
        question = self.get_question()

        return Answer.objects.filter(
            question=question,
            moderation_status='approved'
        ).select_related('author').order_by('-created_at')

    def perform_create(self, serializer):
        question = self.get_question()

        serializer.save(
            question=question,
            author=self.request.user,
            moderation_status='pending'
        )

        
class AcceptAnswerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, answer_id):
        answer = get_object_or_404(
            Answer.objects.select_related('question'),
            id=answer_id,
            moderation_status='approved',
            question__moderation_status='approved'
        )

        # Only the person who asked the question can accept an answer.
        if answer.question.author_id != request.user.id:
            return Response(
                {'detail': 'Only the question author can accept an answer.'},
                status=status.HTTP_403_FORBIDDEN
            )

        with transaction.atomic():
            # Ensure only one answer is accepted per question.
            Answer.objects.filter(
                question=answer.question
            ).update(is_accepted=False)

            answer.is_accepted = True
            answer.save(update_fields=['is_accepted'])

        return Response({
            'message': 'Answer accepted successfully.',
            'answer_id': answer.id
        })






class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_answer(self):
        try:
            return Answer.objects.get(
                id=self.kwargs['answer_id'],
                moderation_status='approved',
                question__moderation_status='approved'
            )
        except Answer.DoesNotExist:
            raise NotFound('Answer not found.')

    def get_queryset(self):
        answer = self.get_answer()

        return Comment.objects.filter(
            answer=answer,
            moderation_status='approved'
        ).select_related('author').order_by('created_at')

    def perform_create(self, serializer):
        answer = self.get_answer()

        serializer.save(
            answer=answer,
            author=self.request.user,
            moderation_status='pending'
        )
