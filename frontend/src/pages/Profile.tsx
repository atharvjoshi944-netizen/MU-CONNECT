import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import apiClient, { Question, Answer } from '../services/api';

const Profile: React.FC = () => {
  const { user, setUser } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [activeTab, setActiveTab] = useState<'questions' | 'answers'>('questions');
  const [userQuestions, setUserQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<Answer[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    username: user?.username || '',
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    bio: user?.bio || '',
    interests: user?.interests || ''
  });

  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar_url || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        bio: user.bio || '',
        interests: user.interests || ''
      });
      setAvatarPreview(user.avatar_url || null);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    
    const fetchActivity = async () => {
      setLoadingActivity(true);
      try {
        if (activeTab === 'questions') {
          const res = await apiClient.getQuestions({ author: user.id });
          setUserQuestions(res.results);
        }
        if (activeTab === 'answers') {
          const res = await apiClient.getAnswers({ author: user.id });
          setUserAnswers(res.results);
        }
      } catch (err) {
        console.error('Failed to fetch activity', err);
      } finally {
        setLoadingActivity(false);
      }
    };
    
    fetchActivity();
  }, [activeTab, user?.username]);

  if (!user) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const joinDate = new Date(user.date_joined).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
    setError('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setAvatarPreview(reader.result as string);
      reader.readAsDataURL(file);
      if (!isEditing) setIsEditing(true);
    }
  };

  const triggerFileInput = () => fileInputRef.current?.click();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const setAnonymousUsername = () => {
    const randomId = Math.floor(1000 + Math.random() * 9000);
    setFormData({ ...formData, username: `Anonymous_${randomId}` });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const payload = new FormData();
      payload.append('username', formData.username);
      payload.append('first_name', formData.first_name);
      payload.append('last_name', formData.last_name);
      payload.append('bio', formData.bio);
      payload.append('interests', formData.interests);
      if (selectedFile) payload.append('avatar', selectedFile);

      const updatedUser = await apiClient.updateProfile(payload);
      const newUserState = { ...user, ...updatedUser };
      setUser(newUserState);
      localStorage.setItem('authUser', JSON.stringify(newUserState));
      setIsEditing(false);
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      setError(err.message || 'Failed to update profile.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-32 pb-10 font-sans">
      <div className="max-w-[90%] mx-auto px-4 sm:px-8 lg:px-12 pb-16">
        
        {/* Banner with AI Generated Image */}
        <div className="h-[20rem] bg-slate-900 rounded-t-[3rem] shadow-lg w-full relative overflow-hidden group">
          <img 
            src="/images/profile_banner.png" 
            alt="Profile Banner" 
            className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-screen group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent"></div>
          
          <div className="absolute top-6 right-6 z-10">
            {!isEditing && (
              <button 
                onClick={handleEditToggle}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg hover:shadow-xl"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Profile Info Card */}
        <div className="bg-white rounded-b-[3rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/60 p-10 md:p-16 mb-12 relative">
          <div className="relative -mt-36 mb-10 flex justify-between items-end">
            <div className="relative group">
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              {avatarPreview ? (
                <img 
                  src={avatarPreview.startsWith('http') || avatarPreview.startsWith('data:') ? avatarPreview : `http://localhost:8000${avatarPreview}`} 
                  alt={user.username} 
                  className={`w-48 h-48 rounded-full border-[8px] border-white object-cover shadow-2xl bg-white relative z-10 ${isEditing ? 'cursor-pointer group-hover:border-indigo-100 transition-colors' : ''}`}
                  onClick={isEditing ? triggerFileInput : undefined}
                  onError={() => setAvatarPreview(null)}
                />
              ) : (
                <div 
                  className={`w-48 h-48 rounded-full border-[8px] border-white bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 flex items-center justify-center text-[4rem] font-extrabold shadow-2xl relative z-10 ${isEditing ? 'cursor-pointer group-hover:border-indigo-50 transition-colors' : ''}`}
                  onClick={isEditing ? triggerFileInput : undefined}
                >
                  {formData.username?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              {isEditing && (
                <div 
                  onClick={triggerFileInput}
                  className="absolute inset-1.5 bg-slate-900/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer z-20 backdrop-blur-sm"
                >
                  <span className="text-white text-sm font-bold tracking-wide">Change Photo</span>
                </div>
              )}
            </div>
            
            {!isEditing && (
              <div className="hidden md:flex gap-6 pb-2">
                <div className="text-center px-4">
                  <span className="block text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">{user.question_count || 0}</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Questions</span>
                </div>
                <div className="w-px h-12 bg-slate-200 self-center"></div>
                <div className="text-center px-4">
                  <span className="block text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">{user.answer_count || 0}</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Answers</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-8 bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-xl text-sm font-medium shadow-sm">
              {error}
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Username</label>
                  <div className="flex gap-3">
                    <input type="text" name="username" value={formData.username} onChange={handleChange} className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-medium transition-all" required />
                    <button type="button" onClick={setAnonymousUsername} className="whitespace-nowrap btn-secondary text-xs px-4">
                      Make Anonymous
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">First Name</label>
                    <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-medium transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Last Name</label>
                    <input type="text" name="last_name" value={formData.last_name} onChange={handleChange} className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-medium transition-all" />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Bio</label>
                  <textarea name="bio" rows={4} value={formData.bio} onChange={handleChange} className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-medium transition-all resize-none" placeholder="Tell us about yourself..." />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Interests</label>
                  <input type="text" name="interests" value={formData.interests} onChange={handleChange} className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-medium transition-all" placeholder="e.g. Python, React, Machine Learning (comma separated)" />
                </div>
              </div>
              <div className="flex justify-end gap-4 pt-8 border-t border-slate-100">
                <button type="button" onClick={handleEditToggle} className="btn-secondary px-6">Cancel</button>
                <button type="submit" disabled={isLoading} className="btn-primary px-8 disabled:opacity-50">
                  {isLoading ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              <div className="md:col-span-2 space-y-8">
                <div>
                  <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-1">
                    {user.full_name || `${user.first_name} ${user.last_name}`.trim() || user.username}
                  </h1>
                  <p className="text-lg text-indigo-600 font-semibold">@{user.username}</p>
                </div>

                {/* Mobile Stats (Hidden on desktop) */}
                <div className="flex md:hidden gap-8 py-6 border-y border-slate-100">
                  <div className="text-center">
                    <span className="block text-3xl font-extrabold text-indigo-600">{user.question_count || 0}</span>
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Questions</span>
                  </div>
                  <div className="text-center">
                    <span className="block text-3xl font-extrabold text-indigo-600">{user.answer_count || 0}</span>
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Answers</span>
                  </div>
                </div>

                <div className="prose prose-slate max-w-none text-slate-700">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">About Me</h3>
                  {user.bio ? (
                    <p className="whitespace-pre-wrap text-lg leading-relaxed font-medium text-slate-700">{user.bio}</p>
                  ) : (
                    <p className="text-slate-400 italic">This user hasn't written a bio yet.</p>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-5">Details</h3>
                  <div className="space-y-5">
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-2">
                        <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        Email
                      </div>
                      <div className="text-sm font-bold text-slate-800 break-all">{user.email}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-2">
                        <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        Joined
                      </div>
                      <div className="text-sm font-bold text-slate-800">{joinDate}</div>
                    </div>
                  </div>
                </div>

                {user.interests && (
                  <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Interests</h3>
                    <div className="flex flex-wrap gap-2">
                      {user.interests.split(',').map((interest: string, index: number) => (
                        <span key={index} className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-700">
                          {interest.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Activity Section */}
        {!isEditing && (
          <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/60 overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/50">
              <nav className="flex px-4 sm:px-8">
                <button
                  onClick={() => setActiveTab('questions')}
                  className={`py-5 px-6 font-bold text-sm relative transition-colors ${activeTab === 'questions' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Questions Asked
                  {activeTab === 'questions' && (
                    <span className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('answers')}
                  className={`py-5 px-6 font-bold text-sm relative transition-colors ${activeTab === 'answers' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Answers Given
                  {activeTab === 'answers' && (
                    <span className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></span>
                  )}
                </button>
              </nav>
            </div>

            <div className="p-6 md:p-8 min-h-[400px]">
              {loadingActivity ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-5">
                  {activeTab === 'questions' && (
                    userQuestions.length === 0 ? (
                      <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-slate-500 font-medium">You haven't asked any questions yet.</p>
                      </div>
                    ) : (
                      userQuestions.map(q => (
                        <Link to={`/questions/${q.id}`} key={q.id} className="block border border-slate-100 rounded-2xl p-6 hover:shadow-md hover:border-indigo-100 transition-all bg-white group">
                          <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-4">{q.title}</h3>
                          <div className="flex flex-wrap gap-4 text-sm font-semibold text-slate-500">
                            <span className="flex items-center gap-1.5"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"></path></svg> {q.vote_score}</span>
                            <span className="flex items-center gap-1.5"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg> {q.answer_count}</span>
                            <span className="flex items-center gap-1.5"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg> {q.view_count}</span>
                            <span className="ml-auto text-slate-400 font-medium">{new Date(q.created_at).toLocaleDateString()}</span>
                          </div>
                        </Link>
                      ))
                    )
                  )}

                  {activeTab === 'answers' && (
                    userAnswers.length === 0 ? (
                      <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-slate-500 font-medium">You haven't given any answers yet.</p>
                      </div>
                    ) : (
                      userAnswers.map(a => (
                        <div key={a.id} className="border border-slate-100 rounded-2xl p-6 hover:shadow-md hover:border-indigo-100 transition-all bg-white relative">
                          <div className="text-sm font-semibold text-slate-400 mb-3 flex items-center">
                            Answered a question • {new Date(a.created_at).toLocaleDateString()}
                            {a.is_best_answer && <span className="ml-3 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md text-xs font-bold tracking-wide">✨ Accepted</span>}
                          </div>
                          <div className="text-base text-slate-800 line-clamp-3 mb-5 font-medium leading-relaxed bg-slate-50 p-4 rounded-xl">{a.content}</div>
                          <Link to={`/questions/${a.question}`} className="inline-flex items-center font-bold text-indigo-600 hover:text-indigo-800 transition-colors">
                            View Thread <svg className="w-5 h-5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
                          </Link>
                        </div>
                      ))
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
