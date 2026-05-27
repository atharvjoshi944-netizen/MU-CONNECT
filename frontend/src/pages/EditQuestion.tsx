import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { Tag } from '../services/api';

const EditQuestion: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [questionRes, tagsRes] = await Promise.all([
        api.getQuestion(id!),
        api.getTags()
      ]);
      
      setTitle(questionRes.title);
      setContent(questionRes.content);
      setSelectedTags(questionRes.tags.map(t => t.id));
      setAvailableTags(tagsRes.results || []);
    } catch (err) {
      console.error('Failed to fetch data', err);
      setError('Could not load question details.');
    } finally {
      setLoading(false);
    }
  };

  const handleTagToggle = (tagId: number) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(t => t !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.updateQuestion(id!, {
        title,
        content,
        tags: selectedTags
      });
      navigate(`/questions/${id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to update question');
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-10">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-50 pt-32 pb-16 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight drop-shadow-sm mb-4">
            Edit Your Question
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-2xl">
            Refine your question to help the community understand and answer it better.
          </p>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/60 p-8 md:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl opacity-50 pointer-events-none -mr-10 -mt-10"></div>
          
          {error && (
            <div className="bg-rose-50 text-rose-600 px-6 py-4 rounded-2xl mb-8 border border-rose-100 font-medium flex items-center gap-3">
              <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-10 relative z-10">
            {/* Title */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Question Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-semibold text-lg text-slate-800 placeholder-slate-400 outline-none"
                required
              />
            </div>

            {/* Body */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Details & Context (Optional)</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-medium text-base text-slate-800 placeholder-slate-400 outline-none resize-y"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Tags</label>
              <div className="flex flex-wrap gap-3 mt-4">
                {availableTags.map(tag => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagToggle(tag.id)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold tracking-wide transition-all ${
                      selectedTags.includes(tag.id)
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 border border-indigo-600 transform scale-105'
                        : 'bg-white text-slate-600 border-2 border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => navigate(`/questions/${id}`)}
                className="px-8 py-4 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`btn-premium px-10 py-4 text-lg ${
                  submitting ? 'opacity-70 cursor-not-allowed transform-none' : ''
                }`}
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditQuestion;
