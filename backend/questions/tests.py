from rest_framework.test import APITestCase
from rest_framework import status
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import Question, Tag, Answer

User = get_user_model()

class QAAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser', 
            password='testpassword123',
            email='test@example.com'
        )
        self.tag = Tag.objects.create(name='python', slug='python')
        
    def authenticate(self):
        # We assume standard JWT auth from simplejwt is used
        response = self.client.post('/v1/auth/login/', {
            'username': 'testuser',
            'password': 'testpassword123'
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + response.data['tokens']['access'])

    def test_create_question(self):
        self.authenticate()
        response = self.client.post('/v1/questions/questions/', {
            'title': 'How to reverse a list in Python?',
            'content': 'I tried using reverse() but it returns None.',
            'tag_ids': [self.tag.id]
        }, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Question.objects.count(), 1)
        self.assertEqual(Question.objects.get().title, 'How to reverse a list in Python?')

    def test_list_questions(self):
        Question.objects.create(
            title='Sample Question', 
            content='Sample content', 
            author=self.user
        )
        response = self.client.get('/v1/questions/questions/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 1)

    def test_create_answer(self):
        self.authenticate()
        question = Question.objects.create(
            title='Sample Question', 
            content='Sample content', 
            author=self.user
        )
        response = self.client.post('/v1/questions/answers/', {
            'content': 'This is an answer',
            'question': question.id
        }, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Answer.objects.count(), 1)

    def test_upload_attachment(self):
        self.authenticate()
        file_content = b"This is a dummy file content"
        dummy_file = SimpleUploadedFile(
            "test_file.txt",
            file_content,
            content_type="text/plain"
        )
        
        response = self.client.post('/v1/questions/attachments/', {
            'file': dummy_file
        }, format='multipart')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['file_name'], 'test_file.txt')
