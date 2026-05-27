import os
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from users.models import User
from questions.models import Question

users = list(User.objects.all().values('id', 'username', 'email')[:5])
questions = list(Question.objects.all().values('id', 'title')[:5])

data = {
    'total_users': User.objects.count(),
    'users': users,
    'total_questions': Question.objects.count(),
    'questions': questions
}
print(json.dumps(data, separators=(',', ':')))
