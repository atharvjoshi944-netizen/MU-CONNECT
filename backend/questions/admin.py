from django.contrib import admin
from questions.models import Question, Answer, Tag, Vote, Attachment

@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'usage_count', 'created_at')
    prepopulated_fields = {'slug': ('name',)}

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('title', 'author', 'view_count', 'created_at')
    list_filter = ('created_at', 'author')
    search_fields = ('title', 'content', 'author__username')

@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ('question', 'author', 'is_best_answer', 'created_at')
    list_filter = ('is_best_answer', 'created_at')
    search_fields = ('content', 'author__username')

@admin.register(Vote)
class VoteAdmin(admin.ModelAdmin):
    list_display = ('voter', 'content_type', 'vote_type', 'created_at')
    list_filter = ('content_type', 'vote_type', 'created_at')

@admin.register(Attachment)
class AttachmentAdmin(admin.ModelAdmin):
    list_display = ('file', 'uploaded_by', 'created_at')
    list_filter = ('created_at',)
