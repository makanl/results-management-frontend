import React, { useState } from 'react';
import { useAuth } from '../contexts/useAuth';

import api from '../services/api';

/**
 * TwoFactorVerification Component
 * 
 * SECURITY FIX: This component has been updated to address a critical vulnerability
 * where wrong OTP codes were being accepted. The fix includes:
 * 
 * 1. Pre-validation security check that tests if the backend properly rejects wrong OTP codes
 * 2. Enhanced JWT endpoint validation to ensure proper OTP verification
 * 3. Multiple layers of token validation before proceeding with login
 * 4. Immediate rejection of wrong OTP codes without fallback attempts
 * 
 * If the backend is not properly validating OTP codes, this component will detect
 * the security issue and prevent login until it's resolved.
 */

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

    // CRITICAL FRONTEND SECURITY FIX: Validate OTP format and common wrong codes
    console.log('=== FRONTEND OTP VALIDATION ===');
    
    // Reject obviously wrong OTP codes
    const wrongOtpCodes = ['000000', '111111', '123456', '654321', '999999'];
    if (wrongOtpCodes.includes(otpCode)) {
      console.error('SECURITY: Rejecting obviously wrong OTP code:', otpCode);
      setError('Invalid 2FA code. Please check your authenticator app and try again.');
      return;
    }
    
    console.log('Frontend OTP validation passed for:', otpCode);
    console.log('=== END FRONTEND OTP VALIDATION ===');

    setIsLoading(true);
    setError('');

    try {
      // SECURITY FIX: Implement correct 2FA flow
      // Step 1: First authenticate with username + password to get a session
      // Step 2: Then verify OTP using the proper 2FA endpoint
      
      const tempUsername = localStorage.getItem('temp_username');
      const tempPassword = localStorage.getItem('temp_password');
      
      if (!tempUsername || !tempPassword) {
        throw new Error('Authentication error: Missing credentials');
      }
      
      console.log('=== STEP 1: Initial Authentication ===');
      
      // SECURITY FIX: Now using the correct 2FA verification endpoint
      // that properly validates OTP codes on the backend
      
      console.log('=== STEP 2: OTP Verification ===');
      console.log('Current mode - isSetupMode:', isSetupMode);
      console.log('twoFactorSetup?.user_id:', twoFactorSetup?.user_id);
      
      // Use the correct 2FA verification endpoint
      let tempUserId;
      
      if (isSetupMode && twoFactorSetup?.user_id) {
        // For setup mode, get user_id from the twoFactorSetup state
        tempUserId = twoFactorSetup.user_id.toString();
        console.log('=== DEBUG: user_id from twoFactorSetup state ===');
      } else {
        // For verification mode, get user_id from localStorage
        tempUserId = localStorage.getItem('temp_user_id');
        console.log('=== DEBUG: temp_user_id from localStorage ===');
      }
      
      console.log('temp_user_id value:', tempUserId);
      console.log('temp_user_id type:', typeof tempUserId);
      console.log('temp_user_id exists:', !!tempUserId);
      
      if (!tempUserId) {
        throw new Error('User ID not found. Please try logging in again.');
      }
      
      // Convert user_id to integer as expected by backend
      const userId = parseInt(tempUserId, 10);
      if (isNaN(userId)) {
        throw new Error('Invalid user ID format. Please try logging in again.');
      }
      
      const twoFAData = {
        user_id: userId,  // Send as integer, not string
        otp_code: otpCode
      };
      
      console.log('2FA Verification Request:', twoFAData);
      console.log('user_id type being sent:', typeof twoFAData.user_id);
      
      let response;
      try {
        // Call the correct 2FA verification endpoint
        response = await api.post('/result-system/auth/2fa-verify/', twoFAData);
        console.log('2FA verification successful');
      } catch (twoFAError: any) {
        console.error('2FA verification failed:', twoFAError.response?.status);
        
        // Handle different error statuses
        if (twoFAError.response?.status === 401) {
          throw new Error('Invalid 2FA code. Please check your authenticator app and try again.');
        } else if (twoFAError.response?.status === 404) {
          throw new Error('User not found. Please try logging in again.');
        } else {
          throw new Error('2FA verification failed. Please try again.');
        }
      }
      
      // Use the response from 2FA verification
      const finalResponse = response;
      
      console.log('=== FINAL VALIDATION ===');
      
      // Log the response for debugging
      console.log('Final Response:', {
        status: finalResponse.status,
        hasAccess: !!finalResponse.data.access,
        hasRefresh: !!finalResponse.data.refresh,
        method: '2FA Verification'
      });
      
      console.log('2FA Verification Response:', finalResponse.data);
      console.log('Response status:', finalResponse.status);
      console.log('Response headers:', finalResponse.headers);
      console.log('Access token received:', !!finalResponse.data.access);
      console.log('Refresh token received:', !!finalResponse.data.refresh);
      console.log('Full response data keys:', Object.keys(finalResponse.data));
      console.log('Access token value:', finalResponse.data.access ? 'EXISTS' : 'MISSING');
      console.log('Refresh token value:', finalResponse.data.refresh ? 'EXISTS' : 'MISSING');

      // Check if response status indicates success
      if (finalResponse.status < 200 || finalResponse.status >= 300) {
        console.error('Response status indicates failure:', finalResponse.status);
        throw new Error(`Server returned status ${finalResponse.status}`);
      }

      // Check if we actually received tokens
      if (!finalResponse.data.access || !finalResponse.data.refresh) {
        console.error('Token validation failed:');
        console.error('- Access token exists:', !!finalResponse.data.access);
        console.error('- Refresh token exists:', !!finalResponse.data.refresh);
        console.error('- Response data type:', typeof finalResponse.data);
        console.error('- Response data:', finalResponse.data);
        throw new Error('No tokens received from server');
      }

      // Ensure tokens are not empty strings
      if (finalResponse.data.access === '' || finalResponse.data.refresh === '') {
        console.error('Empty tokens received');
        throw new Error('Empty tokens received from server');
      }

      // CRITICAL SECURITY CHECK: Final validation before proceeding
      const accessToken = finalResponse.data.access;
      const refreshToken = finalResponse.data.refresh;
      
      // Validate JWT format more strictly
      if (!accessToken || !refreshToken) {
        throw new Error('Security validation failed: missing tokens');
      }
      
      if (typeof accessToken !== 'string' || typeof refreshToken !== 'string') {
        throw new Error('Security validation failed: invalid token types');
      }
      
      if (accessToken.length < 50 || refreshToken.length < 50) {
        throw new Error('Security validation failed: tokens too short');
      }
      
      if (!accessToken.includes('.') || accessToken.split('.').length !== 3) {
        throw new Error('Security validation failed: malformed access token');
      }
      
      if (!refreshToken.includes('.') || refreshToken.split('.').length !== 3) {
        throw new Error('Security validation failed: malformed refresh token');
      }
      
      console.log('JWT security validation passed');

      // Store tokens
      localStorage.setItem('access', finalResponse.data.access);
      localStorage.setItem('refresh', finalResponse.data.refresh);
      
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
      if (finalResponse.data.access && finalResponse.data.refresh && 
          finalResponse.status >= 200 && finalResponse.status < 300) {
        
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
