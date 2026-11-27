import React, { useState, useEffect } from 'react';
import { 
  Calendar, CheckCircle, Clock, BookOpen, 
  Trash2, Plus, Loader2, Target, ChevronRight, X
} from 'lucide-react';
import { format, parseISO, addDays, isSameDay } from 'date-fns';
import { toast } from 'react-hot-toast';
import api from '../../utils/axios';
import { motion, AnimatePresence } from 'framer-motion';

const StudyPlanner = () => {
  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [dailyHours, setDailyHours] = useState('2');

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await api.get('/planner');
      setPlans(res.data?.plans || []);
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Session expired. Please log in again.');
      } else {
        toast.error(error.response?.data?.error || error.response?.data?.details || 'Failed to load study plans');
      }
    }
  };

  const loadPlanDetails = async (planId) => {
    try {
      const res = await api.get(`/planner/${planId}`);
      setActivePlan(res.data.plan);
    } catch (error) {
      toast.error('Failed to load plan details');
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!subject || !examDate || !dailyHours) return;

    setIsLoading(true);
    toast.loading('Generating optimal study plan...', { id: 'createPlan' });
    
    try {
      const res = await api.post('/planner', {
        subject,
        exam_date: examDate,
        daily_hours: dailyHours
      });
      setPlans([res.data.plan, ...plans]);
      setShowCreateModal(false);
      
      // Reset form
      setSubject('');
      setExamDate('');
      setDailyHours('2');
      
      toast.success('Study plan created!', { id: 'createPlan' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create plan', { id: 'createPlan' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePlan = async (e, planId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this plan?')) return;

    try {
      await api.delete(`/planner/${planId}`);
      setPlans(plans.filter(p => p.id !== planId));
      if (activePlan?.id === planId) setActivePlan(null);
      toast.success('Plan deleted');
    } catch (error) {
      toast.error('Failed to delete plan');
    }
  };

  const handleToggleTask = async (taskId, currentStatus) => {
    // Optimistic update
    const originalTasks = [...activePlan.tasks];
    
    setActivePlan({
      ...activePlan,
      tasks: activePlan.tasks.map(t => 
        t.id === taskId ? { ...t, is_completed: !currentStatus } : t
      )
    });

    try {
      await api.put(`/planner/tasks/${taskId}`, { is_completed: !currentStatus });
      // update plans list progress
      fetchPlans();
    } catch (error) {
      // Revert on error
      setActivePlan({ ...activePlan, tasks: originalTasks });
      toast.error('Failed to update task');
    }
  };

  // Group tasks by date
  const groupedTasks = activePlan?.tasks?.reduce((acc, task) => {
    const date = task.date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(task);
    return acc;
  }, {}) || {};

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto h-full flex flex-col space-y-6">
      
      {/* Header */}
      <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center">
            <Calendar className="mr-3 text-indigo-600 dark:text-indigo-400" size={28} />
            Study Planner
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Organize your schedule and crush your exams.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium flex items-center transition-colors shadow-sm"
        >
          <Plus size={20} className="mr-2" />
          Create Plan
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-full min-h-0">
        
        {/* Sidebar: List of Plans */}
        <div className="lg:w-1/3 flex flex-col space-y-4 shrink-0 overflow-y-auto pr-2 pb-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Your Plans</h2>
          
          {plans.length === 0 ? (
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-8 border-2 border-dashed border-gray-200 dark:border-gray-700 text-center flex flex-col items-center">
              <Target size={40} className="text-gray-400 dark:text-gray-500 mb-4" />
              <p className="text-gray-600 dark:text-gray-400 font-medium">No active study plans.</p>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="mt-4 text-indigo-600 hover:text-indigo-700 font-medium text-sm"
              >
                Create your first one!
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {plans.map(plan => (
                <div 
                  key={plan.id}
                  onClick={() => loadPlanDetails(plan.id)}
                  className={`bg-white dark:bg-gray-800 rounded-2xl p-5 border cursor-pointer transition-all shadow-sm relative group ${
                    activePlan?.id === plan.id 
                      ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-md' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100 flex items-center">
                      <BookOpen size={18} className="mr-2 text-indigo-500" />
                      {plan.subject}
                    </h3>
                    <button 
                      onClick={(e) => handleDeletePlan(e, plan.id)}
                      className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  
                  <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center space-x-4 mb-4">
                    <span className="flex items-center"><Clock size={14} className="mr-1"/> {plan.daily_hours}h / day</span>
                    <span className="flex items-center"><Calendar size={14} className="mr-1"/> Exam: {format(parseISO(plan.exam_date), 'MMM d, yyyy')}</span>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs mb-1 font-medium text-gray-600 dark:text-gray-300">
                      <span>Progress</span>
                      <span>{Math.round(plan.progress || 0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out" 
                        style={{ width: `${plan.progress || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Area: Plan Details & Tasks */}
        <div className="lg:w-2/3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col min-h-[500px] overflow-hidden">
          {!activePlan ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500 dark:text-gray-400">
              <Calendar size={60} className="mb-4 text-gray-300 dark:text-gray-600" />
              <h3 className="text-xl font-medium text-gray-800 dark:text-gray-200 mb-2">Select a Plan</h3>
              <p>Click on a study plan from the sidebar to view its daily schedule and track your progress.</p>
            </div>
          ) : (
            <>
              {/* Active Plan Header */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{activePlan.subject} Schedule</h2>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Exam Date: <span className="font-semibold text-gray-700 dark:text-gray-300">{format(parseISO(activePlan.exam_date), 'MMMM d, yyyy')}</span>
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Tasks</div>
                  <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                    {activePlan.tasks.filter(t => t.is_completed).length} / {activePlan.tasks.length}
                  </div>
                </div>
              </div>

              {/* Tasks List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {Object.keys(groupedTasks).sort().map((dateStr, idx) => {
                  const tasks = groupedTasks[dateStr];
                  const dateObj = parseISO(dateStr);
                  const isToday = isSameDay(dateObj, new Date());
                  
                  return (
                    <div key={dateStr} className="relative">
                      {/* Timeline dot & line */}
                      <div className="absolute left-0 top-2 bottom-[-2rem] w-px bg-gray-200 dark:bg-gray-700 ml-2.5"></div>
                      
                      <div className="flex items-start mb-4">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center z-10 shrink-0 mt-0.5 ${
                          isToday ? 'bg-indigo-600 ring-4 ring-indigo-100 dark:ring-indigo-900' : 'bg-gray-300 dark:bg-gray-600'
                        }`}>
                          <div className="w-2 h-2 rounded-full bg-white"></div>
                        </div>
                        <h3 className={`ml-4 font-bold text-lg ${
                          isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-800 dark:text-gray-200'
                        }`}>
                          {format(dateObj, 'EEEE, MMM d')}
                          {isToday && <span className="ml-2 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 py-1 px-2 rounded-full uppercase tracking-wider font-bold">Today</span>}
                        </h3>
                      </div>

                      <div className="ml-9 space-y-3">
                        {tasks.map(task => (
                          <div 
                            key={task.id}
                            onClick={() => handleToggleTask(task.id, task.is_completed)}
                            className={`flex items-center p-4 rounded-xl border cursor-pointer transition-all ${
                              task.is_completed 
                                ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50' 
                                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 hover:shadow-sm'
                            }`}
                          >
                            <button className={`shrink-0 mr-4 transition-colors ${
                              task.is_completed ? 'text-emerald-500' : 'text-gray-300 dark:text-gray-600 hover:text-indigo-500'
                            }`}>
                              <CheckCircle size={24} className={task.is_completed ? 'fill-emerald-100 dark:fill-emerald-900/50' : ''} />
                            </button>
                            
                            <div className="flex-1">
                              <h4 className={`font-semibold ${
                                task.is_completed ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-800 dark:text-gray-200'
                              }`}>
                                {task.title}
                              </h4>
                              <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1 space-x-3">
                                <span className="flex items-center"><Clock size={12} className="mr-1"/> {task.duration_minutes} min</span>
                                <span className={`px-2 py-0.5 rounded-md capitalize font-medium ${
                                  task.task_type === 'revision' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' : 
                                  task.task_type === 'weekly' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400' :
                                  'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                                }`}>
                                  {task.task_type}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center">
                  <Target className="mr-2 text-indigo-600" size={24} /> Generate Plan
                </h3>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleCreatePlan} className="p-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject / Topic</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="e.g. Advanced Biology"
                    className="w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={examDate}
                    onChange={e => setExamDate(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Daily Study Hours</label>
                  <div className="flex items-center space-x-4">
                    <input
                      type="range"
                      min="0.5"
                      max="8"
                      step="0.5"
                      value={dailyHours}
                      onChange={e => setDailyHours(e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-indigo-600"
                    />
                    <span className="font-bold text-lg text-indigo-600 dark:text-indigo-400 w-12 text-center">
                      {dailyHours}h
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>Generating Magic...</span>
                      </>
                    ) : (
                      <>
                        <Calendar size={20} />
                        <span>Generate Plan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StudyPlanner;
