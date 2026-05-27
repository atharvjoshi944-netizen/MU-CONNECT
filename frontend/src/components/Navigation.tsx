import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from './Logo';

const Navigation: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.avatar_url]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className={`sticky top-0 left-0 right-0 z-50 transition-all duration-500 bg-slate-950/90 backdrop-blur-xl border-b border-white/5 ${scrolled ? 'py-1 sm:py-2' : 'py-2 sm:py-4'}`}>
      <nav className={`w-full mx-auto transition-all duration-500 ease-out ${scrolled ? 'max-w-6xl px-4 sm:px-8' : 'max-w-[95%] px-4 sm:px-10'}`}>
        <div className="flex justify-between items-center py-0.5">
          
          {/* Logo */}
          <Link to="/" className="flex items-center hover:scale-105 transition-transform duration-300 origin-left scale-110">
            <Logo />
          </Link>

          {/* Nav Links & Auth */}
          <div className="flex items-center gap-4 sm:gap-8">
            <div className="hidden lg:flex items-center gap-10 mr-4">
              <Link 
                to="/" 
                className={`transition-all font-bold text-base tracking-wide relative group ${location.pathname === '/' ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Home
                <span className={`absolute -bottom-1 left-0 w-full h-0.5 bg-indigo-400 rounded-full transform origin-left transition-transform duration-300 ${location.pathname === '/' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}></span>
              </Link>
              <Link 
                to="/questions" 
                className={`transition-all font-bold text-base tracking-wide relative group ${isActive('/questions') ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Questions
                <span className={`absolute -bottom-1 left-0 w-full h-0.5 bg-indigo-400 rounded-full transform origin-left transition-transform duration-300 ${isActive('/questions') ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}></span>
              </Link>
              <Link 
                to="/messages" 
                className={`transition-all font-bold text-base tracking-wide relative group ${isActive('/messages') ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
              >
                Messages
                <span className={`absolute -bottom-1 left-0 w-full h-0.5 bg-indigo-400 rounded-full transform origin-left transition-transform duration-300 ${isActive('/messages') ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}></span>
              </Link>
            </div>

            <div className="h-6 w-px bg-white/10 hidden lg:block"></div>

            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                <Link to="/profile" className="flex items-center gap-3 text-white hover:text-indigo-400 transition-colors font-bold text-base group bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10 shadow-sm hover:shadow">
                  {user?.avatar_url && !imgError ? (
                    <img
                      src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:8000${user.avatar_url}`}
                      alt={user.username}
                      className="w-9 h-9 rounded-full object-cover shadow-sm transition-all"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-extrabold shadow-sm border border-indigo-500/30">
                      {user?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <span className="hidden sm:inline-block tracking-tight pr-1">{user?.username}</span>
                </Link>
                <button
                  onClick={logout}
                  className="text-slate-400 hover:text-rose-400 transition-colors bg-white/5 hover:bg-rose-500/10 p-2.5 rounded-full border border-white/10 hover:border-rose-500/30 shadow-sm"
                  title="Logout"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                </button>
              </div>
            ) : (
              <div className="flex gap-4 items-center">
                <Link
                  to="/login"
                  className="text-slate-300 hover:text-indigo-400 transition-colors font-extrabold text-base px-5 py-2 hover:bg-white/5 rounded-full"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white transition-all font-extrabold text-base px-8 py-3 rounded-full shadow-[0_4px_14px_0_rgba(99,102,241,0.3)] hover:shadow-[0_6px_20px_rgba(99,102,241,0.5)] hover:-translate-y-0.5"
                >
                  Join Elite
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
};

export default Navigation;
