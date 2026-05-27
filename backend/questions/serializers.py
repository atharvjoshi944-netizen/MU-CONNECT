from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils.text import slugify
from .models import Question, Answer, Tag, Vote, Attachment, Comment

User = get_user_model()

class AuthorSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'full_name', 'avatar']
        read_only_fields = ['id', 'username', 'first_name', 'last_name', 'full_name', 'avatar']

class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug', 'description', 'usage_count', 'created_at']
        read_only_fields = ['slug', 'usage_count', 'created_at']

    def validate_name(self, value):
        slug = slugify(value)
        if Tag.objects.filter(slug=slug).exists() and self.instance is None:
            raise serializers.ValidationError("Tag with this name already exists.")
        return value
        
    def create(self, validated_data):
        validated_data['slug'] = slugify(validated_data['name'])
        return super().create(validated_data)

class AttachmentSerializer(serializers.ModelSerializer):
    file_name = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    
    class Meta:
        model = Attachment
        fields = ['id', 'file', 'file_name', 'file_size', 'question', 'answer', 'uploaded_by', 'created_at']
        read_only_fields = ['uploaded_by', 'created_at']

    def get_file_name(self, obj):
        import os
        return os.path.basename(obj.file.name)

    def get_file_size(self, obj):
        try:
            return obj.file.size
        except Exception:
            return 0

class CommentSerializer(serializers.ModelSerializer):
    author = AuthorSerializer(read_only=True)
    parent = serializers.PrimaryKeyRelatedField(queryset=Comment.objects.all(), required=False, allow_null=True)

    class Meta:
        model = Comment
        fields = ['id', 'content', 'author', 'answer', 'parent', 'created_at', 'updated_at']
        read_only_fields = ['author', 'created_at', 'updated_at']

class AnswerSerializer(serializers.ModelSerializer):
    author = AuthorSerializer(read_only=True)
    vote_score = serializers.SerializerMethodField()
    upvote_count = serializers.SerializerMethodField()
    downvote_count = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()
    attachments = AttachmentSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)

    class Meta:
        model = Answer
        fields = ['id', 'content', 'author', 'question', 'is_best_answer', 
                  'vote_score', 'upvote_count', 'downvote_count', 'user_vote', 'attachments', 'comments', 'created_at', 'updated_at']
        read_only_fields = ['author', 'is_best_answer', 'vote_score', 'upvote_count', 'downvote_count', 'user_vote', 'created_at', 'updated_at']

    def get_vote_score(self, obj):
        return obj.vote_score

    def get_upvote_count(self, obj):
        return obj.upvote_count

    def get_downvote_count(self, obj):
        return obj.downvote_count

    def get_user_vote(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                vote = Vote.objects.get(
                    voter=request.user, 
                    content_type='answer', 
                    object_id=obj.id
                )
                return vote.vote_type
            except Vote.DoesNotExist:
                return None
        return None

class QuestionListSerializer(serializers.ModelSerializer):
    author = AuthorSerializer(read_only=True)
    content = serializers.CharField(required=False, allow_blank=True)
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        many=True, write_only=True, queryset=Tag.objects.all(), source='tags', required=False
    )
    answer_count = serializers.ReadOnlyField()
    vote_score = serializers.SerializerMethodField()
    upvote_count = serializers.SerializerMethodField()
    downvote_count = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ['id', 'title', 'content', 'author', 'tags', 'tag_ids', 
                  'view_count', 'answer_count', 'vote_score', 'upvote_count', 'downvote_count', 'user_vote',
                  'created_at', 'updated_at']
        read_only_fields = ['author', 'view_count', 'answer_count', 'vote_score', 'upvote_count', 'downvote_count', 'user_vote', 'created_at', 'updated_at']

    def get_vote_score(self, obj):
        return obj.vote_score

    def get_upvote_count(self, obj):
        return obj.upvote_count

    def get_downvote_count(self, obj):
        return obj.downvote_count

    def get_user_vote(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                vote = Vote.objects.get(
                    voter=request.user, 
                    content_type='question', 
                    object_id=obj.id
                )
                return vote.vote_type
            except Vote.DoesNotExist:
                return None
        return None

    def create(self, validated_data):
        tags = validated_data.pop('tags', [])
        question = super().create(validated_data)
        question.tags.set(tags)
        for tag in tags:
            tag.usage_count += 1
            tag.save()
        return question

class QuestionDetailSerializer(QuestionListSerializer):
    answers = AnswerSerializer(many=True, read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)

    class Meta(QuestionListSerializer.Meta):
        fields = QuestionListSerializer.Meta.fields + ['answers', 'attachments']
