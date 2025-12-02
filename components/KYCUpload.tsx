/**
 * KYC Upload Component
 * File uploader with previews, size/type validation
 * Supports Aadhaar, PAN, License, Company docs
 */

import React, { useState, useRef } from 'react';
import Image from 'next/image';

export type DocType = 'aadhaar' | 'pan' | 'license' | 'company_doc' | 'insurance' | 'other';

interface KYCUploadProps {
  docType: DocType;
  onUpload: (file: File) => Promise<void>;
  existingFileUrl?: string;
  maxSizeMB?: number;
  acceptedTypes?: string[];
  isLoading?: boolean;
  error?: string;
}

const docTypeLabels: Record<DocType, string> = {
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  license: 'Driving License',
  company_doc: 'Company Document',
  insurance: 'Insurance Document',
  other: 'Other Document',
};

const KYCUpload: React.FC<KYCUploadProps> = ({
  docType,
  onUpload,
  existingFileUrl,
  maxSizeMB = 5,
  acceptedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'],
  isLoading = false,
  error,
}) => {
  const [preview, setPreview] = useState<string | null>(existingFileUrl || null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    // Check file size
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `File size must be less than ${maxSizeMB}MB`;
    }

    // Check file type
    if (!acceptedTypes.includes(file.type)) {
      return `File type not supported. Accepted: ${acceptedTypes.join(', ')}`;
    }

    return null;
  };

  const handleFile = async (file: File) => {
    setValidationError(null);
    const error = validateFile(file);
    if (error) {
      setValidationError(error);
      return;
    }

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }

    await onUpload(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {docTypeLabels[docType]}
        <span className="text-red-500 ml-1">*</span>
      </label>

      {/* Upload area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
          transition-colors
          ${
            dragActive
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-primary-400 dark:hover:border-primary-600'
          }
          ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
          focus-within:outline-none focus-within:ring-2 focus-within:ring-primary-500
        `}
        role="button"
        tabIndex={0}
        aria-label={`Upload ${docTypeLabels[docType]}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={acceptedTypes.join(',')}
          onChange={handleChange}
          disabled={isLoading}
          className="hidden"
          aria-label={`Select ${docTypeLabels[docType]} file`}
        />

        {preview && preview.startsWith('data:image') ? (
          <div className="relative w-full h-48 mb-4">
            <Image
              src={preview}
              alt={`Preview of ${docTypeLabels[docType]}`}
              layout="fill"
              objectFit="contain"
              className="rounded-lg"
            />
          </div>
        ) : preview ? (
          <div className="mb-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <svg
              className="w-12 h-12 mx-auto text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">PDF Document</p>
          </div>
        ) : (
          <div>
            <svg
              className="w-12 h-12 mx-auto text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
              Click to upload or drag and drop
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500">
              {acceptedTypes.includes('application/pdf') ? 'JPG, PNG or PDF' : 'JPG or PNG'} (max{' '}
              {maxSizeMB}MB)
            </p>
          </div>
        )}

        {isLoading && (
          <div className="absolute inset-0 bg-white/50 dark:bg-gray-900/50 flex items-center justify-center rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        )}
      </div>

      {/* Error messages */}
      {(error || validationError) && (
        <p
          className="mt-2 text-sm text-red-600 dark:text-red-400"
          role="alert"
          aria-live="polite"
        >
          {error || validationError}
        </p>
      )}

      {/* File info */}
      {preview && !error && !validationError && (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          File uploaded successfully. Click to replace.
        </p>
      )}
    </div>
  );
};

export default KYCUpload;

