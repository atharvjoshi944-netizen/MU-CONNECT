# Phase 2 Authentication - Quick Start Guide

## Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15 (or SQLite for local dev)
- Docker & Docker Compose (optional)

## Quick Setup

### Option 1: Local Development (Fast)

#### Backend Setup
```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run migrations (includes token_blacklist)
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Start dev server
python manage.py runserver
```

You should see:
```
Django version 4.2, using settings 'config.settings'
Starting development server at http://127.0.0.1:8000/
```

#### Frontend Setup
```bash
# In new terminal, navigate to frontend
cd frontend

# Install dependencies
npm install

# Start dev server
npm start
```

App should open at http://localhost:3000

---

### Option 2: Docker (Recommended)

```bash
# From project root
docker-compose up -d

# Run migrations in container
docker-compose exec backend python manage.py migrate

# Create superuser
docker-compose exec backend python manage.py createsuperuser
```

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Admin: http://localhost:8000/admin
- API Docs: http://localhost:8000/docs

---

## Testing Authentication

### Test 1: User Registration
```bash
curl -X POST http://localhost:8000/v1/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!",
    "password_confirm": "SecurePass123!"
  }'
```

Expected Response:
```json
{
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "first_name": "",
    "last_name": "",
    "full_name": "testuser",
    "is_verified": false,
    "date_joined": "2026-03-21T..."
  },
  "tokens": {
    "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
  },
  "message": "User registered successfully"
}
```

### Test 2: User Login
```bash
curl -X POST http://localhost:8000/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "SecurePass123!"
  }'
```

### Test 3: Get Current User (Protected)
```bash
curl -X GET http://localhost:8000/v1/auth/me/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Test 4: Refresh Token
```bash
curl -X POST http://localhost:8000/v1/auth/token/refresh/ \
  -H "Content-Type: application/json" \
  -d '{
    "refresh": "YOUR_REFRESH_TOKEN"
  }'
```

### Test 5: Logout
```bash
curl -X POST http://localhost:8000/v1/auth/logout/ \
  -H "Content-Type: application/json" \
  -d '{
    "refresh_token": "YOUR_REFRESH_TOKEN"
  }'
```

---

## Testing in Frontend UI

### 1. Test Registration
1. Go to http://localhost:3000/register
2. Fill in all fields:
   - Username: `testuser123`
   - Email: `test@example.com`
   - Password: `SecurePass123!`
   - Confirm: `SecurePass123!`
   - Bio: `I love coding`
   - Interests: `Python, React, Django`
3. Click "Create account"
4. Should redirect to home page with logged-in navbar

### 2. Test Login
1. Logout first (if logged in)
2. Go to http://localhost:3000/login
3. Enter credentials:
   - Username: `testuser123`
   - Password: `SecurePass123!`
4. Click "Sign in"
5. Should redirect to home page

### 3. Test Google OAuth
1. Go to http://localhost:3000/login
2. Click "Sign in with Google"
3. Sign in with your Google account
4. Should redirect to home page

### 4. Test Protected Routes
1. Logout
2. Try to access http://localhost:3000/messages
3. Should redirect to login page
4. Login and try again
5. Should show messages page

### 5. Test Token Expiration (Manual)
1. Login to get tokens
2. Open browser DevTools (F12) → Application → Local Storage
3. Find `authTokens` and manually edit to make access token invalid
4. Try to navigate or make an API request
5. Should automatically attempt token refresh
6. If refresh also fails, should redirect to login

---

## API Documentation

### Endpoints Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/v1/auth/register/` | No | Register new user |
| POST | `/v1/auth/login/` | No | Login with credentials |
| POST | `/v1/auth/logout/` | Yes | Logout and blacklist token |
| POST | `/v1/auth/token/refresh/` | No | Get new access token |
| GET | `/v1/auth/me/` | Yes | Get current user info |
| GET | `/v1/auth/profile/` | Yes | Get user profile |
| PATCH | `/v1/auth/profile/` | Yes | Update user profile |
| GET | `/v1/auth/profile/<username>/` | No | View public profile |
| POST | `/v1/auth/google/` | No | Google OAuth login |
| POST | `/v1/auth/github/` | No | GitHub OAuth login |

### Full API Docs
Visit http://localhost:8000/docs for interactive Swagger UI

---

## Troubleshooting

### Issue: "CORS error" when registering/login
**Solution**: Make sure backend is running and `CORS_ALLOWED_ORIGINS` includes `http://localhost:3000`

### Issue: "Module not found" errors in backend
**Solution**: Make sure all requirements are installed
```bash
pip install -r requirements.txt
```

### Issue: "Migration 0002 not applied" errors
**Solution**: Run migrations
```bash
python manage.py migrate
```

### Issue: "Google sign-in not working"
**Solution**: 
- Check REACT_APP_GOOGLE_CLIENT_ID in frontend/.env.local
- Google Client ID in backend settings must match frontend

### Issue: "Tokens not persisting after refresh"
**Solution**: Check browser localStorage is enabled and not cleared

### Issue: Protected route redirects to login even when logged in
**Solution**: 
- Check localStorage has `authTokens` entry
- Verify access token hasn't expired
- Check Authorization header is being sent (DevTools → Network)

---

## Next Steps After Testing

1. ✅ Verify all auth endpoints work
2. ✅ Test OAuth integration
3. ✅ Verify protected routes work
4. ✅ Check token refresh mechanism
5. **→ Start Phase 3: Q&A Core System**
   - Create questions and answers
   - Implement search and filtering
   - Add tagging system

---

## Environment Variables Checklist

### Backend (.env.local)
- [ ] `DEBUG=True` (change to False for production)
- [ ] `SECRET_KEY` set properly
- [ ] `DB_*` variables match your setup
- [ ] `CORS_ALLOWED_ORIGINS` includes frontend URL
- [ ] `GOOGLE_OAUTH_CLIENT_ID` set (for OAuth)

### Frontend (.env.local)
- [ ] `REACT_APP_API_URL=http://localhost:8000/v1`
- [ ] `REACT_APP_GOOGLE_CLIENT_ID` matches backend

---

## Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid credentials" | Wrong username/password | Check credentials are correct |
| "Token is invalid or expired" | Token expired | Refresh using refresh token |
| "No refresh token available" | Lost refresh token | Re-login |
| "User with this email already exists" | Email in use | Use different email |
| "This username is already taken" | Username in use | Choose different username |

---

## Performance Tips

1. **Token Storage**: Tokens stored in localStorage - clear old tokens if storage is full
2. **API Calls**: Automatic interceptor prevents duplicate refresh calls
3. **Development**: Use Redux DevTools browser extension for state management visibility
4. **Network**: Monitor network tab in DevTools to see all API calls

---

For more detailed documentation, see PHASE_2_IMPLEMENTATION.md
