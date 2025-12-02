/**
 * Testimonials Section Component
 * 
 * Features:
 * - 3 testimonial cards with avatar placeholders
 * - Short quotes (1-2 sentences)
 * - Role labels (farmer/miller/driver)
 * 
 * Customize: Replace testimonial quotes, add actual avatar images, update roles
 */

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';

interface Testimonial {
  quote: string;
  name: string;
  role: string;
  avatar: string;
}

const Testimonials: React.FC = () => {
  const testimonials: Testimonial[] = [
    {
      quote: 'Got better prices than the local middleman. Easy to use, even on my basic phone.',
      name: 'Rajesh Kumar',
      role: 'Farmer',
      avatar: '/images/avatar-1.png',
    },
    {
      quote: 'Direct access to quality paddy. Saved time and found reliable suppliers.',
      name: 'Priya Sharma',
      role: 'Rice Miller',
      avatar: '/images/avatar-2.png',
    },
    {
      quote: 'Steady delivery jobs. Payment is fast and I can track everything.',
      name: 'Amit Singh',
      role: 'Transport Driver',
      avatar: '/images/avatar-3.png',
    },
  ];

  return (
    <section className="py-16 md:py-24 bg-white dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            What People Say
          </h2>
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Real stories from farmers, millers, and drivers using our platform
          </p>
        </motion.div>

        {/* Testimonials grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 md:p-8 shadow-md hover:shadow-lg transition-shadow duration-300"
            >
              {/* Quote */}
              <div className="mb-6">
                <svg
                  className="w-8 h-8 text-primary-400 dark:text-primary-500 mb-4"
                  fill="currentColor"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <path d="M10 8c-3.3 0-6 2.7-6 6v10h10V14H8c0-1.1.9-2 2-2V8zm16 0c-3.3 0-6 2.7-6 6v10h10V14h-6c0-1.1.9-2 2-2V8z" />
                </svg>
                <p className="text-gray-700 dark:text-gray-300 text-lg leading-relaxed">
                  {/* REPLACE: Testimonial quote */}
                  "{testimonial.quote}"
                </p>
              </div>

              {/* Author */}
              <div className="flex items-center">
                {/* Avatar placeholder */}
                <div className="w-12 h-12 rounded-full bg-primary-200 dark:bg-primary-800 flex items-center justify-center flex-shrink-0 mr-4">
                  {/* TODO: Replace with actual avatar image */}
                  {/* <Image
                    src={testimonial.avatar}
                    alt={`${testimonial.name} avatar`}
                    width={48}
                    height={48}
                    className="rounded-full"
                  /> */}
                  <span className="text-primary-700 dark:text-primary-300 font-semibold text-lg">
                    {testimonial.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {/* REPLACE: Testimonial name */}
                    {testimonial.name}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {/* REPLACE: Testimonial role */}
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;

