/**
 * Hero Section Component
 * 
 * Features:
 * - Headline and subheadline (replaceable copy)
 * - Primary CTA: "Create Listing"
 * - Secondary CTA: "How It Works"
 * - Hero illustration placeholder
 * - Responsive two-column layout on desktop, stacked on mobile
 * 
 * Customize: Replace headline/subheadline text, update CTA links, add hero image
 */

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';

const Hero: React.FC = () => {
  return (
    <section className="relative bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 py-12 md:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left column - Text content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center md:text-left"
          >
            <h1 className="text-display-mobile md:text-display font-bold text-gray-900 dark:text-white mb-4 md:mb-6">
              {/* REPLACE: Headline copy */}
              From Farm to Mill — Fair Prices, Directly
            </h1>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 md:mb-10 leading-relaxed max-w-xl mx-auto md:mx-0">
              {/* REPLACE: Subheadline copy */}
              Let rice-millers bid on your paddy. Farmers choose the best offer. Drivers deliver — fast, transparent, and without middlemen.
            </p>

            {/* Trust signals */}
            <div className="flex flex-wrap justify-center md:justify-start gap-3 mb-8">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                KYC Verified
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Secure Payments
              </span>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <Link
                href="/signup"
                className="btn-primary text-center text-base md:text-lg px-8 py-4"
              >
                {/* REPLACE: Primary CTA text */}
                Create Listing
              </Link>
              <Link
                href="#how-it-works"
                className="btn-secondary text-center text-base md:text-lg px-8 py-4"
              >
                {/* REPLACE: Secondary CTA text */}
                How It Works
              </Link>
            </div>
          </motion.div>

          {/* Right column - Hero image */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative h-64 md:h-96 lg:h-[500px] rounded-2xl overflow-hidden shadow-lg"
          >
            <Image
              src="/images/Landingpage.jpg"
              alt="Hands holding golden-brown unhusked rice grains - connecting farmers, rice-millers, and drivers through TRP Marketplace"
              layout="fill"
              objectFit="cover"
              priority
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;

