import { useState, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Upload, Sparkles, Loader2, CheckCircle, X } from 'lucide-react';

export default function CreateBook() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0,
    category: 'Fiction',
    tags: '',
    coverImage: '',
    fileUrl: ''
  });
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const coverInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileUpload = async (file, type) => {
    const isImage = type === 'image';
    if (isImage) setCoverUploading(true);
    else setPdfUploading(true);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', type === 'image' ? 'image' : 'pdf');

      const { data } = await axios.post('/api/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (isImage) {
        setFormData(prev => ({ ...prev, coverImage: data.url }));
        setCoverFile(file);
      } else {
        setFormData(prev => ({ ...prev, fileUrl: data.url }));
        setPdfFile(file);
      }
    } catch (error) {
      alert(error.response?.data?.message || `Failed to upload ${type}`);
    } finally {
      if (isImage) setCoverUploading(false);
      else setPdfUploading(false);
    }
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file, type);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleAiGenerate = async (type) => {
    setAiLoading(true);
    try {
      const prompt = type === 'title'
        ? `Generate a catchy book title for a ${formData.category} book about ${formData.description.slice(0, 50)}`
        : `Generate a compelling book description for a book titled "${formData.title}" in the ${formData.category} category.`;

      const { data } = await axios.post('/api/gemini', { message: prompt });
      setFormData(prev => ({ ...prev, [type]: data.text.trim() }));
    } catch (error) {
      alert(error.response?.data?.message || 'AI generation failed. Try again later.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.coverImage) {
      alert('Please upload a cover image');
      return;
    }
    if (!formData.fileUrl) {
      alert('Please upload a PDF file');
      return;
    }
    setLoading(true);
    try {
      const bookData = {
        ...formData,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      };
      await axios.post('/api/books', bookData);
      navigate('/dashboard');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to create book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Publish New Book</h1>
        <div className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          AI Writing Tools Enabled
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-neutral-200 shadow-sm space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-neutral-700">Book Title</label>
                <button
                  type="button"
                  onClick={() => handleAiGenerate('title')}
                  className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1"
                >
                  {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Generate with AI
                </button>
              </div>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Enter book title"
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-neutral-700">Description</label>
                <button
                  type="button"
                  onClick={() => handleAiGenerate('description')}
                  className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1"
                >
                  {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Generate with AI
                </button>
              </div>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none h-40 resize-none"
                placeholder="What is your book about?"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-700">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option>Fiction</option>
                  <option>Non-Fiction</option>
                  <option>Sci-Fi</option>
                  <option>Mystery</option>
                  <option>Romance</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-700">Price (₹)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({...formData, price: Number(e.target.value)})}
                  className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  min="0"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Tags (comma separated)</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="adventure, space, thriller"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-neutral-200 shadow-sm space-y-6">
            <h3 className="font-bold">Assets</h3>

            <div className="space-y-4">
              {/* Cover Image Upload */}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], 'image')}
              />
              <div
                onClick={() => coverInputRef.current?.click()}
                onDrop={(e) => handleDrop(e, 'image')}
                onDragOver={handleDragOver}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors cursor-pointer ${
                  formData.coverImage ? 'border-green-400 bg-green-50' : 'border-neutral-200 hover:border-indigo-500'
                }`}
              >
                {coverUploading ? (
                  <Loader2 className="w-8 h-8 text-indigo-500 mx-auto mb-2 animate-spin" />
                ) : formData.coverImage ? (
                  <>
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-green-700">{coverFile?.name || 'Uploaded'}</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setFormData(prev => ({...prev, coverImage: ''})); setCoverFile(null); }}
                      className="text-xs text-red-500 mt-1 hover:underline"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                    <p className="text-sm font-medium">Cover Image</p>
                    <p className="text-xs text-neutral-500 mt-1">Click or drag PNG, JPG up to 5MB</p>
                  </>
                )}
              </div>

              {/* PDF Upload */}
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], 'pdf')}
              />
              <div
                onClick={() => pdfInputRef.current?.click()}
                onDrop={(e) => handleDrop(e, 'pdf')}
                onDragOver={handleDragOver}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors cursor-pointer ${
                  formData.fileUrl ? 'border-green-400 bg-green-50' : 'border-neutral-200 hover:border-indigo-500'
                }`}
              >
                {pdfUploading ? (
                  <Loader2 className="w-8 h-8 text-indigo-500 mx-auto mb-2 animate-spin" />
                ) : formData.fileUrl ? (
                  <>
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-green-700">{pdfFile?.name || 'Uploaded'}</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setFormData(prev => ({...prev, fileUrl: ''})); setPdfFile(null); }}
                      className="text-xs text-red-500 mt-1 hover:underline"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                    <p className="text-sm font-medium">PDF Content</p>
                    <p className="text-xs text-neutral-500 mt-1">Click or drag PDF up to 50MB</p>
                  </>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Publish Book'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
