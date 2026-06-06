import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './views/Login';
import Onboarding from './views/Onboarding';
import StudentMenu from './components/StudentMenu';
import VendorDashboard from './components/VendorDashboard';
import DeliveryDashboard from './views/DeliveryDashboard';
import Navbar from './components/Navbar';
import OrderTracker from './views/OrderTracker';
import Profile from './views/Profile';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore user session from sessionStorage on mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('campxpress_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.role) {
          setUser(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to restore session:', e);
      sessionStorage.removeItem('campxpress_user');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('campxpress_user');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#fcf9f2]">
        <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#fcf9f2] font-sans text-slate-800 flex flex-col">
        {user && <Navbar user={user} />}
        
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={
              user && user.role 
                ? <Navigate to={user.role === 'STUDENT' ? '/student' : user.role === 'VENDOR' ? '/vendor' : '/delivery'} />
                : <Navigate to="/login" />
            } />
            <Route path="/login" element={
              user && user.role 
                ? <Navigate to={user.role === 'STUDENT' ? '/student' : user.role === 'VENDOR' ? '/vendor' : '/delivery'} />
                : <Login setUser={setUser} />
            } />
            <Route path="/onboarding" element={<Onboarding user={user} setUser={setUser} />} />
            <Route path="/student" element={user && user.role === 'STUDENT' ? <StudentMenu user={user} /> : <Navigate to="/login" />} />
            <Route path="/vendor" element={user && user.role === 'VENDOR' ? <VendorDashboard user={user} setUser={setUser} onLogout={handleLogout} /> : <Navigate to="/login" />} />
            <Route path="/delivery" element={user && user.role === 'DELIVERY_AGENT' ? <DeliveryDashboard user={user} setUser={setUser} onLogout={handleLogout} /> : <Navigate to="/login" />} />
            <Route path="/track/:orderId" element={<OrderTracker />} />
            <Route path="/profile" element={user ? <Profile user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          </Routes>
        </main>
        
        <footer className="text-center py-8 text-slate-500 text-sm font-medium mt-auto bg-white border-t border-slate-200">
          Made with ❤️ by <a href="https://www.linkedin.com/in/ayusrajj" target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:text-orange-700 hover:underline font-bold transition">Ayush Raj, IIT Guwahati</a>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
