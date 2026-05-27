# 🚀 MuConnect — Student Q&A and Real-Time Discussion Platform

MuConnect is a modern, feature-rich web application designed as a student Q&A discussion platform. It enables students to connect, share knowledge, ask questions, and receive help from their peers. The platform bridges the gap between traditional academic forum boards (like StackOverflow or Quora) and modern communication apps by integrating a WhatsApp-style real-time messaging system (using Django Channels + WebSockets) and a Quora-style upvote/downvote system.

---

## 🛠️ Technology Stack & Tools Used

### Frontend
* **Core Library**: React 18 with TypeScript (Strict type-checking)
* **Routing**: React Router v6
* **Styling**: Tailwind CSS (Utility-first, responsive grid systems, dark mode aesthetic)
* **HTTP Client**: Axios (Centralized instance with custom request/response interceptors for automatic JWT token refresh)
* **Real-time Engine**: Native WebSockets for full-duplex communication

### Backend
* **Web Framework**: Django 4.2 & Django REST Framework (DRF)
* **Asynchronous Server**: Daphne (ASGI server)
* **Real-time Framework**: Django Channels with WebSockets for chat, typing indicators, and presence tracking
* **Authentication**: 
  * JSON Web Tokens (JWT) via `django-rest-framework-simplejwt`
  * Social OAuth 2.0 (Google & GitHub login integration) via `django-allauth`
* **API Documentation**: OpenAPI 3.0 specs generated via `drf-spectacular` (accessible through Swagger UI and ReDoc)

### Databases & Cache
* **Relational Database**: PostgreSQL (for users, profiles, questions, answers, tags, and voting data)
* **Local Development Database**: SQLite (for quick, lightweight setup)
* **Real-Time Data Broker**: Redis 7 (caching, channel layers, and user presence tracking)

### DevOps & Development Tools
* **Containerization**: Docker & Docker Compose
* **Package Managers**: npm (Frontend) & pip (Backend)
* **Testing Suite**: Pytest (Backend) & Jest (Frontend)

---

## ✨ Features & Functionalities Implemented

### 1. 🔒 Advanced Authentication & Security
* **JWT Token System**: Short-lived access tokens (24h) and long-lived refresh tokens (7 days) stored securely.
* **Token Blacklisting**: Revokes refresh tokens upon user logout to prevent session replay attacks.
* **OAuth 2.0 Integration**: Password-less, one-click sign-in via Google or GitHub accounts.
* **Protected Routes**: Custom frontend route wrappers redirect unauthenticated users, while Django REST Framework permission classes protect REST/WebSocket endpoints.

### 2. 💬 WhatsApp-Style Real-Time Messaging
* **Persistent WebSockets**: Instant message delivery and presence tracking (displays online/offline status in real-time).
* **Interactive Chat Controls**: Supports message threading, typing indicators, emoji reactions, and a soft-delete ("unsend") function.
* **Self-Messaging**: Dedicated personal thread for students to save private notes, snippets, or study links.

### 3. ❓ Collaborative Q&A Engine
* **Thread Creation**: Rich markdown descriptions, categories, relevant tags, and image/file attachments.
* **Community Rating**: Upvote/downvote system for questions and answers to bubble up the best solutions.
* **Tagging System**: Fast search and navigation across categories and tags.

### 4. 👤 Extended User Profiles
* **Academic Verification**: User profile details including verification badges, biography, and academic interests.
* **File Uploads**: Avatars and attachments uploaded securely and served from the media directories.

---

## 📂 Project Structure

```text
muconnect/
├── backend/              # Django REST API (Python)
│   ├── config/           # Django settings, ASGI/WSGI, and main URL routing
│   ├── users/            # Custom User model, registration, profiles, and auth
│   ├── questions/        # Q&A system, answers, tags, and votes
│   ├── messaging/        # Real-time WebSocket consumers, chat models, and logic
│   ├── api/              # API endpoints aggregation
│   ├── db.sqlite3        # Local SQLite database (for quick setup)
│   ├── requirements.txt  # Python requirements
│   └── Dockerfile        # Backend container config
│
├── frontend/            # React Client (TypeScript)
│   ├── public/          # Static assets and index.html
│   ├── src/
│   │   ├── components/  # Reusable UI components (auth, navigation, calls)
│   │   ├── pages/       # Page views (Home, Questions, Messages, Profile)
│   │   ├── contexts/    # Auth, Chat, and Call global state providers
│   │   ├── services/    # Axios API endpoints setup and WebSocket clients
│   │   ├── hooks/       # Custom React hooks (useAuth, useRequireAuth)
│   │   ├── App.tsx      # Main application router
│   │   └── index.css    # Global Tailwind styles
│   └── package.json     # Node.js dependencies
│
├── docker-compose.yml   # Multi-container orchestration (Django, PostgreSQL, Redis, React)
└── README.md           # This documentation
```

---

## 🚀 Installation & Execution Steps

### Prerequisites
* **Python 3.11+** installed locally.
* **Node.js 18+** & **npm** installed locally.
* **Docker & Docker Compose** (Optional, for containerized execution).

---

### Method A: Docker Setup (Quickest)

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd muconnect
   ```

2. **Configure Environment Variables:**
   Create `.env.local` files for both projects using the examples:
   ```bash
   cp backend/.env.example backend/.env.local
   cp frontend/.env.example frontend/.env.local
   ```

3. **Spin up the services:**
   This starts the backend, frontend, PostgreSQL, and Redis containers:
   ```bash
   docker-compose up --build -d
   ```

4. **Apply Migrations and Seed Database:**
   ```bash
   docker-compose exec backend python manage.py migrate
   ```

5. **Create an Admin Account:**
   ```bash
   docker-compose exec backend python manage.py createsuperuser
   ```

6. **Access App:**
   * Frontend Client: `http://localhost:3000`
   * Backend REST API: `http://localhost:8000`
   * Swagger Documentation: `http://localhost:8000/api/docs`

---

### Method B: Manual Local Setup (Without Docker)

#### 1. Running the Backend Server
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment variables template and configure it (defaults to SQLite):
   ```bash
   cp .env.example .env.local
   ```
5. Apply database migrations:
   ```bash
   python manage.py migrate
   ```
6. Start the Daphne/Django development server:
   ```bash
   python manage.py runserver
   ```
   *The backend will now be running on `http://127.0.0.1:8000/`*

#### 2. Running the Frontend Client
1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Copy the environment variables:
   ```bash
   cp .env.example .env.local
   ```
4. Run the React application:
   ```bash
   npm start
   ```
   *The React development server will automatically launch on `http://localhost:3000/`*

---

## 👥 Team Members

| Name | Roll Number / Student ID |
| :--- | :--- |
| **Ashwini Das Anchal** | EN23CS301215 |
| **Atharv Joshi** | EN23CS301218 |
| **Atishay Jain** | EN23CS301229 |

---

## 📸 Project Screenshots & Output

Below are the screenshots displaying the core features, pages, and real-time outputs of the MuConnect platform. 

### 1. Home Page
*The dashboard welcoming students, featuring popular tags, recent questions, and stats.*
![Home Page](screenshots/home.png)

### 2. User Authentication
*Secure interfaces for logging in and signing up. Supports social sign-in with Google and GitHub.*

#### Login Page
![Login Page](screenshots/login.png)

#### Registration Flow (Top & Bottom)
<p align="center">
  <img src="screenshots/register.png" width="48%" alt="Register Page - Top" />
  <img src="screenshots/register_bottom.png" width="48%" alt="Register Page - Bottom" />
</p>

### 3. Discussion Forums (Q&A System)
*Students can post educational questions, write answers, and upvote/downvote helpful responses.*
![Discussion Forum](screenshots/questions.png)

### 4. Real-Time Chat (WhatsApp-Style)
*Real-time direct messaging between peers, showing status tracking, message reactions, and typing indicators.*
![Real-Time Messaging](screenshots/messages.png)

### 5. Student Profile & Customization
*Detailed profiles containing user bio, interest tags, and contribution stats, along with profile editing capability.*
<p align="center">
  <img src="screenshots/profile.png" width="48%" alt="Student Profile View" />
  <img src="screenshots/profile_edit.png" width="48%" alt="Edit Profile Page" />
</p>


