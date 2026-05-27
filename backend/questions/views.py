from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from .models import Question, Answer, Tag, Vote, Attachment, Comment
from .serializers import (
    QuestionListSerializer, 
    QuestionDetailSerializer, 
    AnswerSerializer, 
    TagSerializer,
    AttachmentSerializer,
    CommentSerializer
)

class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if hasattr(obj, 'author'):
            return obj.author == request.user
        if hasattr(obj, 'uploaded_by'):
            return obj.uploaded_by == request.user
        return False

class TagViewSet(viewsets.ModelViewSet):
    """ViewSet for Tag model"""
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'slug', 'description']
    ordering_fields = ['usage_count', 'name']
    ordering = ['-usage_count']

class QuestionViewSet(viewsets.ModelViewSet):
    """ViewSet for Question model"""
    queryset = Question.objects.all().prefetch_related('tags', 'author')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['tags__slug', 'author__username', 'author']
    search_fields = ['title', 'content', 'tags__name']
    ordering_fields = ['created_at', 'view_count']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return QuestionDetailSerializer
        return QuestionListSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Increment view count only if specifically requested or tracking is implemented differently
        # We avoid auto-incrementing here because frontend polling (fetchQuestion) on actions like Vote/Edit causes artificial inflation.
        # instance.view_count += 1
        # instance.save(update_fields=['view_count'])
        
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def vote(self, request, pk=None):
        question = self.get_object()
        vote_type = request.data.get('vote_type')
        
        if vote_type not in ['upvote', 'downvote']:
            return Response({'error': 'Invalid vote type'}, status=status.HTTP_400_BAD_REQUEST)
            
        vote, created = Vote.objects.get_or_create(
            voter=request.user,
            content_type='question',
            object_id=question.id,
            defaults={'vote_type': vote_type}
        )
        
        if not created:
            if vote.vote_type == vote_type:
                # Toggle vote off if same
                vote.delete()
                return Response({'status': 'vote removed'})
            else:
                vote.vote_type = vote_type
                vote.save()
                
        return Response({'status': 'vote recorded'})

class AnswerViewSet(viewsets.ModelViewSet):
    """ViewSet for Answer model"""
    queryset = Answer.objects.all().prefetch_related('author')
    serializer_class = AnswerSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['question', 'author__username', 'author']
    ordering_fields = ['created_at', 'is_best_answer']
    ordering = ['-is_best_answer', '-created_at']

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def vote(self, request, pk=None):
        answer = self.get_object()
        vote_type = request.data.get('vote_type')
        
        if vote_type not in ['upvote', 'downvote']:
            return Response({'error': 'Invalid vote type'}, status=status.HTTP_400_BAD_REQUEST)
            
        vote, created = Vote.objects.get_or_create(
            voter=request.user,
            content_type='answer',
            object_id=answer.id,
            defaults={'vote_type': vote_type}
        )
        
        if not created:
            if vote.vote_type == vote_type:
                vote.delete()
                return Response({'status': 'vote removed'})
            else:
                vote.vote_type = vote_type
                vote.save()
                
        return Response({'status': 'vote recorded'})

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def accept(self, request, pk=None):
        answer = self.get_object()
        question = answer.question
        
        # Only question author can accept an answer
        if question.author != request.user:
            return Response(
                {'error': 'Only the question author can accept an answer'}, 
                status=status.HTTP_403_FORBIDDEN
            )
            
        # Reset other answers and set this one
        question.answers.update(is_best_answer=False)
        answer.is_best_answer = True
        answer.save()
        
        return Response({'status': 'answer accepted'})

class AttachmentViewSet(viewsets.ModelViewSet):
    """ViewSet for Attachment model"""
    queryset = Attachment.objects.all()
    serializer_class = AttachmentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

class CommentViewSet(viewsets.ModelViewSet):
    """ViewSet for Comment model"""
    queryset = Comment.objects.all().prefetch_related('author')
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['answer', 'author__username']
    ordering_fields = ['created_at']
    ordering = ['created_at']

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
