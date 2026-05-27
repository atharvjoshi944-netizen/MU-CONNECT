import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api, { Question, Answer } from '../services/api';
import EmojiPicker, { Theme, EmojiClickData } from 'emoji-picker-react';

const QuestionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [answerContent, setAnswerContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [answerSubmitting, setAnswerSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { isAuthenticated, user } = useAuth();

  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null);
  const [editAnswerContent, setEditAnswerContent] = useState('');
  
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showEditEmojiPicker, setShowEditEmojiPicker] = useState(false);
  const [showCommentEmojiPicker, setShowCommentEmojiPicker] = useState<{[key: number]: boolean}>({});

  useEffect(() => {
    if (id) fetchQuestion();
  }, [id]);

  const fetchQuestion = async () => {
    try {
      const data = await api.getQuestion(id!);
      setQuestion(data);
    } catch (err) {
      console.error('Failed to fetch question:', err);
      setError('Could not load the question.');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (type: 'question' | 'answer', targetId: number, voteType: 'upvote' | 'downvote') => {
    if (!isAuthenticated) return;
    try {
      if (type === 'question') await api.voteQuestion(targetId, voteType);
      else await api.voteAnswer(targetId, voteType);
      fetchQuestion();
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  const handleAcceptAnswer = async (answerId: number) => {
    try {
      await api.acceptAnswer(answerId);
      fetchQuestion();
    } catch (err) {
      console.error('Failed to accept answer:', err);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!window.confirm('Are you sure you want to delete this question? This action cannot be undone.')) return;
    try {
      await api.deleteQuestion(question!.id);
      navigate('/questions');
    } catch (err) {
      console.error('Failed to delete question:', err);
      alert('Failed to delete question.');
    }
  };

  const onEmojiClick = (emojiData: EmojiClickData) => {
    setAnswerContent(prev => prev + emojiData.emoji);
  };

  const onEditEmojiClick = (emojiData: EmojiClickData) => {
    setEditAnswerContent(prev => prev + emojiData.emoji);
  };

  const onCommentEmojiClick = (answerId: number, emojiData: EmojiClickData) => {
    setCommentContents(prev => ({
      ...prev,
      [answerId]: (prev[answerId] || '') + emojiData.emoji
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setFiles(Array.from(e.target.files));
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerContent.trim()) return;

    setAnswerSubmitting(true);
    try {
      const answer = await api.createAnswer({ content: answerContent, question: question!.id });
      if (files.length > 0) {
        await Promise.all(files.map(file => api.uploadAttachment(file, undefined, answer.id)));
      }
      setAnswerContent('');
      setFiles([]);
      setShowEmojiPicker(false);
      fetchQuestion();
    } catch (err: any) {
      console.error('Failed to submit answer:', err);
      setError(err.message || 'Failed to submit answer');
    } finally {
      setAnswerSubmitting(false);
    }
  };

  const handleStartEditAnswer = (answer: Answer) => {
    setEditingAnswerId(answer.id);
    setEditAnswerContent(answer.content);
  };

  const handleSaveEditAnswer = async (answerId: number) => {
    if (!editAnswerContent.trim()) return;
    try {
      await api.updateAnswer(answerId, { content: editAnswerContent });
      setEditingAnswerId(null);
      fetchQuestion();
    } catch (err) {
      console.error('Failed to update answer:', err);
      alert('Failed to update answer.');
    }
  };

  const handleDeleteAnswer = async (answerId: number) => {
    if (!window.confirm('Are you sure you want to delete your answer?')) return;
    try {
      await api.deleteAnswer(answerId);
      fetchQuestion();
    } catch (err) {
      console.error('Failed to delete answer:', err);
      alert('Failed to delete answer.');
    }
  };

  const [commentModes, setCommentModes] = useState<{[key: number]: boolean}>({});
  const [commentContents, setCommentContents] = useState<{[key: number]: string}>({});

  const [replyModes, setReplyModes] = useState<{[key: number]: boolean}>({});
  const [replyContents, setReplyContents] = useState<{[key: number]: string}>({});
  const [showReplyEmojiPicker, setShowReplyEmojiPicker] = useState<{[key: number]: boolean}>({});

  const toggleCommentMode = (answerId: number) => {
    setCommentModes(prev => ({ ...prev, [answerId]: !prev[answerId] }));
  };

  const toggleReplyMode = (commentId: number) => {
    setReplyModes(prev => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const handlePostComment = async (answerId: number) => {
    const content = commentContents[answerId];
    if (!content || !content.trim()) return;
    
    try {
      await api.createComment({ answer: answerId, content });
      setCommentContents(prev => ({ ...prev, [answerId]: '' }));
      fetchQuestion();
    } catch (err) {
      console.error('Failed to post comment', err);
      alert('Failed to post comment');
    }
  };

  const handlePostReply = async (answerId: number, parentId: number) => {
    const content = replyContents[parentId];
    if (!content || !content.trim()) return;
    
    try {
      await api.createComment({ answer: answerId, content, parent: parentId });
      setReplyContents(prev => ({ ...prev, [parentId]: '' }));
      setReplyModes(prev => ({ ...prev, [parentId]: false }));
      setShowReplyEmojiPicker(prev => ({ ...prev, [parentId]: false }));
      fetchQuestion();
    } catch (err) {
      console.error('Failed to post reply', err);
      alert('Failed to post reply');
    }
  };

  const onReplyEmojiClick = (commentId: number, emojiData: EmojiClickData) => {
    setReplyContents(prev => ({
      ...prev,
      [commentId]: (prev[commentId] || '') + emojiData.emoji
    }));
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      await api.deleteComment(commentId);
      fetchQuestion();
    } catch (err) {
      console.error('Failed to delete comment', err);
      alert('Failed to delete comment');
    }
  };

  if (loading) return (
    <div className="min-h-[60vh] flex justify-center items-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );
  if (error || !question) return <div className="text-center py-20 text-red-600 font-medium text-lg bg-slate-50 min-h-screen">{error || 'Question not found'}</div>;

  const isQuestionAuthor = user && (user.id === question.author.id || user.username === question.author.username);

  return (
    <div className="min-h-screen bg-slate-50 pt-32 pb-10 font-sans">
      <div className="container-custom max-w-6xl xl:max-w-[70%]">
        
        {/* Question Header & Body Card */}
        <div className="bg-white rounded-[3rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/60 p-10 md:p-16 mb-12 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl opacity-50 pointer-events-none -mr-10 -mt-10"></div>
          
          <div className="relative z-10 flex justify-between items-start gap-8 border-b border-slate-100 pb-10 mb-10">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-[1.15] tracking-tight pr-4 drop-shadow-sm">
              {question.title}
            </h1>
            <Link 
              to="/questions/ask" 
              className="btn-premium whitespace-nowrap shrink-0 max-sm:hidden px-8 py-4 text-lg"
            >
              Ask Question
            </Link>
          </div>

          <div className="relative z-10">
            {/* Content Column */}
            <div className="flex-1 min-w-0">
              <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-wrap text-lg leading-relaxed font-medium">
                {question.content}
              </div>
              
              <div className="mt-10 flex flex-wrap gap-2">
                {question.tags.map(tag => (
                  <span key={tag.id} className="bg-indigo-50/50 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-semibold uppercase tracking-wide border border-indigo-100">
                    {tag.name}
                  </span>
                ))}
              </div>

              {question.attachments && question.attachments.length > 0 && (
                <div className="mt-8 border-t border-slate-100 pt-6">
                  <h4 className="text-sm font-bold text-slate-600 mb-3 uppercase tracking-wider">Attachments</h4>
                  <div className="flex flex-wrap gap-3">
                    {question.attachments.map(att => (
                      <a key={att.id} href={att.file} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all font-medium truncate max-w-[250px] shadow-sm group">
                        <svg className="w-5 h-5 text-slate-400 group-hover:text-indigo-500 shrink-0 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path></svg>
                        <span className="truncate">{att.file_name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-wrap justify-between items-end gap-6 border-t border-slate-100 pt-8">
                <div className="flex flex-col gap-4">
                  {/* Quora-Style Horizontal Voting Bar */}
                  <div className="flex bg-slate-100/80 rounded-full border border-slate-200 overflow-hidden w-fit">
                    <button 
                      onClick={() => handleVote('question', question.id, 'upvote')}
                      className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${question.user_vote === 'upvote' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-200 hover:text-indigo-600'}`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7"></path></svg>
                      {question.upvote_count}
                    </button>
                    <div className="w-px bg-slate-300"></div>
                    <button 
                      onClick={() => handleVote('question', question.id, 'downvote')}
                      className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${question.user_vote === 'downvote' ? 'bg-rose-100 text-rose-700' : 'text-slate-600 hover:bg-slate-200 hover:text-rose-600'}`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path></svg>
                      {question.downvote_count}
                    </button>
                  </div>

                  <div className="flex gap-4 text-sm font-medium">
                    {isQuestionAuthor && (
                      <>
                        <Link to={`/questions/${question.id}/edit`} className="text-slate-400 hover:text-indigo-600 transition-colors">Edit Question</Link>
                        <button onClick={handleDeleteQuestion} className="text-slate-400 hover:text-rose-600 transition-colors">Delete</button>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50/30 border border-indigo-100/50 p-5 rounded-2xl min-w-[240px]">
                  <div className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">
                    Asked <span className="text-slate-700 ml-1">{new Date(question.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {question.author.avatar ? (
                      <img 
                        src={question.author.avatar.startsWith('http') ? question.author.avatar : `http://localhost:8000${question.author.avatar}`} 
                        alt="avatar" 
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm" 
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${question.author.username}&background=e0e7ff&color=4338ca`; }}
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-lg border-2 border-white shadow-sm">
                        {question.author.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <span className="text-lg font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer">{question.author.username}</span>
                      <div className="text-xs font-medium text-slate-500">{question.view_count} views</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Answers Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-8 px-2">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {question.answer_count} {question.answer_count === 1 ? 'Answer' : 'Answers'}
            </h2>
          </div>
          
          <div className="space-y-6">
            {question.answers?.map((answer) => {
              const isAnswerAuthor = user && (user.id === answer.author.id || user.username === answer.author.username);
              const isEditing = editingAnswerId === answer.id;

              return (
                <div key={answer.id} className={`bg-white rounded-2xl p-6 md:p-8 shadow-sm border ${answer.is_best_answer ? 'border-emerald-200 ring-1 ring-emerald-50' : 'border-slate-200/60'} flex flex-col gap-4 relative transition-all`}>
                  
                  {/* Answer Author Header */}
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                    {answer.author.avatar ? (
                      <img 
                        src={answer.author.avatar.startsWith('http') ? answer.author.avatar : `http://localhost:8000${answer.author.avatar}`} 
                        alt="avatar" 
                        className="w-10 h-10 rounded-full border-2 border-white shadow-sm" 
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${answer.author.username}&background=6366f1&color=fff`; }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-full flex items-center justify-center font-bold text-base border-2 border-white shadow-sm">
                        {answer.author.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <button
                        onClick={async () => {
                          try {
                            const conv = await api.getOrCreateConversation({ username: answer.author.username });
                            navigate(`/messages?conv=${conv.id}`);
                          } catch (err) {
                            console.error('Failed to start conversation:', err);
                          }
                        }}
                        className="text-base font-bold text-slate-900 hover:text-indigo-600 transition-colors cursor-pointer flex items-center gap-2"
                        title={`Message ${answer.author.username}`}
                      >
                        {answer.author.username}
                        <svg className="w-4 h-4 text-indigo-400 opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                      </button>
                      <span className="text-xs text-slate-400 font-medium">answered {new Date(answer.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                    {answer.is_best_answer && (
                      <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-100 shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                        Accepted
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pt-2">
                    {isEditing ? (
                      <div className="mb-6">
                        <textarea
                          value={editAnswerContent}
                          onChange={(e) => setEditAnswerContent(e.target.value)}
                          rows={6}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white font-mono text-sm text-slate-900 transition-all"
                        />
                        <div className="relative mt-2 mb-2">
                          <button
                            type="button"
                            onClick={() => setShowEditEmojiPicker(!showEditEmojiPicker)}
                            className="text-slate-500 hover:text-indigo-600 p-2 rounded-xl hover:bg-indigo-50 transition flex items-center gap-2 text-sm font-bold border border-transparent hover:border-indigo-100"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            Add Emoji
                          </button>
                          {showEditEmojiPicker && (
                            <div className="absolute top-full left-0 z-50 mt-1 shadow-2xl rounded-2xl overflow-hidden border border-slate-200">
                              <EmojiPicker onEmojiClick={onEditEmojiClick} theme={Theme.LIGHT} />
                            </div>
                          )}
                        </div>
                        <div className="mt-4 flex gap-3">
                          <button onClick={() => {handleSaveEditAnswer(answer.id); setShowEditEmojiPicker(false);}} className="btn-primary">Save Changes</button>
                          <button onClick={() => {setEditingAnswerId(null); setShowEditEmojiPicker(false);}} className="btn-secondary">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-wrap text-base font-medium leading-relaxed">
                          {answer.content}
                        </div>
                        
                        {answer.attachments && answer.attachments.length > 0 && (
                          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2">
                            {answer.attachments.map(att => (
                              <a key={att.id} href={att.file} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition truncate max-w-[150px]" title={att.file_name}>
                                <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path></svg>
                                <span className="truncate">{att.file_name}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                    
                    <div className="mt-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 border-t border-slate-100 pt-6">
                      <div className="flex flex-col gap-4">
                        {/* Quora-Style Answer Voting and Actions */}
                        <div className="flex bg-slate-100/80 rounded-full border border-slate-200 overflow-hidden w-fit">
                          <button 
                            onClick={() => handleVote('answer', answer.id, 'upvote')}
                            className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${answer.user_vote === 'upvote' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-200 hover:text-indigo-600'}`}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7"></path></svg>
                            {answer.upvote_count}
                          </button>
                          <div className="w-px bg-slate-300"></div>
                          <button 
                            onClick={() => handleVote('answer', answer.id, 'downvote')}
                            className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${answer.user_vote === 'downvote' ? 'bg-rose-100 text-rose-700' : 'text-slate-600 hover:bg-slate-200 hover:text-rose-600'}`}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path></svg>
                            {answer.downvote_count}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button onClick={() => toggleCommentMode(answer.id)} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${commentModes[answer.id] ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                            {answer.comments?.length || 0} {answer.comments?.length === 1 ? 'Comment' : 'Comments'}
                          </button>

                          {!isEditing && isAnswerAuthor && (
                            <>
                              <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                              <button onClick={() => handleStartEditAnswer(answer)} className="text-sm font-bold text-slate-400 hover:text-indigo-600 transition-colors">Edit</button>
                              <button onClick={() => handleDeleteAnswer(answer.id)} className="text-sm font-bold text-slate-400 hover:text-rose-600 transition-colors">Delete</button>
                            </>
                          )}
                          
                          {/* Accepted Answer Icon for Authors */}
                          {!answer.is_best_answer && isQuestionAuthor && (
                            <>
                              <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                              <button onClick={() => handleAcceptAnswer(answer.id)} className="text-sm font-bold text-emerald-600 hover:text-emerald-700 transition" title="Accept this answer">Accept Answer</button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Comments Thread Section */}
                    {commentModes[answer.id] && (
                      <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
                        {answer.comments && answer.comments.length > 0 && (
                          <div className="space-y-4 mb-6 pt-2">
                            {answer.comments.filter(c => !c.parent).map(comment => (
                              <div key={comment.id} className="relative z-10 mb-4 ml-2">
                                <div className="flex gap-4">
                                  {comment.author.avatar ? (
                                    <img 
                                      src={comment.author.avatar.startsWith('http') ? comment.author.avatar : `http://localhost:8000${comment.author.avatar}`} 
                                      alt="avatar" 
                                      className="w-10 h-10 rounded-full border-2 border-white shadow-sm shrink-0 relative z-10 bg-white" 
                                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${comment.author.username}&background=e0e7ff&color=4338ca`; }}
                                    />
                                  ) : (
                                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white shadow-sm shrink-0 relative z-10">
                                      {comment.author.username.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="flex-1 bg-white border border-slate-200 shadow-sm rounded-r-2xl rounded-bl-2xl p-4">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="font-bold text-sm text-slate-800">{comment.author.username}</span>
                                      <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
                                        {new Date(comment.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })}
                                        {(user?.id === comment.author.id || user?.username === comment.author.username) && (
                                          <button onClick={() => handleDeleteComment(comment.id)} className="text-rose-500 hover:text-rose-700 transition">Delete</button>
                                        )}
                                      </div>
                                    </div>
                                    <p className="text-slate-600 text-sm whitespace-pre-wrap">{comment.content}</p>
                                    
                                    <div className="mt-2">
                                      <button onClick={() => toggleReplyMode(comment.id)} className="text-xs font-bold text-indigo-500 hover:text-indigo-700 transition">Reply</button>
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Replies Section */}
                                {answer.comments?.filter(r => r.parent === comment.id).map(reply => (
                                  <div key={reply.id} className="relative z-10 flex gap-3 ml-12 mt-3 pt-3 border-t border-slate-100 border-dashed">
                                    {reply.author.avatar ? (
                                      <img 
                                        src={reply.author.avatar.startsWith('http') ? reply.author.avatar : `http://localhost:8000${reply.author.avatar}`} 
                                        alt="avatar" 
                                        className="w-8 h-8 rounded-full border-2 border-white shadow-sm shrink-0 relative z-10 bg-white" 
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${reply.author.username}&background=e0e7ff&color=4338ca`; }}
                                      />
                                    ) : (
                                      <div className="w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-xs border-2 border-white shadow-sm shrink-0 relative z-10">
                                        {reply.author.username.charAt(0).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="flex-1">
                                      <div className="flex justify-between items-center mb-1">
                                        <span className="font-bold text-xs text-slate-800">{reply.author.username}</span>
                                        <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-400">
                                          {new Date(reply.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })}
                                          {(user?.id === reply.author.id || user?.username === reply.author.username) && (
                                            <button onClick={() => handleDeleteComment(reply.id)} className="text-rose-500 hover:text-rose-700 transition">Delete</button>
                                          )}
                                        </div>
                                      </div>
                                      <p className="text-slate-600 text-sm whitespace-pre-wrap bg-slate-50 border border-slate-100 p-3 rounded-r-xl rounded-bl-xl">{reply.content}</p>
                                    </div>
                                  </div>
                                ))}

                                {/* Reply Input */}
                                {replyModes[comment.id] && isAuthenticated && (
                                  <div className="ml-12 mt-3 flex gap-3 items-start relative pb-2">
                                    <div className="flex-1 relative">
                                      <textarea
                                        value={replyContents[comment.id] || ''}
                                        onChange={(e) => setReplyContents(prev => ({...prev, [comment.id]: e.target.value}))}
                                        placeholder="Write a reply..."
                                        className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-3 pr-20 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm resize-none transition-all placeholder:text-slate-400"
                                        rows={Math.min(3, Math.max(1, (replyContents[comment.id]?.match(/\n/g)?.length || 0) + 1))}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handlePostReply(answer.id, comment.id);
                                          }
                                        }}
                                      />
                                      <div className="absolute right-1 top-1 flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => setShowReplyEmojiPicker(prev => ({...prev, [comment.id]: !prev[comment.id]}))}
                                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                        </button>
                                        <button 
                                          onClick={() => handlePostReply(answer.id, comment.id)}
                                          disabled={!replyContents[comment.id]?.trim()}
                                          className="p-1 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                                        </button>
                                      </div>
                                      {showReplyEmojiPicker[comment.id] && (
                                        <div className="absolute bottom-full right-0 z-50 mb-2 shadow-xl rounded-2xl overflow-hidden border border-slate-200" style={{ transform: 'scale(0.8)', transformOrigin: 'bottom right' }}>
                                          <EmojiPicker onEmojiClick={(data) => onReplyEmojiClick(comment.id, data)} theme={Theme.LIGHT} />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}

                              </div>
                            ))}
                          </div>
                        )}
                        
                        {isAuthenticated && (
                          <div className="flex gap-4 items-start pl-2">
                            {user?.avatar ? (
                               <img src={user.avatar} className="w-10 h-10 rounded-full border border-slate-200 shadow-sm shrink-0" alt="avatar"/>
                            ) : (
                               <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-sm border border-slate-200 shadow-sm shrink-0">
                                 {user?.username?.[0].toUpperCase()}
                               </div>
                            )}
                            <div className="flex-1 relative">
                              <textarea
                                value={commentContents[answer.id] || ''}
                                onChange={(e) => setCommentContents(prev => ({...prev, [answer.id]: e.target.value}))}
                                placeholder="Write a comment..."
                                className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-4 pr-24 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm resize-none transition-all placeholder:text-slate-400"
                                rows={Math.min(4, Math.max(1, (commentContents[answer.id]?.match(/\n/g)?.length || 0) + 1))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handlePostComment(answer.id);
                                  }
                                }}
                              />
                              <div className="absolute right-2 top-2 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setShowCommentEmojiPicker(prev => ({...prev, [answer.id]: !prev[answer.id]}))}
                                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition"
                                  title="Add Emoji"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                </button>
                                <button 
                                  onClick={() => handlePostComment(answer.id)}
                                  disabled={!commentContents[answer.id]?.trim()}
                                  className="p-1.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                                </button>
                              </div>
                              {showCommentEmojiPicker[answer.id] && (
                                <div className="absolute bottom-full right-0 z-50 mb-2 shadow-2xl rounded-2xl overflow-hidden border border-slate-200">
                                  <EmojiPicker onEmojiClick={(data) => onCommentEmojiClick(answer.id, data)} theme={Theme.LIGHT} />
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Your Answer Section */}
        <div className="bg-white border border-slate-200/60 shadow-sm rounded-2xl p-8 md:p-10 mb-20">
          <h3 className="text-2xl font-extrabold mb-6 text-slate-900 tracking-tight">Your Answer</h3>
          {isAuthenticated ? (
            <form onSubmit={handleSubmitAnswer}>
              <textarea
                value={answerContent}
                onChange={(e) => setAnswerContent(e.target.value)}
                rows={6}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white font-mono text-sm text-slate-900 transition-all placeholder:text-slate-400"
                placeholder="Write your answer here..."
                required
              />
              <div className="relative mt-2 mb-6">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="text-slate-500 hover:text-indigo-600 p-2 rounded-xl hover:bg-indigo-50 transition flex items-center gap-2 text-sm font-bold border border-transparent hover:border-indigo-100"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  Add Emoji
                </button>
                {showEmojiPicker && (
                  <div className="absolute top-full left-0 z-50 mt-1 shadow-2xl rounded-2xl overflow-hidden border border-slate-200">
                    <EmojiPicker onEmojiClick={onEmojiClick} theme={Theme.LIGHT} />
                  </div>
                )}
              </div>
              <div className="mb-8 p-4 border border-slate-200 rounded-xl bg-slate-50">
                <label className="block text-sm font-bold text-slate-700 mb-2">Attachments (Optional)</label>
                <input
                  type="file" multiple onChange={handleFileChange}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-indigo-100 file:text-indigo-700 hover:file:bg-indigo-200 cursor-pointer transition-colors"
                />
                {files.length > 0 && (
                  <div className="mt-3 text-xs font-semibold text-indigo-700 flex items-center gap-2 bg-indigo-50 px-3 py-2 rounded-lg w-fit">
                     <span>{files.length} file(s) selected</span>
                     <button type="button" onClick={() => setFiles([])} className="text-rose-500 hover:text-rose-700 ml-3 uppercase tracking-wider text-[10px]">Clear</button>
                  </div>
                )}
              </div>
              <button
                type="submit" disabled={answerSubmitting}
                className={`btn-premium w-full sm:w-auto px-10 py-4 ${answerSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {answerSubmitting ? 'Posting...' : 'Post Your Answer'}
              </button>
            </form>
          ) : (
            <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-300">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200 text-slate-400 shadow-sm">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
              </div>
              <p className="mb-6 text-slate-600 font-semibold text-lg">You must be logged in to answer questions.</p>
              <Link to="/login" className="btn-primary px-8">
                Log In to Answer
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuestionDetail;
