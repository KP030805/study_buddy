import React, { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'

// Lazy loading pages for performance optimization
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const LandingPage = lazy(() => import('./pages/LandingPage'))
const DashboardOverview = lazy(() => import('./pages/dashboard/DashboardOverview'))
const UploadNotes = lazy(() => import('./pages/dashboard/UploadNotes'))
const AISummary = lazy(() => import('./pages/dashboard/AISummary'))
const QuizGenerator = lazy(() => import('./pages/dashboard/QuizGenerator'))
const Flashcards = lazy(() => import('./pages/dashboard/Flashcards'))
const AIChat = lazy(() => import('./pages/dashboard/AIChat'))
const StudyPlanner = lazy(() => import('./pages/dashboard/StudyPlanner'))
const History = lazy(() => import('./pages/dashboard/History'))
const Profile = lazy(() => import('./pages/dashboard/Profile'))

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 transition-colors duration-300">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
  </div>
)

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-300">
          <Toaster position="top-right" />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }>
                <Route index element={<DashboardOverview />} />
                <Route path="upload" element={<UploadNotes />} />
                <Route path="summary" element={<AISummary />} />
                <Route path="quiz" element={<QuizGenerator />} />
                <Route path="flashcards" element={<Flashcards />} />
                <Route path="chat" element={<AIChat />} />
                <Route path="planner" element={<StudyPlanner />} />
                <Route path="history" element={<History />} />
                <Route path="profile" element={<Profile />} />
              </Route>
            </Routes>
          </Suspense>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App
