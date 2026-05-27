from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """
    Custom User model extending Django's AbstractUser
    """
    avatar = models.ImageField(upload_to='profiles/avatars/', null=True, blank=True)
    bio = models.TextField(blank=True, null=True, max_length=500)
    interests = models.CharField(
        max_length=500,
        blank=True,
        help_text="Comma-separated tags of interests (e.g., Python, Django, React)"
    )
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.username} - {self.email}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.username
