/**
 * Landing Page
 * 
 * Main landing page for TRP Marketplace
 * Includes all sections: Hero, Features, How It Works, Testimonials, Footer
 * SEO optimized with meta tags and structured data
 * 
 * Customize: Update meta tags, replace structured data, modify section order
 */

import React from 'react';
import Head from 'next/head';
import { GetServerSideProps } from 'next';
import NavBar from '../components/NavBar';
import Hero from '../components/Hero';
import Features from '../components/Features';
import HowItWorks from '../components/HowItWorks';
import Testimonials from '../components/Testimonials';
import Footer from '../components/Footer';
import { getSessionFromCookies } from '../lib/auth-server';

interface HomeProps {
  initialUser?: any;
}

export default function Home({ initialUser }: HomeProps) {
  // Structured data for SEO (JSON-LD)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'TRP Marketplace',
    description: 'A marketplace connecting farmers, rice-millers, and transport drivers for fair, direct transactions.',
    provider: {
      '@type': 'Organization',
      name: 'TRP Marketplace',
      url: 'https://trpmarketplace.com', // REPLACE: Update with actual domain
    },
    areaServed: {
      '@type': 'Country',
      name: 'India', // REPLACE: Update with actual service area
    },
    serviceType: 'Agricultural Marketplace',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <Head>
        {/* Primary Meta Tags */}
        <title>TRP Marketplace - Connect Farmers, Millers & Drivers | Fair Prices, Directly</title>
        <meta
          name="title"
          content="TRP Marketplace - Connect Farmers, Millers & Drivers | Fair Prices, Directly"
        />
        <meta
          name="description"
          content="A marketplace connecting farmers, rice-millers, and transport drivers. Get fair prices, place bids, and arrange door-to-door delivery — all without middlemen."
        />
        <meta name="keywords" content="agricultural marketplace, rice farmers, rice millers, transport drivers, paddy trading, fair prices" />
        <meta name="author" content="TRP Marketplace" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://trpmarketplace.com/" /> {/* REPLACE: Update with actual domain */}
        <meta
          property="og:title"
          content="TRP Marketplace - Connect Farmers, Millers & Drivers | Fair Prices, Directly"
        />
        <meta
          property="og:description"
          content="A marketplace connecting farmers, rice-millers, and transport drivers. Get fair prices, place bids, and arrange door-to-door delivery — all without middlemen."
        />
        <meta property="og:image" content="https://trpmarketplace.com/images/og-image.png" /> {/* REPLACE: Add actual OG image */}

        {/* Twitter */}
        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content="https://trpmarketplace.com/" /> {/* REPLACE: Update with actual domain */}
        <meta
          property="twitter:title"
          content="TRP Marketplace - Connect Farmers, Millers & Drivers | Fair Prices, Directly"
        />
        <meta
          property="twitter:description"
          content="A marketplace connecting farmers, rice-millers, and transport drivers. Get fair prices, place bids, and arrange door-to-door delivery — all without middlemen."
        />
        <meta property="twitter:image" content="https://trpmarketplace.com/images/twitter-image.png" /> {/* REPLACE: Add actual Twitter image */}

        {/* Canonical URL */}
        <link rel="canonical" href="https://trpmarketplace.com/" /> {/* REPLACE: Update with actual domain */}

        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </Head>

      <main className="min-h-screen">
        <NavBar />
        <Hero />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Footer />
      </main>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const user = await getSessionFromCookies(context.req.headers.cookie);
  
  // Extract profilePic from meta if user exists
  let profilePic: string | undefined;
  if (user?.meta) {
    try {
      const meta = user.meta;
      const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
      profilePic = metaObj?.profilePic;
    } catch (e) {
      console.error('Failed to parse meta in index getServerSideProps:', e);
    }
  }
  
  return {
    props: {
      initialUser: user ? {
        ...user,
        profilePic: profilePic,
      } : null,
    },
  };
};

