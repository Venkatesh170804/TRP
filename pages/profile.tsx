/**
 * User Profile Page
 * Allows users to view and edit their profile information
 * Protected route - requires authentication
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { GetServerSideProps } from 'next';
import NavBar from '../components/NavBar';
import { useAuth } from '../contexts/AuthContext';
import { apiCall } from '../lib/auth-client';
import { getSessionFromCookies } from '../lib/auth-server';
import toast from 'react-hot-toast';
import { UserRole } from '@prisma/client';

interface ProfileProps {
  initialUser?: any;
}

export default function ProfilePage({ initialUser }: ProfileProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [isUploadingPic, setIsUploadingPic] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    // Farmer fields
    village: '',
    district: '',
    state: '',
    gps: '',
    yield: '',
    unit: '',
    // Ricemiller fields
    businessName: '',
    contactPerson: '',
    address: '',
    gst: '',
    pan: '',
    capacity: '',
    // Driver fields
    vehicleType: '',
    vehicleNumber: '',
    regions: '',
  });

  // Load user data
  useEffect(() => {
    const loadUserData = async () => {
      if (!authLoading) {
        if (!isAuthenticated || !user) {
          router.push('/login');
          return;
        }

        // Try to get fresh user data with meta
        let currentUser = initialUser || user;
        
        // If meta is missing, fetch from API
        if (!currentUser.meta) {
          try {
            const response = await apiCall<{ user: any }>('/api/auth/me');
            if (response.user) {
              currentUser = response.user;
            }
          } catch (error) {
            console.error('Failed to fetch user data:', error);
          }
        }

        // Parse meta safely
        let metaObj: any = {};
        if (currentUser.meta) {
          if (typeof currentUser.meta === 'string') {
            try {
              metaObj = JSON.parse(currentUser.meta);
            } catch (e) {
              console.error('Failed to parse meta:', e);
              metaObj = {};
            }
          } else {
            metaObj = currentUser.meta;
          }
        }

        // Set profile picture from meta
        if (metaObj?.profilePic) {
          setProfilePic(metaObj.profilePic);
        } else if (currentUser.profilePic) {
          // Also check if profilePic is directly on user object
          setProfilePic(currentUser.profilePic);
        }

        // Set form data from user
        setFormData({
          name: currentUser.name || '',
          email: currentUser.email || '',
          phone: currentUser.phone || '',
          village: metaObj?.village || '',
          district: metaObj?.district || '',
          state: metaObj?.state || '',
          gps: metaObj?.gps || '',
          yield: metaObj?.yield || '',
          unit: metaObj?.unit || '',
          businessName: metaObj?.businessName || '',
          contactPerson: metaObj?.contactPerson || '',
          address: metaObj?.address || '',
          gst: metaObj?.gst || '',
          pan: metaObj?.pan || '',
          capacity: metaObj?.capacity || '',
          vehicleType: metaObj?.vehicleType || '',
          vehicleNumber: metaObj?.vehicleNumber || '',
          regions: metaObj?.regions || '',
        });
      }
    };

    loadUserData();
  }, [user, isAuthenticated, authLoading, initialUser, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfilePicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      toast.error('File size must be less than 2MB');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPG, PNG, and WEBP allowed.');
      return;
    }

    setIsUploadingPic(true);

    try {
      // Create FormData
      const formData = new FormData();
      formData.append('profilePic', file);

      // Get token
      const token = localStorage.getItem('accessToken');
      if (!token) {
        toast.error('Session expired. Please log in again.');
        router.push('/login');
        return;
      }

      // Upload file
      const response = await fetch('/api/users/upload-profile-pic', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();
      setProfilePic(data.profilePic);
      toast.success('Profile picture uploaded successfully!');
      
      // Update auth context
      if (user) {
        const updatedUser = { ...user, meta: { ...(user.meta as any || {}), profilePic: data.profilePic } };
        // Trigger a refresh to update the header
        window.location.reload();
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload profile picture');
    } finally {
      setIsUploadingPic(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Check if token exists
      const token = localStorage.getItem('accessToken');
      if (!token) {
        toast.error('Session expired. Please log in again.');
        router.push('/login');
        return;
      }

      const updateData: any = {
        name: formData.name,
      };

      // Add email if user has email (ricemiller, admin)
      if (user?.role === 'ricemiller' || user?.role === 'admin' || user?.role === 'superadmin') {
        updateData.email = formData.email || null;
      }

      // Add role-specific fields
      if (user?.role === 'farmer') {
        updateData.village = formData.village;
        updateData.district = formData.district;
        updateData.state = formData.state;
        updateData.gps = formData.gps;
        updateData.yield = formData.yield;
        updateData.unit = formData.unit;
      } else if (user?.role === 'ricemiller') {
        updateData.businessName = formData.businessName;
        updateData.contactPerson = formData.contactPerson;
        updateData.address = formData.address;
        updateData.gst = formData.gst;
        updateData.pan = formData.pan;
        updateData.capacity = formData.capacity;
      } else if (user?.role === 'driver') {
        updateData.vehicleType = formData.vehicleType;
        updateData.vehicleNumber = formData.vehicleNumber;
        updateData.capacity = formData.capacity;
        updateData.regions = formData.regions;
      }

      await apiCall('/api/users/update', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });

      toast.success('Profile updated successfully!');
      // Refresh user data
      window.location.reload();
    } catch (error: any) {
      console.error('Update profile error:', error);
      if (error.message?.includes('Unauthorized') || error.message?.includes('401')) {
        toast.error('Session expired. Please log in again.');
        router.push('/login');
      } else {
        toast.error(error.message || 'Failed to update profile');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <>
        <Head>
          <title>Profile - TRP Marketplace</title>
        </Head>
        <NavBar />
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading profile...</p>
          </div>
        </div>
      </>
    );
  }

  if (!isAuthenticated || !user) {
    return null; // Will redirect
  }

  const currentUser = initialUser || user;
  const role = currentUser.role as UserRole;

  return (
    <>
      <Head>
        <title>Profile - TRP Marketplace</title>
        <meta name="description" content="Edit your profile information" />
      </Head>

      <NavBar />

      <main className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Profile Settings</h1>
            <p className="text-gray-600 dark:text-gray-400">Manage your account information and preferences</p>
          </div>

          {/* Profile Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <form onSubmit={handleSubmit} className="p-6 sm:p-8">
              {/* Profile Picture Section */}
              <div className="mb-8 pb-8 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Profile Picture</h2>
                <div className="flex items-center space-x-6">
                  <div className="relative">
                    {profilePic ? (
                      <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-primary-100 dark:ring-primary-900/50">
                        <img
                          src={profilePic}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 flex items-center justify-center text-white font-bold text-3xl ring-4 ring-primary-100 dark:ring-primary-900/50">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 border-3 border-white dark:border-gray-800 rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="profilePic"
                      className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploadingPic ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Uploading...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {profilePic ? 'Change Picture' : 'Upload Picture'}
                        </>
                      )}
                    </label>
                    <input
                      type="file"
                      id="profilePic"
                      name="profilePic"
                      accept="image/jpeg,image/png,image/jpg,image/webp"
                      onChange={handleProfilePicChange}
                      disabled={isUploadingPic}
                      className="hidden"
                    />
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      JPG, PNG or WEBP (max 2MB)
                    </p>
                  </div>
                </div>
              </div>

              {/* Basic Information */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                      placeholder="Enter your full name"
                    />
                  </div>

                  {/* Phone (Read-only) */}
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={`+91 ${formData.phone}`}
                      disabled
                      className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Phone number cannot be changed</p>
                  </div>

                  {/* Email (for ricemiller/admin) */}
                  {(role === 'ricemiller' || role === 'admin' || role === 'superadmin') && (
                    <div className="md:col-span-2">
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter your email address"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Role-Specific Fields */}
              {role === 'farmer' && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Farm Details</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="village" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Village/Town
                      </label>
                      <input
                        type="text"
                        id="village"
                        name="village"
                        value={formData.village}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter village or town"
                      />
                    </div>
                    <div>
                      <label htmlFor="district" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        District
                      </label>
                      <input
                        type="text"
                        id="district"
                        name="district"
                        value={formData.district}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter district"
                      />
                    </div>
                    <div>
                      <label htmlFor="state" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        State
                      </label>
                      <input
                        type="text"
                        id="state"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter state"
                      />
                    </div>
                    <div>
                      <label htmlFor="gps" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        GPS Coordinates (Optional)
                      </label>
                      <input
                        type="text"
                        id="gps"
                        name="gps"
                        value={formData.gps}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="e.g., 12.9716, 77.5946"
                      />
                    </div>
                    <div>
                      <label htmlFor="yield" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Typical Yield
                      </label>
                      <input
                        type="text"
                        id="yield"
                        name="yield"
                        value={formData.yield}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="e.g., 50"
                      />
                    </div>
                    <div>
                      <label htmlFor="unit" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Unit
                      </label>
                      <select
                        id="unit"
                        name="unit"
                        value={formData.unit}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                      >
                        <option value="">Select unit</option>
                        <option value="bags">Bags</option>
                        <option value="tons">Tons</option>
                        <option value="quintals">Quintals</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {role === 'ricemiller' && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Business Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label htmlFor="businessName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Business Name
                      </label>
                      <input
                        type="text"
                        id="businessName"
                        name="businessName"
                        value={formData.businessName}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter business name"
                      />
                    </div>
                    <div>
                      <label htmlFor="contactPerson" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Contact Person
                      </label>
                      <input
                        type="text"
                        id="contactPerson"
                        name="contactPerson"
                        value={formData.contactPerson}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter contact person name"
                      />
                    </div>
                    <div>
                      <label htmlFor="capacity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Monthly Capacity
                      </label>
                      <input
                        type="text"
                        id="capacity"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="e.g., 100 tons"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="address" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Business Address
                      </label>
                      <textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors resize-none"
                        placeholder="Enter business address"
                      />
                    </div>
                    <div>
                      <label htmlFor="gst" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        GST Number
                      </label>
                      <input
                        type="text"
                        id="gst"
                        name="gst"
                        value={formData.gst}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter GST number"
                      />
                    </div>
                    <div>
                      <label htmlFor="pan" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        PAN Number
                      </label>
                      <input
                        type="text"
                        id="pan"
                        name="pan"
                        value={formData.pan}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter PAN number"
                      />
                    </div>
                  </div>
                </div>
              )}

              {role === 'driver' && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Vehicle Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="vehicleType" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Vehicle Type
                      </label>
                      <select
                        id="vehicleType"
                        name="vehicleType"
                        value={formData.vehicleType}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                      >
                        <option value="">Select vehicle type</option>
                        <option value="lorry">Lorry</option>
                        <option value="truck">Truck</option>
                        <option value="van">Van</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="vehicleNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Vehicle Number
                      </label>
                      <input
                        type="text"
                        id="vehicleNumber"
                        name="vehicleNumber"
                        value={formData.vehicleNumber}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter vehicle registration number"
                      />
                    </div>
                    <div>
                      <label htmlFor="capacity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Capacity (Tons)
                      </label>
                      <input
                        type="text"
                        id="capacity"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="e.g., 5"
                      />
                    </div>
                    <div>
                      <label htmlFor="regions" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Available Regions
                      </label>
                      <input
                        type="text"
                        id="regions"
                        name="regions"
                        value={formData.regions}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="e.g., Karnataka, Tamil Nadu"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const user = await getSessionFromCookies(context.req.headers.cookie);

  if (!user) {
    return {
      redirect: {
        destination: '/login',
        permanent: false,
      },
    };
  }

  // Fetch full user data including meta from database
  const { prisma } = await import('../lib/db');
  const fullUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      meta: true,
    },
  });

  // Extract profilePic from meta
  let profilePic: string | undefined;
  if (fullUser?.meta) {
    try {
      const meta = fullUser.meta;
      const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
      profilePic = metaObj?.profilePic;
    } catch (e) {
      console.error('Failed to parse meta in getServerSideProps:', e);
    }
  }

  return {
    props: {
      initialUser: fullUser ? {
        ...fullUser,
        profilePic: profilePic,
      } : user,
    },
  };
};

