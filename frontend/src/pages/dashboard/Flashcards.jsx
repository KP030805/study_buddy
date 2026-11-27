import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Wand2, ChevronDown, RefreshCw, Layers, Trash2, ArrowRight, ArrowLeft, Shuffle, BookOpen, ChevronRight, X, CheckCircle2 } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const Flashcards = () => {
  const [currentView, setCurrentView] = useState('list');
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [activeSet, setActiveSet] = useState(null);
  
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [studyCards, setStudyCards] = useState([]);

  useEffect(() => {
    fetchFlashcardSets();
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      setDocuments(response.data.documents);
    } catch (error) {
      console.error('Failed to load documents', error);
    }
  };

  const fetchFlashcardSets = async () => {
    try {
      const response = await api.get('/flashcards');
      setFlashcardSets(response.data.flashcard_sets);
    } catch (error) {
      toast.error('Failed to load flashcard sets');
    }
  };

  const generateFlashcards = async () => {
    if (!selectedDocId) {
      toast.error('Please select a document first');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await api.post('/flashcards/generate', {
        document_id: selectedDocId
      });
      toast.success('Flashcards generated successfully!');
      fetchFlashcardSets();
      startStudyMode(response.data.flashcard_set);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate flashcards');
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteFlashcardSet = async (setId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this flashcard set?')) return;
    
    try {
      await api.delete(`/flashcards/${setId}`);
      toast.success('Flashcard set deleted');
      fetchFlashcardSets();
    } catch (error) {
      toast.error('Failed to delete flashcard set');
    }
  };

  const startStudyMode = (fcSet) => {
    setActiveSet(fcSet);
    setStudyCards([...fcSet.cards]);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setCurrentView('study');
  };

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev + 1) % studyCards.length);
    }, 150);
  };

  const handlePrevious = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev === 0 ? studyCards.length - 1 : prev - 1));
    }, 150);
  };

  const handleShuffle = () => {
    setIsFlipped(false);
    setTimeout(() => {
      const shuffled = [...studyCards].sort(() => Math.random() - 0.5);
      setStudyCards(shuffled);
      setCurrentCardIndex(0);
      toast.success('Deck shuffled!');
    }, 150);
  };

  const selectedDocument = documents.find(d => d.id === selectedDocId);

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Flashcards</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Master key concepts with AI-generated flippable study cards.</p>
        </div>
      </div>

      {currentView === 'list' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Your Decks</h3>
            <button 
              onClick={() => setCurrentView('setup')}
              className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              <Wand2 className="w-4 h-4 mr-2" /> Generate New Deck
            </button>
          </div>
          
          {flashcardSets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {flashcardSets.map((set) => (
                <div 
                  key={set.id}
                  onClick={() => startStudyMode(set)}
                  className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all cursor-pointer group flex flex-col h-full"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
                      <Layers className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <button 
                      onClick={(e) => deleteFlashcardSet(set.id, e)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 flex-1">
                    {set.title}
                  </h4>
                  
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-800">
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {set.cards.length} cards
                    </span>
                    <span className="flex items-center text-sm font-medium text-blue-600 dark:text-blue-400 group-hover:underline">
                      Study Now <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 text-center border border-dashed border-gray-300 dark:border-gray-700">
              <Layers className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No Flashcards Yet</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">Generate your first deck of AI flashcards from your uploaded study materials.</p>
              <button 
                onClick={() => setCurrentView('setup')}
                className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-md transition-all"
              >
                <Wand2 className="w-5 h-5 mr-2" /> Create Flashcards
              </button>
            </div>
          )}
        </div>
      )}

      {currentView === 'setup' && (
        <div className="max-w-2xl mx-auto">
          <button 
            onClick={() => setCurrentView('list')}
            className="flex items-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6 font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Decks
          </button>
          
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-800">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-4">
                <Wand2 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Generate Flashcards</h3>
              <p className="text-gray-500 dark:text-gray-400 mt-2">Select a document and StudyBuddy AI will extract the key concepts into study cards.</p>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Select Study Material</label>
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

              <button
                onClick={generateFlashcards}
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
                    Generating Cards...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-6 h-6 mr-2" />
                    Generate Flashcards
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {currentView === 'study' && activeSet && studyCards.length > 0 && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
            <button 
              onClick={() => setCurrentView('list')}
              className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="text-center flex-1 mx-4">
              <h3 className="font-bold text-gray-900 dark:text-white truncate">{activeSet.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Card {currentCardIndex + 1} of {studyCards.length}</p>
            </div>
            <button 
              onClick={handleShuffle}
              className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
              title="Shuffle Deck"
            >
              <Shuffle className="w-6 h-6" />
            </button>
          </div>

          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mb-8">
            <motion.div 
              className="bg-blue-600 dark:bg-blue-500 h-1.5 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentCardIndex + 1) / studyCards.length) * 100}%` }}
            />
          </div>

          <div 
            className="relative w-full aspect-[4/3] sm:aspect-[16/9] perspective-1000 cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div
              className="w-full h-full relative preserve-3d"
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <div 
                className="absolute w-full h-full backface-hidden bg-white dark:bg-gray-900 rounded-3xl shadow-lg border-2 border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center p-8 sm:p-12 text-center"
                style={{ backfaceVisibility: 'hidden' }}
              >
                <span className="absolute top-6 left-6 text-sm font-bold text-gray-400 uppercase tracking-widest">Question</span>
                <BookOpen className="w-12 h-12 text-blue-500/20 absolute top-6 right-6" />
                <h2 className="text-2xl sm:text-4xl font-bold text-gray-900 dark:text-white leading-tight">
                  {studyCards[currentCardIndex].front}
                </h2>
                <span className="absolute bottom-6 text-sm text-gray-400 animate-pulse">Click to flip</span>
              </div>

              <div 
                className="absolute w-full h-full backface-hidden bg-blue-50 dark:bg-blue-900/20 rounded-3xl shadow-lg border-2 border-blue-200 dark:border-blue-800/50 flex flex-col items-center justify-center p-8 sm:p-12 text-center"
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              >
                <span className="absolute top-6 left-6 text-sm font-bold text-blue-500 uppercase tracking-widest">Answer</span>
                <CheckCircle2 className="w-12 h-12 text-blue-500/20 absolute top-6 right-6" />
                <p className="text-xl sm:text-3xl font-medium text-gray-800 dark:text-gray-200 leading-relaxed overflow-y-auto">
                  {studyCards[currentCardIndex].back}
                </p>
              </div>
            </motion.div>
          </div>

          <div className="flex justify-center items-center gap-6 mt-8">
            <button
              onClick={handlePrevious}
              className="p-4 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-700 shadow-sm transition-all"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-20 text-center">
              Navigate
            </span>
            <button
              onClick={handleNext}
              className="p-4 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-700 shadow-sm transition-all"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Flashcards;
