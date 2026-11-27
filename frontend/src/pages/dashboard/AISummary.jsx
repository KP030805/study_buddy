import React, { useState, useEffect, useRef } from 'react';
import { FileText, Wand2, Copy, Download, RefreshCw, AlertCircle, ChevronDown, CheckCircle2, ListChecks, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import html2pdf from 'html2pdf.js';

const AISummary = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [summary, setSummary] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const summaryRef = useRef(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      setDocuments(response.data.documents);
    } catch (error) {
      toast.error('Failed to load documents');
    }
  };

  const handleDocumentSelect = async (docId) => {
    setSelectedDocId(docId);
    setIsDropdownOpen(false);
    setSummary(null);
    
    try {
      const response = await api.get(`/summaries/document/${docId}`);
      if (response.data.summary) {
        setSummary(response.data.summary);
      }
    } catch (error) {
      if (error.response?.status !== 404) {
        console.error('Error fetching existing summary:', error);
      }
    }
  };

  const generateSummary = async (force = false) => {
    if (!selectedDocId) {
      toast.error('Please select a document first');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await api.post('/summaries/generate', {
        document_id: selectedDocId,
        force: force
      });
      setSummary(response.data.summary);
      toast.success(force ? 'Summary regenerated successfully!' : 'Summary generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate summary');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!summary) return;
    
    const textToCopy = `
Executive Summary:
${summary.executive_summary}

Key Concepts:
${summary.key_concepts.join('\n- ')}

Important Points:
${summary.important_points.join('\n- ')}

Quick Revision Notes:
${summary.revision_notes.join('\n- ')}
    `.trim();

    navigator.clipboard.writeText(textToCopy);
    toast.success('Summary copied to clipboard!');
  };

  const handleExportPDF = () => {
    if (!summaryRef.current) return;
    
    const selectedDoc = documents.find(d => d.id === selectedDocId);
    const filename = selectedDoc ? `Summary_${selectedDoc.original_filename}.pdf` : 'AI_Summary.pdf';
    
    const opt = {
      margin: 10,
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    toast.loading('Generating PDF...', { id: 'pdf-export' });
    html2pdf().set(opt).from(summaryRef.current).save().then(() => {
      toast.success('PDF exported successfully!', { id: 'pdf-export' });
    });
  };

  const selectedDocument = documents.find(d => d.id === selectedDocId);

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">AI Summary</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Generate comprehensive structured summaries from your uploaded documents using StudyBuddy AI.</p>
      </div>

      {/* Control Panel */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        
        {/* Custom Dropdown */}
        <div className="relative w-full sm:w-96">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Document</label>
          <div 
            className="relative cursor-pointer bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg p-3 flex justify-between items-center"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <span className="truncate text-gray-900 dark:text-gray-100">
              {selectedDocument ? selectedDocument.original_filename : 'Choose a document...'}
            </span>
            <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </div>
          
          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto"
              >
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <div 
                      key={doc.id}
                      className="p-3 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer flex items-center border-b border-gray-100 dark:border-gray-700 last:border-0"
                      onClick={() => handleDocumentSelect(doc.id)}
                    >
                      <FileText className="w-4 h-4 text-gray-400 mr-2" />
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

        <button
          onClick={() => generateSummary(false)}
          disabled={!selectedDocId || isGenerating}
          className={`flex items-center px-6 py-3 mt-5 rounded-lg text-white font-medium transition-all ${
            !selectedDocId || isGenerating 
              ? 'bg-blue-400 cursor-not-allowed' 
              : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'
          }`}
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Wand2 className="w-5 h-5 mr-2" />
              {summary ? 'Regenerate' : 'Generate Summary'}
            </>
          )}
        </button>
      </div>

      {/* Generating State */}
      {isGenerating && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 shadow-sm border border-gray-200 dark:border-gray-800 text-center">
          <div className="inline-block p-4 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-4 animate-pulse">
            <Wand2 className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">StudyBuddy AI is analyzing your document...</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">This may take a few moments depending on the size of your document. We are extracting the most important concepts and notes.</p>
          
          <div className="mt-8 space-y-4 max-w-2xl mx-auto">
            <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse w-5/6 mx-auto"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse w-4/6 mx-auto"></div>
          </div>
        </div>
      )}

      {/* Summary Display */}
      {!isGenerating && summary && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Action Bar */}
          <div className="flex justify-end space-x-3">
            <button 
              onClick={handleCopy}
              className="flex items-center px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <Copy className="w-4 h-4 mr-2" /> Copy text
            </button>
            <button 
              onClick={handleExportPDF}
              className="flex items-center px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" /> Export PDF
            </button>
          </div>

          {/* PDF Content Wrapper */}
          <div ref={summaryRef} className="space-y-6 bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 print-wrapper">
            
            <div className="border-b border-gray-200 dark:border-gray-800 pb-6 mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Document Summary</h1>
              <p className="text-gray-500 dark:text-gray-400">Based on: {selectedDocument?.original_filename}</p>
            </div>

            {/* Executive Summary */}
            <div className="mb-8">
              <h3 className="flex items-center text-xl font-bold text-gray-900 dark:text-white mb-4">
                <BookOpen className="w-6 h-6 text-blue-500 mr-2" />
                Executive Summary
              </h3>
              <div className="prose dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed bg-blue-50 dark:bg-blue-900/10 p-6 rounded-xl border border-blue-100 dark:border-blue-800/30">
                {summary.executive_summary.split('\n').map((paragraph, i) => (
                  <p key={i} className={i !== 0 ? 'mt-4' : ''}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Key Concepts */}
              <div>
                <h3 className="flex items-center text-lg font-bold text-gray-900 dark:text-white mb-4">
                  <CheckCircle2 className="w-5 h-5 text-purple-500 mr-2" />
                  Key Concepts
                </h3>
                <div className="flex flex-wrap gap-2">
                  {summary.key_concepts.map((concept, index) => (
                    <span 
                      key={index} 
                      className="px-3 py-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-lg text-sm font-medium border border-purple-200 dark:border-purple-800/50"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>

              {/* Important Points */}
              <div>
                <h3 className="flex items-center text-lg font-bold text-gray-900 dark:text-white mb-4">
                  <AlertCircle className="w-5 h-5 text-amber-500 mr-2" />
                  Important Points
                </h3>
                <ul className="space-y-3">
                  {summary.important_points.map((point, index) => (
                    <li key={index} className="flex items-start">
                      <span className="flex-shrink-0 w-1.5 h-1.5 mt-2 rounded-full bg-amber-500 mr-3"></span>
                      <span className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Quick Revision Notes */}
            <div className="pt-6 mt-6 border-t border-gray-200 dark:border-gray-800">
              <h3 className="flex items-center text-lg font-bold text-gray-900 dark:text-white mb-4">
                <ListChecks className="w-5 h-5 text-emerald-500 mr-2" />
                Quick Revision Notes
              </h3>
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 border border-gray-100 dark:border-gray-700">
                <ul className="space-y-4">
                  {summary.revision_notes.map((note, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs mt-0.5">
                        {index + 1}
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">{note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Empty State */}
      {!isGenerating && !summary && selectedDocId && (
        <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <Wand2 className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">Ready to Summarize</h3>
          <p className="text-gray-500 dark:text-gray-400">Click the "Generate Summary" button above to get started.</p>
        </div>
      )}
    </div>
  );
};

export default AISummary;
