import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, ChevronDown, Wand2, Clock, CheckCircle2, XCircle, ChevronRight, ChevronLeft, RefreshCw, Trophy, FileText, AlertCircle, History } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const QuizGenerator = () => {
  const [currentView, setCurrentView] = useState('setup');
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const [quiz, setQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(600);
  const [timeSpent, setTimeSpent] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchDocuments();
  }, []);

  useEffect(() => {
    let timer;
    if (currentView === 'active' && timeRemaining > 0) {
      timer = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
        setTimeSpent((prev) => prev + 1);
      }, 1000);
    } else if (timeRemaining === 0 && currentView === 'active') {
      handleSubmitQuiz();
    }
    return () => clearInterval(timer);
  }, [currentView, timeRemaining]);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      setDocuments(response.data.documents);
    } catch (error) {
      toast.error('Failed to load documents');
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await api.get('/quizzes/history');
      setHistory(response.data.history);
      setCurrentView('history');
    } catch (error) {
      toast.error('Failed to load quiz history');
    }
  };

  const generateQuiz = async () => {
    if (!selectedDocId) {
      toast.error('Please select a document first');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await api.post('/quizzes/generate', {
        document_id: selectedDocId,
        difficulty: difficulty
      });
      setQuiz(response.data.quiz);
      setCurrentQuestionIndex(0);
      setUserAnswers({});
      setTimeRemaining(600);
      setTimeSpent(0);
      setCurrentView('active');
      toast.success('Quiz generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate quiz');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswerChange = (questionId, value) => {
    setUserAnswers({
      ...userAnswers,
      [questionId]: value
    });
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitting(true);
    try {
      const response = await api.post(`/quizzes/${quiz.id}/submit`, {
        answers: userAnswers,
        time_spent_seconds: timeSpent
      });
      setResults(response.data);
      setCurrentView('results');
      toast.success('Quiz submitted!');
    } catch (error) {
      toast.error('Failed to submit quiz');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const selectedDocument = documents.find(d => d.id === selectedDocId);

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Quiz Generator</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Test your knowledge with AI-generated quizzes based on your study materials.</p>
        </div>
        {currentView !== 'history' && (
          <button 
            onClick={fetchHistory}
            className="flex items-center text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            <History className="w-4 h-4 mr-1" /> View History
          </button>
        )}
      </div>

      {currentView === 'setup' && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-800">
          <div className="max-w-2xl mx-auto space-y-8">
            
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">1. Select Study Material</label>
              <div className="relative">
                <div 
                  className="relative cursor-pointer bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl p-4 flex justify-between items-center transition-colors hover:border-blue-400 dark:hover:border-blue-500"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                >
                  <div className="flex items-center">
                    <FileText className="w-5 h-5 text-gray-400 mr-3" />
                    <span className="truncate text-gray-900 dark:text-gray-100 font-medium">
                      {selectedDocument ? selectedDocument.original_filename : 'Choose a document...'}
                    </span>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </div>
                
                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl max-h-60 overflow-auto"
                    >
                      {documents.length > 0 ? (
                        documents.map((doc) => (
                          <div 
                            key={doc.id}
                            className="p-4 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer flex items-center border-b border-gray-100 dark:border-gray-700 last:border-0 transition-colors"
                            onClick={() => { setSelectedDocId(doc.id); setIsDropdownOpen(false); }}
                          >
                            <FileText className="w-5 h-5 text-gray-400 mr-3" />
                            <span className="truncate text-gray-800 dark:text-gray-200">{doc.original_filename}</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-gray-500">No documents found. Upload some first.</div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">2. Select Difficulty</label>
              <div className="grid grid-cols-3 gap-4">
                {['Easy', 'Medium', 'Hard'].map((level) => (
                  <button
                    key={level}
                    onClick={() => setDifficulty(level)}
                    className={`py-3 px-4 rounded-xl border-2 font-medium transition-all ${
                      difficulty === level 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 shadow-sm' 
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={generateQuiz}
              disabled={!selectedDocId || isGenerating}
              className={`w-full flex items-center justify-center py-4 rounded-xl text-white font-bold text-lg transition-all ${
                !selectedDocId || isGenerating 
                  ? 'bg-blue-400 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-blue-500/25'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-6 h-6 mr-2 animate-spin" />
                  Generating Your Quiz...
                </>
              ) : (
                <>
                  <Wand2 className="w-6 h-6 mr-2" />
                  Generate Quiz
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {currentView === 'active' && quiz && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-800 sticky top-4 z-10 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white truncate max-w-md">{quiz.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Difficulty: {quiz.difficulty}</p>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="flex items-center bg-blue-50 dark:bg-blue-900/30 px-4 py-2 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
                <span className={`font-mono font-bold text-lg ${timeRemaining < 60 ? 'text-red-500' : 'text-blue-700 dark:text-blue-300'}`}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Progress</span>
                <p className="font-bold text-gray-900 dark:text-white">{currentQuestionIndex + 1} of {quiz.questions.length}</p>
              </div>
            </div>
          </div>

          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <motion.div 
              className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentQuestionIndex) / quiz.questions.length) * 100}%` }}
            />
          </div>

          <motion.div 
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-800 min-h-[400px] flex flex-col"
          >
            <div className="mb-8 flex-1">
              <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs font-bold rounded-lg uppercase tracking-wider mb-4">
                {quiz.questions[currentQuestionIndex].type === 'mcq' ? 'Multiple Choice' : 
                 quiz.questions[currentQuestionIndex].type === 'tf' ? 'True / False' : 'Short Answer'}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white leading-relaxed">
                {quiz.questions[currentQuestionIndex].question_text}
              </h2>
            </div>

            <div className="space-y-3 mb-8">
              {quiz.questions[currentQuestionIndex].type === 'mcq' && quiz.questions[currentQuestionIndex].options.map((option, idx) => (
                <label 
                  key={idx} 
                  className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    userAnswers[quiz.questions[currentQuestionIndex].id] === option
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <input 
                    type="radio" 
                    name={`question-${quiz.questions[currentQuestionIndex].id}`}
                    value={option}
                    checked={userAnswers[quiz.questions[currentQuestionIndex].id] === option}
                    onChange={(e) => handleAnswerChange(quiz.questions[currentQuestionIndex].id, e.target.value)}
                    className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-gray-300 mr-4"
                  />
                  <span className={`text-lg ${userAnswers[quiz.questions[currentQuestionIndex].id] === option ? 'font-semibold text-blue-900 dark:text-blue-100' : 'text-gray-700 dark:text-gray-300'}`}>
                    {option}
                  </span>
                </label>
              ))}

              {quiz.questions[currentQuestionIndex].type === 'tf' && ['True', 'False'].map((option, idx) => (
                <label 
                  key={idx} 
                  className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    userAnswers[quiz.questions[currentQuestionIndex].id] === option
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <input 
                    type="radio" 
                    name={`question-${quiz.questions[currentQuestionIndex].id}`}
                    value={option}
                    checked={userAnswers[quiz.questions[currentQuestionIndex].id] === option}
                    onChange={(e) => handleAnswerChange(quiz.questions[currentQuestionIndex].id, e.target.value)}
                    className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-gray-300 mr-4"
                  />
                  <span className={`text-lg ${userAnswers[quiz.questions[currentQuestionIndex].id] === option ? 'font-semibold text-blue-900 dark:text-blue-100' : 'text-gray-700 dark:text-gray-300'}`}>
                    {option}
                  </span>
                </label>
              ))}

              {quiz.questions[currentQuestionIndex].type === 'short' && (
                <textarea
                  rows="3"
                  placeholder="Type your answer here..."
                  value={userAnswers[quiz.questions[currentQuestionIndex].id] || ''}
                  onChange={(e) => handleAnswerChange(quiz.questions[currentQuestionIndex].id, e.target.value)}
                  className="w-full p-4 border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-0 text-lg resize-none"
                />
              )}
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-gray-100 dark:border-gray-800 mt-auto">
              <button
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className={`flex items-center px-5 py-2.5 rounded-lg font-medium transition-colors ${
                  currentQuestionIndex === 0
                    ? 'text-gray-400 bg-gray-100 dark:bg-gray-800 cursor-not-allowed'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700'
                }`}
              >
                <ChevronLeft className="w-5 h-5 mr-1" /> Previous
              </button>
              
              {currentQuestionIndex === quiz.questions.length - 1 ? (
                <button
                  onClick={handleSubmitQuiz}
                  disabled={isSubmitting}
                  className="flex items-center px-6 py-2.5 rounded-lg font-bold text-white bg-green-600 hover:bg-green-700 shadow-md transition-colors"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Quiz'}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="flex items-center px-5 py-2.5 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-md transition-colors"
                >
                  Next <ChevronRight className="w-5 h-5 ml-1" />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {currentView === 'results' && results && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8"
        >
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-800 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-6">
              <Trophy className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Quiz Completed!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8">You spent {formatTime(results.time_spent_seconds)} on this quiz.</p>
            
            <div className="flex justify-center items-end gap-2 mb-8">
              <span className="text-6xl font-black text-blue-600 dark:text-blue-500">{results.score}</span>
              <span className="text-2xl font-bold text-gray-400 dark:text-gray-600 mb-2">/ {results.total}</span>
            </div>

            <div className="flex justify-center gap-4">
              <button 
                onClick={() => {
                  setUserAnswers({});
                  setCurrentQuestionIndex(0);
                  setTimeRemaining(600);
                  setTimeSpent(0);
                  setCurrentView('active');
                }}
                className="px-6 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Retake Quiz
              </button>
              <button 
                onClick={() => setCurrentView('setup')}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold text-white shadow-md transition-colors"
              >
                Create New Quiz
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Detailed Review</h3>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {Object.entries(results.graded_answers).map(([qId, ansData], idx) => (
                <div key={qId} className="p-6 sm:p-8">
                  <div className="flex items-start gap-4">
                    <div className="mt-1 flex-shrink-0">
                      {ansData.is_correct ? (
                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 dark:text-white text-lg mb-4">
                        <span className="text-gray-400 mr-2">{idx + 1}.</span>
                        {ansData.question_text}
                      </p>
                      
                      <div className="space-y-3 bg-gray-50 dark:bg-gray-800/30 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Your Answer:</span>
                          <span className={`text-base font-semibold ${ansData.is_correct ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {ansData.user_answer || '(No answer provided)'}
                          </span>
                        </div>
                        
                        {!ansData.is_correct && (
                          <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Correct Answer:</span>
                            <span className="text-base font-semibold text-green-600 dark:text-green-400">
                              {ansData.correct_answer}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {currentView === 'history' && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Quiz History</h3>
            <button 
              onClick={() => setCurrentView('setup')}
              className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Back to Generator
            </button>
          </div>
          
          {history.length > 0 ? (
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {history.map((attempt) => (
                <div key={attempt.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">{attempt.quiz_title}</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center">
                      <Clock className="w-3 h-3 mr-1" /> {new Date(attempt.completed_at).toLocaleDateString()} &middot; {formatTime(attempt.time_spent_seconds)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-bold text-lg">
                      {attempt.score}/{attempt.total_questions}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-gray-500">
              <History className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-700 mb-4" />
              <p>You haven't taken any quizzes yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuizGenerator;
