import os
from pathlib import Path
from dotenv import load_dotenv

# Check paths
BASE_DIR = Path(__file__).resolve().parent.parent
print('Current file:', __file__)
print('BASE_DIR:', BASE_DIR)
print('Env file path:', BASE_DIR / '.env.local')
print('Env file exists:', (BASE_DIR / '.env.local').exists())

# Load the env file
load_dotenv(BASE_DIR / '.env.local')

print('GOOGLE_OAUTH_CLIENT_ID:', os.getenv('GOOGLE_OAUTH_CLIENT_ID'))
print('GOOGLE_OAUTH_CLIENT_SECRET:', os.getenv('GOOGLE_OAUTH_CLIENT_SECRET'))