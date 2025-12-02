/**
 * OTP Form Component
 * Phone number input + OTP verification with countdown and resend
 * Accessible, responsive, with proper ARIA labels
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface OTPFormProps {
  phone: string;
  onOTPSubmit: (otp: string) => Promise<void>;
  onResendOTP: () => Promise<void>;
  isLoading?: boolean;
  error?: string;
  devOTP?: string | null; // OTP for development/testing
}

const OTPForm: React.FC<OTPFormProps> = ({
  phone,
  onOTPSubmit,
  onResendOTP,
  isLoading = false,
  error,
  devOTP = null,
}) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // Only numbers

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only last character
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are entered
    if (newOtp.every(digit => digit !== '') && newOtp.join('').length === 6) {
      handleSubmit(newOtp.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6).replace(/\D/g, '');
    if (pastedData.length === 6) {
      const newOtp = pastedData.split('');
      setOtp(newOtp);
      inputRefs.current[5]?.focus();
      handleSubmit(pastedData);
    }
  };

  const handleSubmit = async (otpValue?: string) => {
    const otpString = otpValue || otp.join('');
    if (otpString.length === 6) {
      await onOTPSubmit(otpString);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setCanResend(false);
    setCountdown(30);
    setOtp(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
    await onResendOTP();
    setIsResending(false);
  };

  // Mask phone number for display
  const maskedPhone = phone.replace(/(\d{2})(\d{4})(\d{4})/, '+91 $1****$2');

  return (
    <div className="w-full">
      {/* Phone confirmation */}
      <div className="mb-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          We sent a 6-digit code to
        </p>
        <p className="text-lg font-semibold text-gray-900 dark:text-white">
          {maskedPhone}
        </p>
        {/* Development OTP display */}
        {devOTP && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-300 dark:border-yellow-700 rounded-lg">
            <p className="text-xs text-yellow-800 dark:text-yellow-200 font-medium mb-2">
              🧪 Development Mode - OTP for Testing:
            </p>
            <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100 font-mono">
              {devOTP}
            </p>
            <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-2">
              (This will not appear in production)
            </p>
          </div>
        )}
      </div>

      {/* OTP Input */}
      <div className="mb-6">
        <label htmlFor="otp-input-0" className="sr-only">
          Enter 6-digit OTP code
        </label>
        <div className="flex justify-center gap-2 md:gap-3">
          {otp.map((digit, index) => (
            <input
              key={index}
              id={`otp-input-${index}`}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={index === 0 ? handlePaste : undefined}
              className="w-12 h-14 md:w-14 md:h-16 text-center text-2xl font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white transition-colors"
              disabled={isLoading}
              aria-label={`OTP digit ${index + 1}`}
            />
          ))}
        </div>
        {error && (
          <p
            className="mt-3 text-sm text-red-600 dark:text-red-400 text-center"
            role="alert"
            aria-live="polite"
          >
            {error}
          </p>
        )}
      </div>

      {/* Resend OTP */}
      <div className="text-center">
        {canResend ? (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-md px-2 py-1 disabled:opacity-50"
          >
            {isResending ? 'Sending...' : 'Resend OTP'}
          </button>
        ) : (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Resend code in{' '}
            <span className="font-semibold text-primary-600 dark:text-primary-400">
              {countdown}s
            </span>
          </p>
        )}
      </div>

      {/* Manual submit button (fallback) */}
      <div className="mt-6">
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={isLoading || otp.join('').length !== 6}
          className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Verifying...' : 'Verify OTP'}
        </button>
      </div>
    </div>
  );
};

export default OTPForm;

