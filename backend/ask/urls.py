
from django.urls import path
from .views import QuestionListCreateView, AnswerListCreateView, AcceptAnswerView, CommentListCreateView

urlpatterns = [
    path(
        'questions/',
        QuestionListCreateView.as_view(),
        name='question-list-create'
    ),
    path(
        'questions/<int:question_id>/answers/',
        AnswerListCreateView.as_view(),
        name='answer-list-create'
    ),
    path(
    'answers/<int:answer_id>/accept/',
    AcceptAnswerView.as_view(),
    name='accept-answer'
    ),
    path(
    'answers/<int:answer_id>/comments/',
    CommentListCreateView.as_view(),
    name='comment-list-create'
),
]
