import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { Question } from '../services/api';

const Questions: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ordering, setOrdering] = useState('-created_at');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, ordering, page]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const response = await api.getQuestions({
        search: searchQuery,
        ordering: ordering,
        page: page
      });
      setQuestions(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / 10) || 1);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput);
    setPage(1);
  };

  const handleOrderingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setOrdering(e.target.value);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-slate-50 relative pt-32 pb-16 font-sans">
      {/* Abstract Background Orbs */}
      <div className="absolute top-0 right-[-10%] w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-[20%] left-[-10%] w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-[90%] 2xl:max-w-[80%] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center mb-16 gap-8">
          <div className="text-center md:text-left">
            <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-800 drop-shadow-sm mb-4">
              Explore Knowledge
            </h1>
            <p className="text-xl text-slate-500 font-medium">
              Find answers, ask questions, and connect with brilliant minds.
            </p>
          </div>
          <Link 
            to="/questions/ask" 
            className="btn-premium whitespace-nowrap shadow-[0_10px_40px_rgba(79,70,229,0.3)] hover:shadow-[0_15px_50px_rgba(79,70,229,0.4)] text-xl px-12 py-5"
          >
            Ask a Question
          </Link>
        </div>

        {/* Controls: Search and Filter */}
        <div className="bg-white/70 backdrop-blur-xl p-4 rounded-full mb-12 flex flex-col sm:flex-row justify-between gap-4 shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-white">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-3 w-full">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <svg className="h-6 w-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search questions by title, content, or tag..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-16 pr-6 py-4 bg-slate-50/50 border-2 border-slate-100 rounded-full focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-semibold text-lg text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
            <button type="submit" className="bg-slate-900 text-white px-10 py-4 rounded-full hover:bg-indigo-600 transition-all font-bold text-lg shadow-lg hover:shadow-indigo-500/30 active:scale-95">
              Search
            </button>
          </form>
          
          <div className="flex items-center gap-3 shrink-0">
            <select 
              value={ordering} 
              onChange={handleOrderingChange}
              className="appearance-none bg-indigo-50/50 border-2 border-indigo-100 text-indigo-700 rounded-full px-8 py-4 pr-14 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold text-lg outline-none cursor-pointer hover:bg-indigo-50 transition-all shadow-sm"
              style={{ backgroundImage: `url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%234f46e5' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`, backgroundPosition: 'right 1.2rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.4em 1.4em' }}
            >
              <option value="-created_at">Newest First</option>
              <option value="created_at">Oldest First</option>
              <option value="-view_count">Most Viewed</option>
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center mb-8 px-4">
          <div className="text-lg font-medium text-slate-500">
            Showing <span className="font-extrabold text-slate-800">{questions.length}</span> of <span className="font-extrabold text-slate-800">{totalCount}</span> questions
            {searchQuery && <span> for "<span className="text-indigo-600 font-bold">{searchQuery}</span>"</span>}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.length === 0 ? (
              <div className="bg-white/50 backdrop-blur-md rounded-[3rem] p-16 text-center border-2 border-dashed border-slate-300/50 shadow-sm relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-purple-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative z-10">
                  <div className="w-24 h-24 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6 text-indigo-500 shadow-inner group-hover:scale-110 transition-transform duration-500">
                    <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-3xl font-extrabold text-slate-800 mb-4 tracking-tight">No questions found</h3>
                  <p className="max-w-xl mx-auto text-lg text-slate-500 font-medium">We couldn't find any questions matching your criteria. Be the first to spark a brilliant conversation!</p>
                </div>
              </div>
            ) : (
              questions.map((question) => (
                <div key={question.id} className="card-hover bg-white p-8 md:p-10 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-8 md:gap-12 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-2 h-full bg-transparent group-hover:bg-indigo-500 transition-colors"></div>
                  
                  <div className="flex sm:flex-col items-center sm:items-end sm:w-40 shrink-0 gap-8 sm:gap-6 text-base text-slate-500 py-2">
                    <div className="text-center text-slate-700 flex flex-col items-center">
                      <span className="font-extrabold text-2xl md:text-3xl block leading-none mb-2">{question.vote_score}</span>
                      <span className="text-sm uppercase tracking-wider font-bold opacity-70">votes</span>
                    </div>
                    <div className={`text-center flex flex-col items-center min-w-[100px] ${question.answer_count > 0 ? 'text-emerald-700 bg-emerald-50 px-5 py-3 rounded-2xl border border-emerald-100 shadow-inner' : ''}`}>
                      <span className="font-extrabold text-2xl md:text-3xl block leading-none mb-2">{question.answer_count}</span>
                      <span className="text-sm uppercase tracking-wider font-bold opacity-80">answers</span>
                    </div>
                    <div className="text-center text-slate-400 flex flex-col items-center">
                      <span className="font-bold text-xl md:text-2xl block leading-none mb-2">{question.view_count}</span>
                      <span className="text-sm uppercase tracking-wider font-bold opacity-70">views</span>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <Link to={`/questions/${question.id}`} className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-2 pr-4 leading-[1.2]">
                      {question.title}
                    </Link>
                    <div className="text-slate-500 text-base md:text-lg lg:text-xl mt-4 line-clamp-2 leading-relaxed font-medium">
                      {question.content}
                    </div>
                    
                    <div className="mt-8 flex flex-wrap justify-between items-center gap-4">
                      <div className="flex flex-wrap gap-3">
                        {question.tags.map(tag => (
                          <span key={tag.id} className="bg-indigo-50 text-indigo-700 px-4 py-1.5 rounded-lg text-sm font-bold uppercase tracking-widest border border-indigo-100">
                            {tag.name}
                          </span>
                        ))}
                      </div>
                      <div className="text-sm md:text-base text-slate-500 flex items-center gap-3 font-semibold">
                        {question.author.avatar ? (
                          <img 
                            src={question.author.avatar.startsWith('http') ? question.author.avatar : `http://localhost:8000${question.author.avatar}`} 
                            alt="avatar" 
                            className="w-8 h-8 rounded-full border border-slate-200 shadow-sm" 
                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${question.author.username}&background=e0e7ff&color=4338ca`; }}
                          />
                        ) : (
                          <div className="w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-full flex items-center justify-center font-bold">
                            {question.author.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="text-indigo-600 hover:underline cursor-pointer">{question.author.username}</span>
                        <span className="opacity-50">•</span>
                        <span>{new Date(question.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-16 bg-white/70 backdrop-blur-xl p-4 rounded-full border border-white max-w-fit mx-auto shadow-lg shadow-slate-200/50">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-6 py-3 text-base font-bold text-indigo-600 bg-indigo-50 rounded-full hover:bg-indigo-600 hover:text-white disabled:opacity-50 disabled:hover:bg-indigo-50 disabled:hover:text-indigo-600 transition-all duration-300"
            >
              Previous
            </button>
            
            <div className="flex gap-2 px-6 border-x-2 border-slate-100">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-extrabold transition-all duration-300 ${
                    page === pageNum 
                      ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-300 transform scale-110' 
                      : 'text-slate-500 hover:bg-white hover:text-indigo-600 hover:shadow-md'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-6 py-3 text-base font-bold text-indigo-600 bg-indigo-50 rounded-full hover:bg-indigo-600 hover:text-white disabled:opacity-50 disabled:hover:bg-indigo-50 disabled:hover:text-indigo-600 transition-all duration-300"
            >
              Next Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Questions;
