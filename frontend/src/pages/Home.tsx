import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

const Home: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Hero Section */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
        {/* Abstract Premium Background */}
        <div className="absolute inset-0 bg-slate-950 pointer-events-none">
          <img 
            src="/images/hero_bg.png" 
            alt="Abstract AI Hero Background" 
            className="w-full h-full object-cover opacity-60 scale-105 mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/40 via-transparent to-slate-950"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)]"></div>
        </div>

        <div className="w-full relative z-10 text-center pt-32 pb-24 px-4 sm:px-8 xl:px-16 flex flex-col items-center justify-center">
            
            <div className="inline-flex items-center gap-3 px-6 py-2.5 rounded-full bg-white/5 backdrop-blur-2xl border border-white/20 mb-10 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
              <div className="brightness-0 invert opacity-90 scale-90">
                <Logo />
              </div>
              <span className="text-white/90 border-l border-white/30 pl-3 font-bold tracking-wide text-sm sm:text-base">Premium Platform</span>
            </div>
            
            <h1 className="text-6xl md:text-[6rem] xl:text-[8.5rem] font-extrabold mb-8 leading-[1.05] text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-100 to-slate-300 tracking-tight drop-shadow-2xl">
              Learn, Connect & <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400 drop-shadow-[0_0_40px_rgba(168,85,247,0.3)]">Grow Together</span>
            </h1>
            
            <p className="text-xl md:text-3xl mb-16 text-slate-300/90 leading-relaxed max-w-5xl mx-auto font-medium drop-shadow-lg">
              The exclusive premium platform for students. Share knowledge, collaborate, and get help from brilliance worldwide.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center w-full sm:w-auto">
              {isAuthenticated ? (
                <>
                  <Link to="/questions" className="btn-cta text-xl w-full sm:w-auto px-14 py-5 shadow-[0_0_40px_rgba(79,70,229,0.4)] hover:shadow-[0_0_60px_rgba(79,70,229,0.6)]">
                    Explore Q&A
                  </Link>
                  <Link to="/messages" className="text-white bg-white/10 backdrop-blur-lg border border-white/20 hover:bg-white/20 rounded-full font-bold text-xl w-full sm:w-auto px-14 py-5 transition-all hover:scale-105 shadow-xl">
                    Messages
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn-cta text-xl w-full sm:w-auto px-14 py-5 shadow-[0_0_40px_rgba(79,70,229,0.4)] hover:shadow-[0_0_60px_rgba(79,70,229,0.6)]">
                    Join the Elite
                  </Link>
                  <Link to="/login" className="text-white bg-white/10 backdrop-blur-lg border border-white/20 hover:bg-white/20 rounded-full font-bold text-xl w-full sm:w-auto px-14 py-5 transition-all hover:scale-105 shadow-xl">
                    Sign In
                  </Link>
                </>
              )}
            </div>

        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 md:py-32 relative z-20 px-4 sm:px-8 xl:px-16">
        <div className="max-w-[90%] 2xl:max-w-[85%] mx-auto">
          <div className="text-center mb-20 text-balance">
            <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
              Why Choose MuConnect?
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto font-medium">
              Join thousands of students who are already connecting, learning, and growing together in a premium environment.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 px-4 sm:px-0">
            <div className="feature-card group bg-white/60 p-10 md:p-14">
              <div className="w-20 h-20 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-10 shadow-inner group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z"></path>
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4 tracking-tight">Connect with Peers</h3>
              <p className="text-slate-600 leading-relaxed font-medium">Build meaningful connections with top students from around the world sharing similar interests and ambitious goals.</p>
            </div>

            <div className="feature-card group bg-white/60 p-10 md:p-14">
              <div className="w-20 h-20 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center mb-10 shadow-inner group-hover:scale-110 group-hover:bg-purple-600 group-hover:text-white transition-all duration-500">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd"></path>
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4 tracking-tight">Share Knowledge</h3>
              <p className="text-slate-600 leading-relaxed font-medium">Exchange brilliant ideas, ask challenging questions, and learn from highly diverse perspectives in our collaborative community.</p>
            </div>

            <div className="feature-card group bg-white/60 p-10 md:p-14">
              <div className="w-20 h-20 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center mb-10 shadow-inner group-hover:scale-110 group-hover:bg-pink-600 group-hover:text-white transition-all duration-500">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4 tracking-tight">Get Help Instantly</h3>
              <p className="text-slate-600 leading-relaxed font-medium">Receive timely assistance and premium support from our active community of exceptionally knowledgeable students.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 relative px-4 sm:px-8 xl:px-16">
        <div className="max-w-[90%] 2xl:max-w-[85%] mx-auto relative z-10">
          <div className="glass rounded-[3.5rem] p-16 md:p-24 border border-white mx-auto shadow-2xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-10 text-center">
              <div className="stat-item group">
                <div className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-700 mb-3 group-hover:scale-110 transition-transform duration-500">10K+</div>
                <div className="text-slate-500 font-semibold tracking-wide uppercase text-sm">Active Students</div>
              </div>
              <div className="stat-item group">
                <div className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-3 group-hover:scale-110 transition-transform duration-500">50K+</div>
                <div className="text-slate-500 font-semibold tracking-wide uppercase text-sm">Answers Given</div>
              </div>
              <div className="stat-item group">
                <div className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-700 mb-3 group-hover:scale-110 transition-transform duration-500">100+</div>
                <div className="text-slate-500 font-semibold tracking-wide uppercase text-sm">Universities</div>
              </div>
              <div className="stat-item group">
                <div className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-3 group-hover:scale-110 transition-transform duration-500">24/7</div>
                <div className="text-slate-500 font-semibold tracking-wide uppercase text-sm">Community</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 md:py-48 relative overflow-hidden bg-slate-900 px-4 sm:px-8 xl:px-16">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] md:w-[1200px] h-[800px] md:h-[1200px] bg-gradient-to-tr from-indigo-600/30 to-purple-600/30 rounded-full blur-[120px]"></div>
        </div>

        <div className="max-w-[90%] 2xl:max-w-[85%] text-center relative z-10 glass-dark rounded-[3.5rem] py-24 md:py-32 px-10 mx-auto border-white/10 shadow-2xl">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight text-white drop-shadow-md">
              {isAuthenticated
                ? `Welcome to the Elite, ${user?.first_name || user?.username}!`
                : 'Ready to Elevate Your Journey?'
              }
            </h2>
            <p className="text-xl mb-12 text-slate-300 font-medium">
              {isAuthenticated
                ? 'Continue your premium learning journey and connect with fellow brilliant minds today.'
                : 'Join the world\'s most exclusive student network. Unlock your full potential.'
              }
            </p>
            {isAuthenticated ? (
              <Link to="/questions" className="btn-cta text-xl px-12 py-5 shadow-[0_0_40px_rgba(79,70,229,0.5)]">
                Explore Questions
              </Link>
            ) : (
              <Link to="/register" className="btn-cta text-xl px-12 py-5 shadow-[0_0_40px_rgba(79,70,229,0.5)]">
                Join MuConnect Now
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
