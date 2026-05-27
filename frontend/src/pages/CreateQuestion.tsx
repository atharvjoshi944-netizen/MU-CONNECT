import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { Tag } from '../services/api';

const CreateQuestion: React.FC = () => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const response = await api.getTags();
      setAvailableTags(response.results || []);
    } catch (err) {
      console.error('Failed to fetch tags', err);
    }
  };

  const handleTagToggle = (tagId: number) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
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
      const question = await api.createQuestion({
        title,
        content,
        tags: selectedTags
      });

      if (files.length > 0) {
        await Promise.all(files.map(file => api.uploadAttachment(file, question.id)));
      }

      navigate(`/questions/${question.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create question');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-32 pb-16 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight drop-shadow-sm mb-4">
            Ask the Community
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-2xl">
            Get help from brilliant students around the world. Be specific and provide all necessary details.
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
              <p className="text-sm font-medium text-slate-500 mb-4">Imagine you're asking a question to another person. Keep it concise.</p>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-semibold text-lg text-slate-800 placeholder-slate-400 outline-none"
                placeholder="e.g. Is there an R function for finding the index of an element in a vector?"
                required
              />
            </div>

            {/* Body */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Details & Context (Optional)</label>
              <p className="text-sm font-medium text-slate-500 mb-4">Include all the information someone would need to answer your question.</p>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all font-medium text-base text-slate-800 placeholder-slate-400 outline-none resize-y"
                placeholder="Provide code snippets, error messages, and what you've tried so far..."
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Tags</label>
              <p className="text-sm font-medium text-slate-500 mb-4">Select up to 5 tags to describe what your question is about.</p>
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

            {/* Attachments */}
            <div>
              <label className="block text-lg font-bold text-slate-900 mb-2">Attachments (Optional)</label>
              <p className="text-sm font-medium text-slate-500 mb-4">Upload images or documents to clarify your question.</p>
              
              <div className="mt-2 text-center border-2 border-dashed border-slate-200 rounded-2xl px-6 pt-10 pb-12 hover:border-indigo-400 transition-colors bg-slate-50 relative group cursor-pointer">
                <svg className="mx-auto h-12 w-12 text-slate-400 group-hover:text-indigo-500 transition-colors mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                <div className="flex text-sm text-slate-600 justify-center">
                  <label htmlFor="file-upload" className="relative cursor-pointer rounded-md font-bold text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                    <span>Upload files</span>
                    <input id="file-upload" name="file-upload" type="file" multiple className="sr-only" onChange={handleFileChange} />
                  </label>
                  <p className="pl-1 font-medium">or drag and drop</p>
                </div>
                {files.length > 0 && (
                  <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-sm border border-indigo-100">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    {files.length} file(s) selected
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => navigate(-1)}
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
                {submitting ? 'Posting...' : 'Post Question'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateQuestion;
