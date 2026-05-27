# MuConnect - Project Report

## 1. Introduction
MuConnect is a modern, feature-rich web application designed as a student Q&A discussion platform. Its primary goal is to enable students to connect, share knowledge, ask questions, and receive help from their peers. The platform goes beyond simple forums by integrating a real-time messaging system, giving users a seamless communication experience reminiscent of popular chat applications, and a Quora-style voting system to accurately gauge the usefulness of questions and answers.

## 2. Technology Stack
The application is built on a robust, scalable modern web stack:

### 2.1 Backend Architecture
* **Framework**: Django 4.2 + Django REST Framework (DRF)
* **Real-time Engine**: Django Channels with WebSockets for real-time messaging and notifications
* **Authentication**: Token-based Authentication via JWT (JSON Web Tokens) supplemented by `django-allauth` for OAuth 2.0 (Google/GitHub integration)
* **Database**: Hybrid approach utilizing relational stores along with WebSocket consumers for chat presence and message persistence.
* **API Documentation**: drf-spectacular (OpenAPI/Swagger output)

### 2.2 Frontend Architecture
* **Core Library**: React 18 built with TypeScript for strict type-checking and code maintainability
* **Routing**: React Router v6
* **Styling**: Tailwind CSS for responsive, utility-first UI design
* **State Management**: React Context API with custom hooks for authentication and application state
* **Networking**: Axios instance with centralized interceptors for automatic token refresh and request transformations
* **Real-time Clients**: Native WebSockets for full-duplex communication with Django Channels

### 2.3 DevOps & Deployment
* **Containerization**: Fully Dockerized environment using `docker-compose` to orchestrate backend, frontend, and caching services
* **Environment**: Configured via secure environment variables (`.env.local`)

---

## 3. Core Features & Implementation Details

### 3.1 Advanced Authentication & Security
The platform uses a secure, industry-standard authentication flow:
* **JWT Tokens**: Short-lived access tokens (24h) and secure refresh tokens (7 days).
* **Token Blacklisting**: Ensures tokens cannot be reused once a user logs out.
* **OAuth 2.0 Integration**: Users can bypass standard registration by logging in seamlessly with Google or GitHub accounts.
* **Protection Middleware**: Protected frontend routes dynamically redirect unauthenticated users while the backend intercepts unauthorized API calls through DRF permission classes.

### 3.2 Interactive Q&A System
At the heart of MuConnect is the QA framework:
* **Rich Topics**: Users can post questions with detailed descriptions, tags, and file attachments.
* **Community Driven**: Answers support a Quora-style Upvote/Downvote voting mechanism to bubble up the best solutions.
* **CRUD Operations**: Dedicated interfaces for Creating, Editing, and Viewing detailed question threads.

### 3.3 Real-Time Messaging Engine (WhatsApp-Style)
The application includes a deeply integrated messaging service:
* **WebSocket Integration**: Fully real-time presence tracking, allowing users to see online/offline status and typing indicators.
* **Advanced Chat Features**: Supports threading/replies, message reactions (emojis), and the ability to unsend (soft-delete) messages.
* **Self-Messaging**: Users can message themselves to save notes or links instantly.

### 3.4 User Profiles
* **Extended Profile Data**: Custom user models that keep track of bios, interests, verification status, and avatars.
* **File Uploads**: Users can upload attachment media via standardized Axios networking endpoints cleanly serving the backend `media/` directories.

---

## 4. System Architecture Workflow

### 4.1 Frontend Flow
1. **Entry Point**: The user accesses the React app, which attempts to rehydrate the `AuthContext` using `localStorage`.
2. **Interceptors**: On every outgoing API request, an Axios interceptor attaches the JWT token. If a `401 Unauthorized` occurs, the app automatically pauses the request, attempts a token refresh, and retries the original request.
3. **WebSockets**: Upon authentication, a persistent WebSocket connection is established to standard endpoints like `ws://localhost:8000/ws/messages/` to listen for new messages or online presences.

### 4.2 Backend Flow
1. **Request Intake**: Incoming HTTP requests hit Django's URL router and are passed into viewsets or API views.
2. **Validation**: Requests pass through DRF serializers which ensure safe, sanitized data access and structural integrity.
3. **Data Operations**: Clean data is written to models, while complex tasks (like aggregating vote counts using `SerializerMethodField`) are handled implicitly.
4. **WebSocket Intake**: Asynchronous consumers in Django Channels receive Socket messages, process chat logic, and broadcast events to specific listener groups.

---

## 5. Development Milestones Reached
* **Phase 1 (Infrastructure)**: Docker configuration, initial Django setups, model foundations.
* **Phase 2 (Auth)**: Custom users, JWT mechanisms, Google OAuth, Token Blacklisting.
* **Phase 3 (Core Q&A)**: API building for Questions, Votes, serializers, frontend routing, and forms.
* **Phase 4 (Messaging)**: Integrating WebSockets, complex state management, soft-deletes, presence APIs, and auto-scrolling interfaces.

## 6. Conclusion
The MuConnect platform represents a full-stack, scalable application that bridges the gap between academic forum discussions and modern instant messaging. By implementing complex real-time websockets alongside standard RESTful APIs and modern security standards via JWT and OAuth, it offers an environment highly conducive to student collaboration and information exchange.
