import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Send, Plus, Trash2, Edit2, 
  Menu, X, Bot, User, Loader2, FileText, ChevronRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../utils/axios';
import { motion, AnimatePresence } from 'framer-motion';

const SafeMarkdown = ({ content }) => {
  if (!content) return null;
  return (
    <div className="markdown-body text-sm md:text-base whitespace-pre-wrap leading-relaxed">
      {content}
    </div>
  );
};

const AIChat = () => {
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showDocModal, setShowDocModal] = useState(false);
  const [documents, setDocuments] = useState([]);
  
  const messagesEndRef = useRef(null);

  // Fetch initial data
  useEffect(() => {
    fetchSessions();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/chat/sessions');
      const sessionList = res.data?.sessions || [];
      setSessions(sessionList);
      if (sessionList.length > 0 && !currentSession) {
        handleSelectSession(sessionList[0]);
      }
    } catch (error) {
      console.error('Failed to load chat sessions:', error);
    }
  };

  const fetchDocuments = async () => {
    try {
      const res = await api.get('/documents');
      setDocuments(res.data?.documents || []);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleSelectSession = async (session) => {
    if (!session?.id) return;
    setCurrentSession(session);
    try {
      const res = await api.get(`/chat/sessions/${session.id}`);
      setMessages(res.data?.messages || []);
      if (window.innerWidth < 1024) setIsSidebarOpen(false);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const handleNewChat = () => {
    fetchDocuments();
    setShowDocModal(true);
  };

  const createNewChat = async (docId) => {
    try {
      toast.loading('Initializing chat context...', { id: 'createChat' });
      const res = await api.post('/chat/sessions', { document_id: docId });
      setSessions([res.data.session, ...sessions]);
      setCurrentSession(res.data.session);
      setMessages([]);
      setShowDocModal(false);
      toast.success('Chat created!', { id: 'createChat' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create chat', { id: 'createChat' });
    }
  };

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation();
    try {
      await api.delete(`/chat/sessions/${id}`);
      setSessions(sessions.filter(s => s.id !== id));
      if (currentSession?.id === id) {
        setCurrentSession(null);
        setMessages([]);
      }
      toast.success('Chat deleted');
    } catch (error) {
      toast.error('Failed to delete chat');
    }
  };

  const handleRenameSession = async (e, session) => {
    e.stopPropagation();
    const newTitle = prompt('Enter new chat title:', session.title);
    if (newTitle && newTitle.trim() !== '') {
      try {
        await api.put(`/chat/sessions/${session.id}`, { title: newTitle });
        setSessions(sessions.map(s => s.id === session.id ? { ...s, title: newTitle } : s));
        if (currentSession?.id === session.id) {
          setCurrentSession({ ...currentSession, title: newTitle });
        }
        toast.success('Chat renamed');
      } catch (error) {
        toast.error('Failed to rename chat');
      }
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !currentSession || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    
    const newUserMsgObj = {
      id: Date.now(),
      role: 'user',
      content: userMsg,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, newUserMsgObj]);
    setIsLoading(true);

    try {
      const res = await api.post(`/chat/sessions/${currentSession.id}/message`, {
        content: userMsg
      });
      setMessages(prev => [...prev, res.data.message]);
      
      // Move this session to top of list
      setSessions(prev => {
        const idx = prev.findIndex(s => s.id === currentSession.id);
        if (idx > 0) {
          const updated = [...prev];
          const [moved] = updated.splice(idx, 1);
          return [moved, ...updated];
        }
        return prev;
      });
    } catch (error) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m.id !== newUserMsgObj.id)); // rollback
      setInput(userMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedPrompts = [
    "Summarize the main concepts.",
    "What are the key takeaways?",
    "Explain this document simply.",
    "Generate some practice questions."
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col absolute lg:relative z-20 h-full shadow-xl lg:shadow-none"
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="font-semibold text-gray-800 dark:text-gray-200">Chat History</h2>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4">
              <button
                onClick={handleNewChat}
                className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl transition-colors shadow-sm font-medium"
              >
                <Plus size={20} />
                <span>New Chat</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {sessions.map(session => (
                <div
                  key={session.id}
                  onClick={() => handleSelectSession(session)}
                  className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                    currentSession?.id === session.id 
                      ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' 
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700/50 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <MessageSquare size={18} className="flex-shrink-0" />
                    <span className="truncate font-medium text-sm">{session.title}</span>
                  </div>
                  
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => handleRenameSession(e, session)}
                      className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-white dark:hover:bg-gray-600"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteSession(e, session.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-white dark:hover:bg-gray-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {sessions.length === 0 && (
                <div className="text-center text-gray-500 dark:text-gray-400 mt-10 text-sm">
                  No chats yet. Start a new one!
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-gray-900 relative w-full">
        {/* Header */}
        <header className="h-16 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 flex items-center px-4 shrink-0 shadow-sm z-10 w-full">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 mr-3 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
          >
            <Menu size={20} />
          </button>
          {currentSession ? (
            <div className="flex flex-col overflow-hidden max-w-[calc(100%-3rem)]">
              <h1 className="font-semibold text-gray-800 dark:text-gray-100 truncate">{currentSession.title}</h1>
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center truncate">
                <FileText size={12} className="mr-1 flex-shrink-0" /> <span className="truncate">Document: {currentSession.document_name || 'Unknown'}</span>
              </span>
            </div>
          ) : (
            <h1 className="font-semibold text-gray-800 dark:text-gray-100">AI Study Tutor</h1>
          )}
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 w-full">
          {!currentSession ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto px-4">
              <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center mb-6">
                <Bot size={40} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-3">
                How can I help you study today?
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-8">
                Select an existing chat from the sidebar or start a new one by choosing a document to analyze.
              </p>
              <button
                onClick={handleNewChat}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl shadow-md transition-transform hover:scale-105 font-medium flex items-center"
              >
                <Plus size={20} className="mr-2" />
                Start a New Chat
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto">
               <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center mb-4">
                <Bot size={32} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-6">Start the conversation</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {suggestedPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInput(prompt);
                    }}
                    className="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-left hover:border-indigo-500 hover:shadow-md transition-all group"
                  >
                    <p className="text-gray-700 dark:text-gray-300 font-medium">{prompt}</p>
                    <div className="flex items-center text-indigo-600 dark:text-indigo-400 mt-2 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      Use this prompt <ChevronRight size={16} className="ml-1" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6 pb-4">
              {messages.map((msg, idx) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={msg.id || idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white ml-3' 
                        : 'bg-emerald-500 text-white mr-3'
                    }`}>
                      {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    
                    <div className={`p-4 rounded-2xl overflow-x-auto ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-sm shadow-md'
                        : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-tl-sm shadow-sm prose dark:prose-invert max-w-none'
                    }`}>
                      {msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <SafeMarkdown content={msg.content} />
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="flex max-w-[75%] flex-row">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                      <Bot size={16} />
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-tl-sm flex items-center space-x-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        {currentSession && (
          <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 w-full shrink-0">
            <div className="max-w-4xl mx-auto">
              <form onSubmit={handleSendMessage} className="relative flex items-end shadow-sm border border-gray-300 dark:border-gray-600 rounded-2xl bg-gray-50 dark:bg-gray-900 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-all">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="Ask a question about your document..."
                  className="w-full max-h-32 bg-transparent p-4 pr-12 focus:outline-none resize-none text-gray-800 dark:text-gray-200 text-sm md:text-base"
                  rows={1}
                  style={{ minHeight: '56px' }}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 bottom-2 p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white rounded-xl transition-colors disabled:cursor-not-allowed"
                >
                  {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                </button>
              </form>
              <div className="text-center mt-2">
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  AI responses may not always be 100% accurate. Verify important information with your document.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Document Selection Modal */}
      <AnimatePresence>
        {showDocModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Select Document for Chat</h3>
                <button 
                  onClick={() => setShowDocModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto flex-1">
                {documents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <FileText size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                    <p>No documents found.</p>
                    <p className="text-sm mt-2">Please upload a document first to start a chat.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.map(doc => (
                      <button
                        key={doc.id}
                        onClick={() => createNewChat(doc.id)}
                        className="w-full text-left p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all flex items-center space-x-3 group"
                      >
                        <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2 rounded-lg text-indigo-600 dark:text-indigo-400">
                          <FileText size={24} />
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <h4 className="font-medium text-gray-800 dark:text-gray-200 truncate">{doc.original_filename}</h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(doc.upload_date).toLocaleDateString()} • {(doc.file_size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        <ChevronRight size={20} className="text-gray-300 group-hover:text-indigo-500 transition-colors" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIChat;
