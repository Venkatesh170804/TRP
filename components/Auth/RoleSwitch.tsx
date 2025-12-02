/**
 * Role Switch Component
 * Toggles between different role signup/login options
 * Shows role icons and microcopy
 */

import React from 'react';
import Link from 'next/link';
import { UserRole } from '@prisma/client';

interface RoleSwitchProps {
  currentRole: UserRole;
  mode: 'signup' | 'login';
  basePath?: string;
}

const roleInfo: Record<UserRole, { label: string; icon: React.ReactNode; benefit: string }> = {
  farmer: {
    label: 'Farmer',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    benefit: 'Get bids without middlemen',
  },
  ricemiller: {
    label: 'Rice Miller',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    benefit: 'Direct access to quality paddy',
  },
  driver: {
    label: 'Driver',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
    benefit: 'Steady delivery jobs',
  },
  admin: {
    label: 'Admin',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    benefit: 'Manage marketplace operations',
  },
  superadmin: {
    label: 'Super Admin',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    benefit: 'Full system access',
  },
};

const RoleSwitch: React.FC<RoleSwitchProps> = ({ currentRole, mode, basePath = '/auth' }) => {
  const roles: UserRole[] = ['farmer', 'ricemiller', 'driver', 'admin', 'superadmin'];

  return (
    <div className="w-full">
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center">
        {mode === 'signup' ? 'Sign up as:' : 'Login as:'}
      </p>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {roles.map((role) => {
          const info = roleInfo[role];
          const isActive = role === currentRole;
          const href = `${basePath}/${role}/${mode}`;
          const baseClasses = 'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500';
          const activeClasses = isActive 
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
            : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-primary-300 dark:hover:border-primary-700';
          
          const linkContent = (
            <div className={`${baseClasses} ${activeClasses}`} aria-label={`${mode} as ${info.label}`}>
              <div className={`mb-2 ${isActive ? 'text-primary-600 dark:text-primary-400' : ''}`}>{info.icon}</div>
              <span className="text-xs font-medium text-center">{info.label}</span>
            </div>
          );
          
          return (
            <Link key={role} href={href}>
              {linkContent}
            </Link>
          );
        })}
      </div>
      {currentRole && (
        <p className="mt-4 text-sm text-center text-gray-600 dark:text-gray-400">
          {roleInfo[currentRole].benefit}
        </p>
      )}
    </div>
  );
};

export default RoleSwitch;

