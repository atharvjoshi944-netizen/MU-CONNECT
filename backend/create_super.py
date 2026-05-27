import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

username = 'muconnect_admin'
email = 'admin2@example.com'
password = 'adminpassword'

if not User.objects.filter(username=username).exists():
    User.objects.create_superuser(username, email, password)
    print(f"Superuser '{username}' created successfully with password '{password}'!")
else:
    # Reset password if it already exists
    u = User.objects.get(username=username)
    u.set_password(password)
    u.save()
    print(f"Password for '{username}' was reset to '{password}'.")
