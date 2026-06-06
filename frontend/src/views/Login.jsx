import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';

export default function Login({ setUser }) {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleSuccess = async (credentialResponse) => {
    setChecking(true);
    setError(null);

    try {
      // Decode the JWT to get user info
      const decoded = jwtDecode(credentialResponse.credential);
      const { sub, email: gEmail, name, picture } = decoded;

      // Check if user already exists in our database
      const res = await fetch(`/api/user/check?google_sub=${encodeURIComponent(sub)}`);

      if (res.ok) {
        // Returning user — skip onboarding
        const existingUser = await res.json();
        const fullUser = {
          googleSub: sub,
          email: existingUser.email || gEmail,
          name: existingUser.name || name,
          picture,
          role: existingUser.role,
          hostel: existingUser.hostel || null,
          roomNo: existingUser.room_no || null,
          phone: existingUser.phone || null,
          defaultAddress: existingUser.full_address || null,
          delivery_mode: existingUser.delivery_mode || null,
          store_type: existingUser.store_type || null,
          is_online: existingUser.is_online || false
        };
        setUser(fullUser);
        sessionStorage.setItem('campxpress_user', JSON.stringify(fullUser));

        // Route to the correct dashboard
        if (fullUser.role === 'STUDENT') navigate('/student');
        else if (fullUser.role === 'VENDOR') navigate('/vendor');
        else if (fullUser.role === 'DELIVERY_AGENT') navigate('/delivery');
      } else if (res.status === 404) {
        // New user — go to onboarding
        const newUser = {
          googleSub: sub,
          email: gEmail,
          name,
          picture,
          role: null,
        };
        setUser(newUser);
        navigate('/onboarding');
      } else {
        throw new Error('Server error checking user');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to sign in');
    } finally {
      setChecking(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google Sign-In failed. Please try again.');
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      if (isRegistering) {
        const newUser = {
          googleSub: null,
          email,
          password,
          name: '',
          picture: null,
          role: null,
        };
        setUser(newUser);
        navigate('/onboarding');
      } else {
        const res = await fetch('/api/user/login_email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        if (res.ok) {
          const existingUser = await res.json();
          const fullUser = {
            googleSub: existingUser.google_sub || null,
            email: existingUser.email,
            name: existingUser.name,
            picture: null,
            role: existingUser.role,
            hostel: existingUser.hostel || null,
            roomNo: existingUser.room_no || null,
            phone: existingUser.phone || null,
            defaultAddress: existingUser.full_address || null,
            delivery_mode: existingUser.delivery_mode || null,
            store_type: existingUser.store_type || null,
            is_online: existingUser.is_online || false
          };
          setUser(fullUser);
          sessionStorage.setItem('campxpress_user', JSON.stringify(fullUser));
          if (fullUser.role === 'STUDENT') navigate('/student');
          else if (fullUser.role === 'VENDOR') navigate('/vendor');
          else if (fullUser.role === 'DELIVERY_AGENT') navigate('/delivery');
        } else if (res.status === 404) {
          setError('User not found. Please create an account.');
        } else if (res.status === 401) {
          setError('Invalid email or password.');
        } else {
          setError('Login failed. Please try again.');
        }
      }
    } catch (err) {
      console.error('Email login error:', err);
      setError(err.message || 'Failed to sign in');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fcf9f2] py-12 px-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-[#e5dfd3] overflow-hidden">
        
        {/* Header */}
        <div className="bg-[#502314] text-white p-8 text-center relative">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-600 rounded-full blur-3xl opacity-30"></div>
          <div className="relative z-10">
            <h1 className="text-4xl font-black tracking-tighter italic">
              <span className="text-orange-500">Camp</span>Xpress
            </h1>
            <p className="text-orange-200 mt-2 text-sm font-medium">IIT Guwahati's Delivery Engine</p>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {/* Tabs */}
          <div className="flex rounded-xl bg-gray-100 p-1">
            <button 
              onClick={() => {setIsRegistering(false); setError(null);}}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${!isRegistering ? 'bg-white shadow text-[#502314]' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => {setIsRegistering(true); setError(null);}}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${isRegistering ? 'bg-white shadow text-[#502314]' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#502314] mb-1">Email</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-gray-50 font-medium transition"
                placeholder="you@iitg.ac.in"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#502314] mb-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-gray-50 font-medium transition"
                placeholder="••••••••"
              />
            </div>
            
            <button 
              type="submit"
              disabled={checking}
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold transition shadow-md hover:-translate-y-0.5 flex items-center justify-center"
            >
              {checking ? (
                <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span>
              ) : (
                isRegistering ? 'Continue Registration' : 'Sign In'
              )}
            </button>
          </form>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          )}

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-400 text-sm font-medium">OR</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              theme="outline"
              size="large"
              shape="pill"
              text={isRegistering ? "signup_with" : "continue_with"}
              width="320"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
