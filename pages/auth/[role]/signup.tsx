/**
 * Role-based Signup Page
 * Handles signup for all roles: farmer, ricemiller, driver, admin, superadmin
 * Role-specific fields and validation
 */

import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { UserRole } from '@prisma/client';
import AuthLayout from '../../../components/Auth/AuthLayout';
import RoleSwitch from '../../../components/Auth/RoleSwitch';
import OTPForm from '../../../components/Auth/OTPForm';
import PasswordForm from '../../../components/Auth/PasswordForm';
import KYCUpload from '../../../components/KYCUpload';
import { apiCall } from '../../../lib/auth-client';
import { useAuth } from '../../../contexts/AuthContext';
import toast from 'react-hot-toast';

const roleFields: Record<UserRole, { phone: boolean; email: boolean; password: boolean }> = {
  farmer: { phone: true, email: false, password: false },
  ricemiller: { phone: true, email: true, password: true },
  driver: { phone: true, email: false, password: false },
  admin: { phone: true, email: true, password: true },
  superadmin: { phone: true, email: true, password: true },
};

export default function SignupPage() {
  const router = useRouter();
  const { role } = router.query;
  const currentRole = (role as UserRole) || 'farmer';
  const { login } = useAuth();
  const { login } = useAuth();

  const [step, setStep] = useState<'phone' | 'otp' | 'details' | 'kyc'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formData, setFormData] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [devOTP, setDevOTP] = useState<string | null>(null);

  const roleConfig = roleFields[currentRole];

  const handleSendOTP = async () => {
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
      const response = await apiCall<{ accessToken: string; refreshToken: string; needsDetails: boolean; user?: any }>(
        '/api/auth/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify({ phone, otp, role: currentRole }),
        }
      );

      // Store token and update auth context
      if (response.user) {
        login(response.accessToken, response.refreshToken, response.user);
      } else {
        localStorage.setItem('accessToken', response.accessToken);
      }

      if (response.needsDetails) {
        setStep('details');
      } else {
        // Auto-login and redirect
        toast.success('Account created successfully!');
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
      toast.error(err.message || 'Invalid OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (email: string, password: string) => {
    setEmail(email);
    setPassword(password);
    await handleSendOTP();
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Get token from localStorage (set during OTP verification)
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setError('Session expired. Please start over.');
        toast.error('Session expired. Please start over.');
        router.push(`/auth/${currentRole}/signup`);
        return;
      }

      const userData = {
        role: currentRole,
        phone,
        name: formData.name || 'User', // Ensure name is always sent
        email: roleConfig.email ? email : undefined,
        password: roleConfig.password ? password : undefined,
        ...formData,
      };

      console.log('Submitting user data:', userData); // Debug log
      console.log('Token being sent:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');

      // Use apiCall which automatically includes the token via getAuthHeaders
      const updateResponse = await apiCall<{ user: any }>('/api/users/create', {
        method: 'POST',
        body: JSON.stringify(userData),
      });

      // Update auth context with new user data
      if (updateResponse.user) {
        const token = localStorage.getItem('accessToken');
        if (token) {
          login(token, '', updateResponse.user);
        }
      }

      if (currentRole === 'ricemiller' || currentRole === 'admin') {
        setStep('kyc');
      } else {
        toast.success('Account created successfully!');
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account');
      toast.error(err.message || 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKYCUpload = async (file: File) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('docType', currentRole === 'ricemiller' ? 'company_doc' : 'aadhaar');

      await apiCall('/api/users/upload-kyc', {
        method: 'POST',
        body: formData,
        headers: {}, // Let browser set Content-Type for FormData
      });

      toast.success('KYC document uploaded. Pending verification.');
      router.push('/');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload document');
    } finally {
      setIsLoading(false);
    }
  };

  const renderRoleSpecificFields = () => {
    switch (currentRole) {
      case 'farmer':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Village/Town *
              </label>
              <input
                type="text"
                required
                value={formData.village || ''}
                onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                placeholder="Enter village or town"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Taluka/District *
                </label>
                <input
                  type="text"
                  required
                  value={formData.district || ''}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={formData.state || ''}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>
          </>
        );

      case 'ricemiller':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Business Name *
              </label>
              <input
                type="text"
                required
                value={formData.businessName || ''}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Contact Person *
              </label>
              <input
                type="text"
                required
                value={formData.contactPerson || ''}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Business Address *
              </label>
              <textarea
                required
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  GST Number
                </label>
                <input
                  type="text"
                  value={formData.gst || ''}
                  onChange={(e) => setFormData({ ...formData, gst: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  PAN Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.pan || ''}
                  onChange={(e) => setFormData({ ...formData, pan: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>
          </>
        );

      case 'driver':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Vehicle Type *
              </label>
              <select
                required
                value={formData.vehicleType || ''}
                onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select vehicle type</option>
                <option value="lorry">Lorry</option>
                <option value="van">Van</option>
                <option value="truck">Truck</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Vehicle Number *
              </label>
              <input
                type="text"
                required
                value={formData.vehicleNumber || ''}
                onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Capacity (tons) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.capacity || ''}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <KYCUpload
              docType="license"
              onUpload={handleKYCUpload}
              isLoading={isLoading}
            />
          </>
        );

      case 'admin':
      case 'superadmin':
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Admin Code / Invite Token *
              </label>
              <input
                type="text"
                required
                value={formData.adminCode || ''}
                onChange={(e) => setFormData({ ...formData, adminCode: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                placeholder="Enter admin invite code"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Contact superadmin for invite code
              </p>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <AuthLayout
      title={`Sign up as ${currentRole.charAt(0).toUpperCase() + currentRole.slice(1)}`}
      subtitle="Create your account to get started"
    >
      <RoleSwitch currentRole={currentRole} mode="signup" />

      {step === 'phone' && (
        <div className="mt-8 space-y-6">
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

          {roleConfig.password && (
            <PasswordForm
              onSubmit={handlePasswordSubmit}
              isLoading={isLoading}
              error={error}
            />
          )}

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            onClick={handleSendOTP}
            disabled={isLoading || phone.length !== 10 || (roleConfig.password && (!email || !password))}
            className="w-full btn-primary disabled:opacity-50"
          >
            {isLoading ? 'Sending...' : 'Send OTP'}
          </button>
        </div>
      )}

      {step === 'otp' && (
        <div className="mt-8">
          <OTPForm
            phone={phone}
            onOTPSubmit={handleVerifyOTP}
            onResendOTP={handleSendOTP}
            isLoading={isLoading}
            error={error}
            devOTP={devOTP}
          />
        </div>
      )}

      {step === 'details' && (
        <form onSubmit={handleDetailsSubmit} className="mt-8 space-y-6">
          {renderRoleSpecificFields()}
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={isLoading} className="w-full btn-primary">
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
      )}

      {step === 'kyc' && (
        <div className="mt-8 space-y-6">
          <KYCUpload
            docType={currentRole === 'ricemiller' ? 'company_doc' : 'aadhaar'}
            onUpload={handleKYCUpload}
            isLoading={isLoading}
            error={error}
          />
        </div>
      )}

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Already have an account?{' '}
          <a
            href={`/auth/${currentRole}/login`}
            className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500"
          >
            Sign in
          </a>
        </p>
      </div>
    </AuthLayout>
  );
}

