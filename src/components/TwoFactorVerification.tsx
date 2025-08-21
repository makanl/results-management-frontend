import React, { useState } from 'react';
import { useAuth } from '../contexts/useAuth';

import api from '../services/api';

interface TwoFactorVerificationProps {
  onSuccess: () => void;
  onBack: () => void;
}

const TwoFactorVerification: React.FC<TwoFactorVerificationProps> = ({ onSuccess, onBack }) => {
  const { twoFactorSetup, requiresTwoFactor, clearTwoFactorState } = useAuth();
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSetupMode, setIsSetupMode] = useState(false);

  // Check if we're in setup mode or verification mode
  React.useEffect(() => {
    if (twoFactorSetup) {
      setIsSetupMode(true);
    } else if (requiresTwoFactor) {
      setIsSetupMode(false);
    }
  }, [twoFactorSetup, requiresTwoFactor]);

  const handleSetupComplete = (e: React.FormEvent) => {
    e.preventDefault(); // Prevent form submission
    // After user scans QR code and enters first code, we need to verify it
    if (otpCode.trim()) {
      // Call handleVerifyCode directly without fake event
      handleVerifyCode();
    }
  };

  const handleVerifyCode = async (e?: React.FormEvent) => {
    // Prevent default only if event exists
    if (e) {
      e.preventDefault();
    }
    
    // Prevent multiple submissions
    if (isLoading) {
      console.log('Already processing, ignoring duplicate submission');
      return;
    }


    
    if (!otpCode.trim()) {
      setError('Please enter the 6-digit code from your authenticator app');
      return;
    }

    // Basic OTP code validation
    if (otpCode.trim().length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // For setup mode: include otp_secret
      // For verification mode: don't include otp_secret (user already has 2FA configured)
      const requestData: any = {
        user_id: twoFactorSetup?.user_id || (requiresTwoFactor ? localStorage.getItem('temp_user_id') : null),
        otp_code: otpCode
      };
      
      // Only include otp_secret if we're in setup mode (user doesn't have 2FA configured yet)
      if (twoFactorSetup?.otp_secret) {
        requestData.otp_secret = twoFactorSetup.otp_secret;
      }
      

      
      console.log('2FA Verification Request:', requestData);
      console.log('Mode:', twoFactorSetup ? 'Setup' : 'Verification');
      console.log('Request URL:', '/result-system/auth/2fa-verify/');
      console.log('Request method:', 'POST');
      
      // Use hybrid approach: Try JWT endpoint first, then fallback to 2FA endpoint
      // The 2FA endpoint requires authentication, but JWT endpoint doesn't
      const tempUsername = localStorage.getItem('temp_username');
      const tempPassword = localStorage.getItem('temp_password');
      
      let response;
      if (tempUsername && tempPassword) {
        console.log('Trying JWT login with 2FA code...');
        const jwtRequestData = {
          username: tempUsername,
          password: tempPassword,
          otp_code: otpCode
        };
        
        try {
          response = await api.post('/auth/jwt/create/', jwtRequestData);
          console.log('JWT login with 2FA succeeded!');
        } catch (jwtError: any) {
          console.log('JWT with 2FA failed, trying 2FA endpoint...');
          // Fallback to 2FA endpoint (but this will likely fail due to auth requirement)
          try {
            response = await api.post('/result-system/auth/2fa-verify/', requestData);
            console.log('2FA endpoint succeeded (unexpected)');
          } catch (fallbackError: any) {
            console.error('Both endpoints failed - this is expected for wrong OTP codes');
            throw jwtError; // Throw the original JWT error for better error messages
          }
        }
      } else {
        // No stored credentials, try 2FA endpoint directly (will likely fail)
        console.log('No stored credentials, trying 2FA endpoint directly...');
        response = await api.post('/result-system/auth/2fa-verify/', requestData);
      }
      
      // Log the response for debugging
      console.log('Final Response:', {
        status: response.status,
        hasAccess: !!response.data.access,
        hasRefresh: !!response.data.refresh,
        endpoint: tempUsername ? 'JWT' : '2FA'
      });
      
      console.log('2FA Verification Response:', response.data);
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      console.log('Access token received:', !!response.data.access);
      console.log('Refresh token received:', !!response.data.refresh);
      console.log('Full response data keys:', Object.keys(response.data));
      console.log('Access token value:', response.data.access ? 'EXISTS' : 'MISSING');
      console.log('Refresh token value:', response.data.refresh ? 'EXISTS' : 'MISSING');

      // Check if response status indicates success
      if (response.status < 200 || response.status >= 300) {
        console.error('Response status indicates failure:', response.status);
        throw new Error(`Server returned status ${response.status}`);
      }

      // Check if we actually received tokens
      if (!response.data.access || !response.data.refresh) {
        console.error('Token validation failed:');
        console.error('- Access token exists:', !!response.data.access);
        console.error('- Refresh token exists:', !!response.data.refresh);
        console.error('- Response data type:', typeof response.data);
        console.error('- Response data:', response.data);
        throw new Error('No tokens received from server');
      }

      // Ensure tokens are not empty strings
      if (response.data.access === '' || response.data.refresh === '') {
        console.error('Empty tokens received');
        throw new Error('Empty tokens received from server');
      }

      // Store tokens
      localStorage.setItem('access', response.data.access);
      localStorage.setItem('refresh', response.data.refresh);
      
      console.log('Tokens stored in localStorage');

      // Clear 2FA state
      clearTwoFactorState();
      localStorage.removeItem('temp_user_id');
      localStorage.removeItem('temp_username');
      localStorage.removeItem('temp_password');
      
      // Clear temporary OTP secret if it was generated on frontend
      if (twoFactorSetup?.otp_secret) {
        localStorage.removeItem(`temp_otp_secret_${twoFactorSetup.user_id}`);
      }

      // Success - redirect or call onSuccess
      console.log('Calling onSuccess callback...');
      
      // Final validation before calling onSuccess
      if (response.data.access && response.data.refresh && 
          response.status >= 200 && response.status < 300) {
        
        console.log('Final validation passed, proceeding with login...');
        onSuccess();
      } else {
        console.error('Final validation failed, not calling onSuccess');
        throw new Error('Final validation failed');
      }
    } catch (err: any) {
      console.error('2FA Verification Error:', err);
      console.error('Error Response:', err.response);
      console.error('Error Data:', err.response?.data);
      console.error('Error Status:', err.response?.status);
      
      let errorMessage = 'Failed to verify 2FA code';
      if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      console.error('Setting error message:', errorMessage);
      setError(errorMessage);
      
      // Also log the current error state to see if it's being set
      setTimeout(() => {
        console.log('Current error state after setting:', error);
      }, 100);
      
      // CRITICAL: Ensure we never proceed with success when there's an error
      console.error('Error occurred, NOT calling onSuccess - security maintained');
      return; // Exit early, don't proceed with success flow
    } finally {
      setIsLoading(false);
    }
  };

  if (isSetupMode && twoFactorSetup) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            <div className="text-center mb-8">
              <div className="mx-auto h-20 w-20 bg-gradient-to-br from-blue-600 to-blue-500 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                <svg className="h-10 w-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Set Up 2FA</h2>
              <p className="text-gray-600">Scan the QR code with your authenticator app</p>
            </div>

            <div className="space-y-6">
              {/* QR Code */}
              <div className="flex justify-center">
                <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                  <img 
                    src={twoFactorSetup.qr_code} 
                    alt="2FA QR Code" 
                    className="w-48 h-48"
                  />
                </div>
              </div>

              {/* Manual Secret */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">Manual entry secret:</p>
                <code className="text-xs bg-white p-2 rounded border block font-mono break-all">
                  {twoFactorSetup.otp_secret}
                </code>
              </div>

              {/* Instructions */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold text-blue-800 mb-2">Instructions:</h4>
                <ol className="text-sm text-blue-700 space-y-1">
                  <li>1. Download an authenticator app (Google Authenticator, Authy, etc.)</li>
                  <li>2. Scan the QR code above or manually enter the secret</li>
                  <li>3. Enter the 6-digit code from your app below</li>
                </ol>
              </div>

              {/* OTP Code Input */}
              <form onSubmit={handleSetupComplete} className="space-y-4">
                <div>
                  <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
                    6-Digit Code
                  </label>
                  <input
                    id="otp"
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl font-mono tracking-widest"
                    placeholder="000000"
                    maxLength={6}
                    required
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || otpCode.length !== 6}
                  className="w-full bg-blue-600 text-white font-medium py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Verifying...' : 'Complete Setup'}
                </button>
              </form>

              <button
                onClick={onBack}
                className="w-full bg-gray-500 text-white font-medium py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isSetupMode && requiresTwoFactor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            <div className="text-center mb-8">
              <div className="mx-auto h-20 w-20 bg-gradient-to-br from-green-600 to-green-500 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                <svg className="h-10 w-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">2FA Verification</h2>
              <p className="text-gray-600">Enter the 6-digit code from your authenticator app</p>
            </div>

            <form onSubmit={handleVerifyCode} className="space-y-6">
              <div>
                <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
                  6-Digit Code
                </label>
                <input
                  id="otp"
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl font-mono tracking-widest"
                  placeholder="000000"
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || otpCode.length !== 6}
                className="w-full bg-blue-600 text-white font-medium py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Verifying...' : 'Verify & Login'}
              </button>

              <button
                onClick={onBack}
                className="w-full bg-gray-500 text-white font-medium py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Back to Login
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default TwoFactorVerification;
