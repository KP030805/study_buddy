import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Clock, Copy, Trash2, ExternalLink, Filter, 
  FileText, BookOpen, Brain, Activity, Calendar, MessageSquare, Loader2,
  Award, AlertCircle, CheckCircle2, XCircle, Sparkles, X, ChevronRight, ArrowRight
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/axios';
import { motion, AnimatePresence } from 'framer-motion';

const History = () => {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/history');
      setHistory(res.data?.history || []);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Session expired. Please log in again.');
      } else {
        toast.error(error.response?.data?.error || error.response?.data?.details || 'Failed to load history');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicate = async (item) => {
    try {
      toast.loading('Duplicating...', { id: 'dup' });
      await api.post('/history/duplicate', { type: item.type, id: item.id });
      await fetchHistory(); // refresh list
      toast.success('Item duplicated successfully', { id: 'dup' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Duplication not supported for this item yet', { id: 'dup' });
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Are you sure you want to delete this ${item.type.replace('_', ' ')}?`)) return;
    
    try {
      let endpoint = '';
      if (item.type === 'document') endpoint = `/documents/${item.id}`;
      else if (item.type === 'summary') endpoint = `/summaries/${item.id}`;
      else if (item.type === 'quiz') endpoint = `/quizzes/${item.id}`;
      else if (item.type === 'quiz_result') endpoint = `/quizzes/attempts/${item.id}`;
      else if (item.type === 'flashcard') endpoint = `/flashcards/${item.id}`;
      else if (item.type === 'study_plan') endpoint = `/planner/${item.id}`;
      else if (item.type === 'chat') endpoint = `/chat/sessions/${item.id}`;
      
      if (!endpoint) throw new Error("Endpoint not found for deletion");

      await api.delete(endpoint);
      setHistory(history.filter(h => h.id !== item.id || h.type !== item.type));
      toast.success('Item deleted');
    } catch (error) {
      toast.error('Failed to delete item');
    }
  };

  const handleRestore = (item) => {
    // Navigate to the respective feature page
    switch(item.type) {
      case 'document': navigate('/dashboard/upload'); break;
      case 'summary': navigate('/dashboard/summary'); break;
      case 'quiz': 
      case 'quiz_result': navigate('/dashboard/quiz'); break;
      case 'flashcard': navigate('/dashboard/flashcards'); break;
      case 'study_plan': navigate('/dashboard/planner'); break;
      case 'chat': navigate('/dashboard/chat'); break;
      default: break;
    }
  };

  const filters = [
    { id: 'all', label: 'All Activity' },
    { id: 'quiz_result', label: 'Marks & Results' },
    { id: 'document', label: 'Documents' },
    { id: 'summary', label: 'Summaries' },
    { id: 'flashcard', label: 'Flashcards' },
    { id: 'study_plan', label: 'Study Plans' },
    { id: 'chat', label: 'Chats' }
  ];

  const getTypeIcon = (type) => {
    switch (type) {
      case 'document': return <FileText className="text-blue-500" />;
      case 'summary': return <BookOpen className="text-emerald-500" />;
      case 'quiz': 
      case 'quiz_result': return <Award className="text-purple-500" />;
      case 'flashcard': return <Brain className="text-amber-500" />;
      case 'study_plan': return <Calendar className="text-rose-500" />;
      case 'chat': return <MessageSquare className="text-indigo-500" />;
      default: return <Clock className="text-gray-500" />;
    }
  };

  const getTypeBg = (type) => {
    switch (type) {
      case 'document': return 'bg-blue-100 dark:bg-blue-900/30';
      case 'summary': return 'bg-emerald-100 dark:bg-emerald-900/30';
      case 'quiz': 
      case 'quiz_result': return 'bg-purple-100 dark:bg-purple-900/30';
      case 'flashcard': return 'bg-amber-100 dark:bg-amber-900/30';
      case 'study_plan': return 'bg-rose-100 dark:bg-rose-900/30';
      case 'chat': return 'bg-indigo-100 dark:bg-indigo-900/30';
      default: return 'bg-gray-100 dark:bg-gray-900/30';
    }
  };

  const getScoreBadge = (item) => {
    if (item.type !== 'quiz_result' && item.score === undefined) return null;
    const perc = item.percentage ?? 0;
    let badgeClass = 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-700';
    if (perc >= 80) {
      badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700';
    } else if (perc >= 60) {
      badgeClass = 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700';
    }
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass}`}>
        <Award size={12} className="mr-1" />
        {item.score}/{item.total_questions} ({perc}%)
      </span>
    );
  };

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchesSearch = (item.title || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = activeFilter === 'all' || item.type === activeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [history, searchQuery, activeFilter]);

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto h-full flex flex-col space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 shrink-0 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center">
            <Clock className="mr-3 text-indigo-600 dark:text-indigo-400" size={28} />
            Activity & Performance History
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Review past scores, analyze weak areas, and follow targeted improvement advice.</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <input
            type="text"
            placeholder="Search history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl pl-10 pr-4 py-2.5 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex overflow-x-auto pb-2 space-x-2 scrollbar-hide">
        {filters.map(f => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`px-4 py-2 rounded-full whitespace-nowrap font-medium text-sm transition-colors ${
              activeFilter === f.id 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 md:p-6">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="animate-spin text-indigo-600" size={30} />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-60 text-gray-500 dark:text-gray-400">
            <Filter size={48} className="text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-lg font-medium">No activity found.</p>
            <p className="text-sm">Try taking a quiz or adjusting your search query.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((item, idx) => (
              <div 
                key={`${item.type}-${item.id}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-800/80 hover:border-indigo-200 dark:hover:border-indigo-900 transition-all group gap-3"
              >
                <div className="flex items-center space-x-4 overflow-hidden">
                  <div className={`p-3 rounded-full ${getTypeBg(item.type)} shrink-0`}>
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="overflow-hidden">
                    <div className="flex items-center space-x-2 flex-wrap gap-1">
                      <h3 className="font-semibold text-gray-800 dark:text-gray-200 truncate">{item.title || 'Untitled Item'}</h3>
                      {getScoreBadge(item)}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center mt-1">
                      <span className="capitalize mr-2">{item.type.replace('_', ' ')}</span>
                      •
                      <span className="ml-2">
                        {(() => {
                          try {
                            return format(parseISO(item.timestamp), 'MMM d, yyyy h:mm a');
                          } catch {
                            return 'Recent';
                          }
                        })()}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                  {item.type === 'quiz_result' && (
                    <button
                      onClick={() => setSelectedAttempt(item)}
                      className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg text-xs font-semibold flex items-center transition-colors shadow-sm"
                    >
                      <Sparkles size={14} className="mr-1.5 text-indigo-500" />
                      View Improvement Analysis
                    </button>
                  )}

                  <button 
                    onClick={() => handleRestore(item)}
                    title="Open / Retake"
                    className="p-2 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition-colors"
                  >
                    <ExternalLink size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(item)}
                    title="Delete"
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Improvement Analysis & Score Modal */}
      <AnimatePresence>
        {selectedAttempt && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-200 dark:border-gray-700"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/80">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <Award size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{selectedAttempt.title}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Completed on {format(parseISO(selectedAttempt.timestamp), 'MMMM d, yyyy h:mm a')}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedAttempt(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-md"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                
                {/* Score Summary Box */}
                <div className="grid grid-cols-3 gap-4 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-900/50">
                  <div className="text-center border-r border-indigo-100 dark:border-indigo-900/50">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Marks Obtained</span>
                    <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
                      {selectedAttempt.score} <span className="text-sm font-normal text-gray-500">/ {selectedAttempt.total_questions}</span>
                    </p>
                  </div>
                  <div className="text-center border-r border-indigo-100 dark:border-indigo-900/50">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Accuracy</span>
                    <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                      {selectedAttempt.percentage}%
                    </p>
                  </div>
                  <div className="text-center">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Mastery Level</span>
                    <p className="text-lg font-bold text-gray-800 dark:text-gray-200 mt-1.5">
                      {selectedAttempt.performance || 'Completed'}
                    </p>
                  </div>
                </div>

                {/* Targeted Instructions & Advice */}
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-5 rounded-2xl">
                  <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-300 font-bold mb-2">
                    <Sparkles size={18} />
                    <span>Personalized Study Guidance & Next Steps</span>
                  </div>
                  <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                    {selectedAttempt.instruction}
                  </p>
                </div>

                {/* Incorrect Answers & Weak Areas */}
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-gray-100 text-base mb-3 flex items-center">
                    <AlertCircle size={18} className="mr-2 text-rose-500" />
                    Areas to Improve ({selectedAttempt.incorrect_answers?.length || 0} questions missed)
                  </h4>

                  {(!selectedAttempt.incorrect_answers || selectedAttempt.incorrect_answers.length === 0) ? (
                    <div className="text-center py-6 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-500" />
                      <p className="font-bold">Flawless Attempt!</p>
                      <p className="text-xs mt-1">You answered every single question correctly on this quiz.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedAttempt.incorrect_answers.map((item, qIdx) => (
                        <div 
                          key={qIdx}
                          className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 space-y-2"
                        >
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            <span className="text-rose-500 font-bold mr-1.5">#{qIdx + 1}</span> {item.question}
                          </p>
                          <div className="grid sm:grid-cols-2 gap-2 pt-1 text-xs">
                            <div className="p-2.5 rounded-lg bg-rose-100/70 dark:bg-rose-900/30 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800/50 flex items-start">
                              <XCircle size={14} className="mr-1.5 text-rose-500 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold block">Your Answer:</span>
                                <span>{item.user_answer}</span>
                              </div>
                            </div>
                            <div className="p-2.5 rounded-lg bg-emerald-100/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/50 flex items-start">
                              <CheckCircle2 size={14} className="mr-1.5 text-emerald-500 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold block">Correct Answer:</span>
                                <span>{item.correct_answer}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 flex flex-col sm:flex-row justify-between items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedAttempt(null);
                    navigate('/dashboard/summary');
                  }}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Review Document Summary
                </button>
                <button
                  onClick={() => {
                    setSelectedAttempt(null);
                    navigate('/dashboard/quiz');
                  }}
                  className="w-full sm:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center justify-center"
                >
                  <span>Retake / Practice Quiz</span>
                  <ArrowRight size={14} className="ml-1.5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default History;
