from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator

User = get_user_model()


class Tag(models.Model):
    """Tags for categorizing questions"""
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    usage_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Tag'
        verbose_name_plural = 'Tags'
        ordering = ['-usage_count']

    def __str__(self):
        return self.name


class Question(models.Model):
    """Question model for Q&A system"""
    title = models.CharField(max_length=300)
    content = models.TextField(blank=True)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='questions')
    tags = models.ManyToManyField(Tag, related_name='questions')
    view_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Question'
        verbose_name_plural = 'Questions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['author']),
        ]

    def __str__(self):
        return self.title

    @property
    def answer_count(self):
        return self.answers.count()

    @property
    def vote_score(self):
        """Calculate total vote score for this question"""
        from .models import Vote
        upvotes = Vote.objects.filter(content_type='question', object_id=self.id, vote_type='upvote').count()
        downvotes = Vote.objects.filter(content_type='question', object_id=self.id, vote_type='downvote').count()
        return upvotes - downvotes

    @property
    def upvote_count(self):
        from .models import Vote
        return Vote.objects.filter(content_type='question', object_id=self.id, vote_type='upvote').count()

    @property
    def downvote_count(self):
        from .models import Vote
        return Vote.objects.filter(content_type='question', object_id=self.id, vote_type='downvote').count()


class Answer(models.Model):
    """Answer model for Q&A system"""
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='answers')
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='answers')
    is_best_answer = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Answer'
        verbose_name_plural = 'Answers'
        ordering = ['-is_best_answer', '-created_at']
        indexes = [
            models.Index(fields=['question']),
            models.Index(fields=['author']),
        ]

    def __str__(self):
        return f"Answer to {self.question.title} by {self.author.username}"

    @property
    def vote_score(self):
        """Calculate total vote score for this answer"""
        from .models import Vote
        upvotes = Vote.objects.filter(content_type='answer', object_id=self.id, vote_type='upvote').count()
        downvotes = Vote.objects.filter(content_type='answer', object_id=self.id, vote_type='downvote').count()
        return upvotes - downvotes

    @property
    def upvote_count(self):
        from .models import Vote
        return Vote.objects.filter(content_type='answer', object_id=self.id, vote_type='upvote').count()

    @property
    def downvote_count(self):
        from .models import Vote
        return Vote.objects.filter(content_type='answer', object_id=self.id, vote_type='downvote').count()


class Vote(models.Model):
    """Vote model for questions and answers"""
    VOTE_CHOICES = [
        ('upvote', 'Upvote'),
        ('downvote', 'Downvote'),
    ]
    
    voter = models.ForeignKey(User, on_delete=models.CASCADE)
    content_type = models.CharField(
        max_length=20,
        choices=[('question', 'Question'), ('answer', 'Answer')]
    )
    object_id = models.IntegerField()
    vote_type = models.CharField(max_length=10, choices=VOTE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Vote'
        verbose_name_plural = 'Votes'
        unique_together = ['voter', 'content_type', 'object_id']
        indexes = [
            models.Index(fields=['content_type', 'object_id']),
        ]

    def __str__(self):
        return f"{self.voter.username} - {self.vote_type} on {self.content_type}"


class Attachment(models.Model):
    """File attachment for questions and answers"""
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='attachments',
        null=True,
        blank=True
    )
    answer = models.ForeignKey(
        Answer,
        on_delete=models.CASCADE,
        related_name='attachments',
        null=True,
        blank=True
    )
    file = models.FileField(upload_to='attachments/')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Attachment'
        verbose_name_plural = 'Attachments'

    def __str__(self):
        return f"Attachment: {self.file.name}"


class Comment(models.Model):
    """Comment model for Q&A system"""
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    answer = models.ForeignKey(Answer, on_delete=models.CASCADE, related_name='comments')
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='replies')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Comment'
        verbose_name_plural = 'Comments'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['answer']),
            models.Index(fields=['author']),
        ]

    def __str__(self):
        return f"Comment by {self.author.username} on Answer {self.answer.id}"
