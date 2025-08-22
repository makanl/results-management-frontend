import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import api from '../services/api';
import { 
  AcademicCapIcon, 
  UserIcon, 
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import TwoFactorVerification from '../components/TwoFactorVerification';


const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, setTwoFactorSetup, setRequiresTwoFactor } = useAuth();

  // Generate a random OTP secret for new users


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      // Use the new 2FA login endpoint (no fallback)
      const response = await api.post('/result-system/auth/login/', { username, password });
      
      if (response.status === 202) {
        console.log('2FA Response Data:', response.data);
        console.log('Has otp_secret:', !!response.data.otp_secret);
        console.log('Has qr_code:', !!response.data.qr_code);
        console.log('Has user_id:', !!response.data.user_id);
        
        // Check if user needs 2FA setup or already has it configured
        // According to API docs:
        // - If 2FA NOT set up: backend provides otp_secret, qr_code, user_id
        // - If 2FA IS set up: backend provides only user_id
        const needsSetup = response.data.otp_secret && response.data.qr_code;
        
        console.log('Needs setup:', needsSetup);
        

        
        // Store credentials temporarily for 2FA verification attempts
        localStorage.setItem('temp_username', username);
        localStorage.setItem('temp_password', password);
        
        if (needsSetup) {
          console.log('Setting up 2FA setup mode - user needs to scan QR code');
          // 2FA setup required - user needs to scan QR code
          setTwoFactorSetup({
            otp_secret: response.data.otp_secret,
            qr_code: response.data.qr_code,
            user_id: response.data.user_id
          });
        } else {
          console.log('Setting up 2FA verification mode - user already has 2FA configured');
          console.log('=== DEBUG: Storing temp_user_id ===');
          console.log('response.data.user_id:', response.data.user_id);
          console.log('response.data.user_id type:', typeof response.data.user_id);
          console.log('response.data.user_id.toString():', response.data.user_id.toString());
          
          // 2FA verification required - user already has 2FA set up
          setRequiresTwoFactor(true);
          // Store user ID temporarily for 2FA verification
          localStorage.setItem('temp_user_id', response.data.user_id.toString());
          
          console.log('=== DEBUG: After storing temp_user_id ===');
          console.log('localStorage.getItem("temp_user_id"):', localStorage.getItem('temp_user_id'));
        }
      } else {
        // Direct login (shouldn't happen with new API, but handle just in case)
        localStorage.setItem('access', response.data.access);
        localStorage.setItem('refresh', response.data.refresh);
        
        const userResponse = await api.get('/auth/users/me/');
        login(userResponse.data);
        navigate('/');
      }
    } catch (err: any) {
      let errorMessage = 'Invalid credentials. Please try again.';
      if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handle2FASuccess = async () => {
    console.log('2FA Success - getting user info...');
    try {
      // After successful 2FA, get user info and complete login
      const userResponse = await api.get('/auth/users/me/');
      console.log('User info received:', userResponse.data);
      login(userResponse.data);
      console.log('Login successful, navigating to dashboard...');
      navigate('/');
    } catch (err) {
      console.error('Failed to get user info after 2FA:', err);
      setError('Failed to get user information after 2FA verification.');
    }
  };

  const handle2FABack = () => {
    // Get current 2FA state before clearing it
    const currentTwoFactorSetup = useAuth().twoFactorSetup;
    
    // Clear 2FA state and return to login form
    setTwoFactorSetup(null);
    setRequiresTwoFactor(false);
    localStorage.removeItem('temp_user_id');
    localStorage.removeItem('temp_username');
    localStorage.removeItem('temp_password');
    
    // Clear temporary OTP secret if it was generated on frontend
    if (currentTwoFactorSetup?.user_id) {
      localStorage.removeItem(`temp_otp_secret_${currentTwoFactorSetup.user_id}`);
    }
  };

  // Show 2FA verification if needed
  if (useAuth().twoFactorSetup || useAuth().requiresTwoFactor) {
    return (
      <TwoFactorVerification
        onSuccess={handle2FASuccess}
        onBack={handle2FABack}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <div className="text-center mb-8">
            <div className="mx-auto h-20 w-20 bg-gradient-to-br from-blue-600 to-blue-500 rounded-2xl flex items-center justify-center mb-6 shadow-md">
              <AcademicCapIcon className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Welcome Back</h2>
            <p className="text-gray-600">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none transition-colors group-focus-within:text-blue-500">
                  <UserIcon className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500" />
                </span>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-12 pr-4 py-3 w-full rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  placeholder="Enter your username"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none transition-colors group-focus-within:text-blue-500">
                  <LockClosedIcon className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500" />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 pr-12 py-3 w-full rounded-lg border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-blue-500 transition-colors"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4 rounded">
                <p className="text-red-700 text-sm font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;