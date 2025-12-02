/**
 * Signup Index Page
 * Redirects to role-based signup or shows role selection
 */

import React from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import AuthLayout from '../components/Auth/AuthLayout';
import RoleSwitch from '../components/Auth/RoleSwitch';

export default function SignupPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = React.useState<string | null>(null);

  const roles = [
    { id: 'farmer', label: 'Farmer', description: 'Get bids without middlemen' },
    { id: 'ricemiller', label: 'Rice Miller', description: 'Direct access to quality paddy' },
    { id: 'driver', label: 'Driver', description: 'Steady delivery jobs' },
    { id: 'admin', label: 'Admin', description: 'Manage marketplace operations' },
    { id: 'superadmin', label: 'Super Admin', description: 'Full system access' },
  ];

  return (
    <AuthLayout
      title="Sign Up"
      subtitle="Choose your role to get started"
    >
      <div className="space-y-6">
        <RoleSwitch currentRole="farmer" mode="signup" />

        <div className="mt-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center">
            Or select a role to continue:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roles.map((role) => (
              <Link
                key={role.id}
                href={`/auth/${role.id}/signup`}
              >
                <div className="block p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-500 dark:hover:border-primary-600 transition-colors">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                    {role.label}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {role.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}

