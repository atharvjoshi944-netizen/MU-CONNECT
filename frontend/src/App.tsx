import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './contexts/AuthContext';
import Navigation from './components/Navigation';
import Home from './pages/Home';
import Questions from './pages/Questions';
import QuestionDetail from './pages/QuestionDetail';
import CreateQuestion from './pages/CreateQuestion';
import EditQuestion from './pages/EditQuestion';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import GoogleCallback from './pages/GoogleCallback';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { ChatProvider } from './contexts/ChatContext';
import { CallProvider } from './contexts/CallContext';
import CallOverlay from './components/CallOverlay';

const AppContent: React.FC = () => {
  const location = useLocation();
  const isMessages = location.pathname.startsWith('/messages');

  return (
    <div className={`${isMessages ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'} flex flex-col bg-slate-950 text-slate-200 transition-all duration-300`}>
      <Navigation />
      <main className={`flex-1 relative ${isMessages ? 'overflow-hidden min-h-0' : ''}`}>
        <Routes>
          {/* Full-bleed / Revamped Pages */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<ProtectedRoute requireAuth={false}><Login /></ProtectedRoute>} />
          <Route path="/register" element={<ProtectedRoute requireAuth={false}><Register /></ProtectedRoute>} />
          <Route path="/questions" element={<Questions />} />
          <Route path="/questions/:id" element={<QuestionDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/auth/google/callback" element={<GoogleCallback />} />
          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
          <Route path="/questions/ask" element={<ProtectedRoute><CreateQuestion /></ProtectedRoute>} />
          <Route path="/questions/:id/edit" element={<ProtectedRoute><EditQuestion /></ProtectedRoute>} />
        </Routes>
        <CallOverlay />
      </main>
    </div>
  );
};

function App() {
  const googleClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

  const renderAppContent = () => (
    <Router>
      <AppContent />
    </Router>
  );

  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>
      <AuthProvider>
        <ChatProvider>
          <CallProvider>
            {renderAppContent()}
          </CallProvider>
        </ChatProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  ) : (
    <AuthProvider>
      <ChatProvider>
        <CallProvider>
          {renderAppContent()}
        </CallProvider>
      </ChatProvider>
    </AuthProvider>
  );
}

export default App;
