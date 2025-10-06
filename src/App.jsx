import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./Components/Navbar";
import RegisterPerson from "./Components/RegisterPerson";
import DetectAndRecognize from "./Components/DetectAndRecognize";
import HomePage from "./Components/HomePage";
import Dashboard from "./Components/Dashboard";
import AuthPage from "./Components/AuthPage";

// Token verification hook
const useTokenVerification = () => {
  const navigate = useNavigate();
  const [isVerified, setIsVerified] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('token');
      
      // If no token exists, redirect to login
      if (!token) {
        console.log('No token found, redirecting to login');
        setIsVerified(false);
        setIsChecking(false);
        setShowMessage(true);
        
        // Redirect after showing message for 2 seconds
        setTimeout(() => {
          navigate('/');
        }, 2000);
        return;
      }

      try {
        const response = await fetch('http://localhost:8000/verify-token', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          console.log('Token is valid');
          setIsVerified(true);
        } else {
          // Token is invalid or expired
          console.log('Token verification failed, removing token and redirecting');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setIsVerified(false);
          setShowMessage(true);
          
          // Redirect after showing message for 2 seconds
          setTimeout(() => {
            navigate('/');
          }, 2000);
        }
      } catch (error) {
        console.error('Token verification error:', error);
        // Network error or server down - remove token to be safe
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsVerified(false);
        setShowMessage(true);
        
        // Redirect after showing message for 2 seconds
        setTimeout(() => {
          navigate('/');
        }, 1000);
      } finally {
        setIsChecking(false);
      }
    };

    verifyToken();
  }, [navigate]);

  return { isVerified, isChecking, showMessage };
};

// Protected Route component
const ProtectedRoute = ({ children }) => {
  const { isVerified, isChecking, showMessage } = useTokenVerification();
  const location = useLocation();

  // Show loading while checking token
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // If not verified and trying to access protected route, show message with countdown
  if (!isVerified && location.pathname !== '/' && showMessage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md mx-4">
          <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg shadow-lg">
            <div className="flex items-center justify-center mb-3">
              <svg className="w-8 h-8 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p className="font-bold text-lg">Authentication Required</p>
            </div>
            <p className="mb-2">Your session has expired or you are not authenticated.</p>
            <p className="text-sm mb-3">Redirecting to login page in 1 second ...</p>
            <div className="w-full bg-red-200 rounded-full h-2">
              <div className="bg-red-500 h-2 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If verified, show the protected content
  if (isVerified) {
    return children;
  }

  // Default fallback - should not reach here normally
  return null;
};

function AppContent() {
  const location = useLocation();
  const hideNavbar = location.pathname === '/';

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        {/* Public route - no protection needed */}
        <Route path="/" element={<AuthPage />} />
        
        {/* Protected routes */}
        <Route 
          path="/home" 
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/register" 
          element={
            <ProtectedRoute>
              <RegisterPerson />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/detect" 
          element={
            <ProtectedRoute>
              <DetectAndRecognize />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;