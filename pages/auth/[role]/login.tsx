/**
 * Role-based Login Page
 * Supports OTP (phone) and Email+Password login flows
 */

import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { UserRole } from '@prisma/client';
import AuthLayout from '../../../components/Auth/AuthLayout';
import RoleSwitch from '../../../components/Auth/RoleSwitch';
import OTPForm from '../../../components/Auth/OTPForm';
import PasswordForm from '../../../components/Auth/PasswordForm';
import { apiCall } from '../../../lib/auth-client';
import { useAuth } from '../../../contexts/AuthContext';
import toast from 'react-hot-toast';

const roleLoginMethods: Record<UserRole, { otp: boolean; password: boolean }> = {
  farmer: { otp: true, password: false },
  ricemiller: { otp: true, password: true },
  driver: { otp: true, password: false },
  admin: { otp: true, password: true },
  superadmin: { otp: true, password: true },
};

export default function LoginPage() {
  const router = useRouter();
  const { role } = router.query;
  const currentRole = (role as UserRole) || 'farmer';
  const { login } = useAuth();

  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'input' | 'otp'>('input');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [devOTP, setDevOTP] = useState<string | null>(null);

  const methods = roleLoginMethods[currentRole];

  const handleSendOTP = async () => {
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }

    setIsLoading(true);
    setError('');
    setDevOTP(null);
    try {
      const response = await apiCall<{ message: string; otp?: string; note?: string }>('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, role: currentRole }),
      });
      setStep('otp');
      // If OTP is returned (development mode), store it for display
      if (response.otp) {
        setDevOTP(response.otp);
        toast.success('OTP sent! Check the OTP box below for development mode.');
      } else {
        toast.success('OTP sent to your phone');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (otp: string) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await apiCall<{ accessToken: string; refreshToken: string }>(
        '/api/auth/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify({ phone, otp, role: currentRole }),
        }
      );

      login(response.accessToken, response.refreshToken, response.user);
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
      toast.error(err.message || 'Invalid OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async (email: string, password: string) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await apiCall<{ accessToken: string; refreshToken: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password, role: currentRole }),
        }
      );

      login(response.accessToken, response.refreshToken, response.user);
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
      toast.error(err.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title={`Sign in as ${currentRole.charAt(0).toUpperCase() + currentRole.slice(1)}`}
      subtitle="Welcome back! Please sign in to continue"
    >
      <RoleSwitch currentRole={currentRole} mode="login" />

      {/* Login method selector */}
      {methods.otp && methods.password && (
        <div className="mt-6 flex gap-4">
          <button
            type="button"
            onClick={() => {
              setLoginMethod('otp');
              setStep('input');
              setError('');
            }}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
              loginMethod === 'otp'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Phone OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMethod('password');
              setStep('input');
              setError('');
            }}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
              loginMethod === 'password'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Email & Password
          </button>
        </div>
      )}

      {/* OTP Flow */}
      {loginMethod === 'otp' && (
        <div className="mt-8">
          {step === 'input' ? (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                />
              </div>
              {error && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}
              <button
                onClick={handleSendOTP}
                disabled={isLoading || phone.length !== 10}
                className="w-full btn-primary disabled:opacity-50"
              >
                {isLoading ? 'Sending...' : 'Send OTP'}
              </button>
            </div>
          ) : (
            <OTPForm
              phone={phone}
              onOTPSubmit={handleVerifyOTP}
              onResendOTP={handleSendOTP}
              isLoading={isLoading}
              error={error}
              devOTP={devOTP}
            />
          )}
        </div>
      )}

      {/* Password Flow */}
      {loginMethod === 'password' && (
        <div className="mt-8">
          <PasswordForm
            onSubmit={handlePasswordLogin}
            isLoading={isLoading}
            error={error}
          />
        </div>
      )}

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Don't have an account?{' '}
          <a
            href={`/auth/${currentRole}/signup`}
            className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500"
          >
            Sign up
          </a>
        </p>
      </div>
    </AuthLayout>
  );
}

