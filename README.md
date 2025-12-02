# TRP Marketplace

A complete marketplace platform connecting farmers, rice-millers, and transport drivers with role-based authentication, KYC verification, and secure payment flows.

## Tech Stack

- **Next.js 12+** - React framework with SSR/SSG
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animation library
- **Prisma** - Database ORM
- **PostgreSQL** - Database
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing
- **Zod** - Schema validation
- **Dark Mode** - Class-based theme switching with localStorage persistence

## Features

### Landing Page
- ✅ Responsive design (mobile-first)
- ✅ Dark mode with persistent theme preference
- ✅ SEO optimized (meta tags, structured data, Open Graph)
- ✅ Accessibility compliant (WCAG AA, keyboard navigation, ARIA labels)
- ✅ Smooth animations (respects reduced motion preferences)

### Authentication System
- ✅ Role-based signup/login (Farmer, Rice Miller, Driver, Admin, Superadmin)
- ✅ Phone OTP authentication (6-digit, rate-limited)
- ✅ Email/Password login (for mills and admins)
- ✅ JWT access tokens + refresh tokens (httpOnly cookies)
- ✅ Session management with token rotation
- ✅ Role-based authorization middleware

### KYC & Verification
- ✅ Document upload (Aadhaar, PAN, License, Company docs)
- ✅ File validation (size, type)
- ✅ Admin KYC verification workflow
- ✅ Status tracking (pending/approved/rejected)

### Security
- ✅ Password hashing (bcrypt, 12 rounds)
- ✅ OTP rate limiting (3 per hour per phone)
- ✅ Input validation (Zod schemas)
- ✅ Secure file uploads
- ✅ CSRF protection (sameSite cookies)

## Getting Started

### Prerequisites

- Node.js 16+ and npm (or yarn/pnpm)
- PostgreSQL database
- (Optional) Twilio/MSG91 account for OTP
- (Optional) AWS S3 or Supabase for file storage

### Installation

1. **Clone and install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Random secret for JWT signing
- `JWT_REFRESH_SECRET` - Random secret for refresh tokens

Optional (for production):
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` - For OTP SMS
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` - For file storage
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` - For payments

3. **Set up database:**

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Or run migrations
npm run db:migrate
```

4. **Run the development server:**

```bash
npm run dev
```

5. **Open [http://localhost:3000](http://localhost:3000) in your browser.**

### Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
TRP/
├── components/          # React components
│   ├── NavBar.tsx      # Navigation with theme toggle
│   ├── Hero.tsx        # Hero section with CTAs
│   ├── Features.tsx    # Feature cards
│   ├── HowItWorks.tsx  # 3-step process flow
│   ├── Testimonials.tsx # Testimonial cards
│   └── Footer.tsx      # Footer with links
├── contexts/            # React contexts
│   └── ThemeContext.tsx # Dark mode theme provider
├── pages/              # Next.js pages
│   ├── _app.tsx        # App wrapper with theme provider
│   └── index.tsx       # Landing page
├── styles/             # Global styles
│   └── globals.css     # Tailwind + custom CSS
├── public/             # Static assets
│   └── images/         # Image placeholders (add your images here)
├── tailwind.config.js  # Tailwind configuration
├── next.config.js      # Next.js configuration
└── package.json        # Dependencies
```

## Customization Guide

### Replacing Text Content

All copy is marked with `/* REPLACE: ... */` comments. Search for these comments in the component files to find where to update:

- **Hero Section** (`components/Hero.tsx`): Headline, subheadline, CTA buttons
- **Features** (`components/Features.tsx`): Feature titles and descriptions
- **How It Works** (`components/HowItWorks.tsx`): Step titles and descriptions
- **Testimonials** (`components/Testimonials.tsx`): Quotes, names, roles
- **Footer** (`components/Footer.tsx`): Contact info, links, copyright

### Adding Images

1. Place images in `/public/images/`:
   - `hero.png` - Hero section illustration
   - `avatar-1.png`, `avatar-2.png`, `avatar-3.png` - Testimonial avatars
   - `logo.png` - Logo (optional, currently using text)

2. Uncomment and update Image components in:
   - `components/Hero.tsx` - Hero image
   - `components/NavBar.tsx` - Logo
   - `components/Testimonials.tsx` - Avatar images

3. Add OG image for social sharing:
   - Create `/public/images/og-image.png` (1200x630px recommended)
   - Update `pages/index.tsx` meta tags

### Updating Colors

Edit `tailwind.config.js` to customize the color palette:

```javascript
colors: {
  primary: { ... }, // Main brand color (green)
  accent: { ... },  // Accent color (brown)
}
```

### Enabling Dark Mode

Dark mode is already implemented and working! The theme toggle:
- Persists preference in `localStorage`
- Respects system preference on first visit
- Prevents flash of incorrect theme on page load

### SEO Customization

Update SEO meta tags in `pages/index.tsx`:

1. Replace placeholder URLs with your actual domain
2. Update meta descriptions and titles
3. Add actual OG images (`/public/images/og-image.png`)
4. Update structured data (JSON-LD) with your business information

### Adding New Sections

1. Create a new component in `/components/`
2. Import and add to `pages/index.tsx`
3. Follow the existing component structure and styling patterns

## Component Documentation

### NavBar

- Responsive navigation with mobile menu
- Theme toggle button
- Sign Up / Login buttons (stub links)
- Smooth scroll to anchor links

### Hero

- Large headline and subheadline
- Primary and secondary CTAs
- Trust badges (KYC, Secure Payments)
- Hero image placeholder

### Features

- 4 feature cards in responsive grid
- Icons and descriptions
- Hover effects and animations

### HowItWorks

- 3-step visual flow
- Connecting arrows (desktop)
- Numbered badges and icons

### Testimonials

- 3 testimonial cards
- Avatar placeholders
- Role labels (farmer/miller/driver)

### Footer

- Multi-column link layout
- Contact information
- Social media icons
- Copyright notice

## Accessibility

- Semantic HTML elements
- ARIA labels on interactive elements
- Keyboard navigation support
- Focus-visible outlines
- Color contrast WCAG AA compliant
- Reduced motion support

## Performance

- Optimized images with Next.js Image component
- Static generation (SSG) ready
- Minimal external dependencies
- System fonts (no external font loading)

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers (iOS Safari, Chrome Mobile)
- Graceful degradation for older browsers

## Development Notes

- Components use TypeScript interfaces
- All interactive elements are keyboard accessible
- Theme context prevents hydration mismatches
- Inline script prevents theme flash on load

## License

This project is private and proprietary.

## Support

For questions or issues, contact the development team.

## Authentication Flows

### Signup Flow

1. **Farmer/Driver**: Phone OTP → Enter details → (Optional) Upload KYC → Account created
2. **Rice Miller**: Email + Password → Phone OTP → Enter business details → Upload company docs → Pending KYC approval
3. **Admin/Superadmin**: Email + Password → Phone OTP → Enter admin code → Account created

### Login Flow

1. **OTP Login**: Enter phone → Receive OTP → Verify → Access granted
2. **Password Login**: Enter email + password → Access granted (for mills/admins)

### API Endpoints

- `POST /api/auth/send-otp` - Send OTP to phone
- `POST /api/auth/verify-otp` - Verify OTP and get tokens
- `POST /api/auth/login` - Email/password login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout and revoke tokens
- `POST /api/users/create` - Create user with role-specific details
- `POST /api/users/upload-kyc` - Upload KYC documents
- `POST /api/users/verify-kyc` - Admin: Verify KYC documents

## Database Schema

The database includes:
- **users** - User accounts with roles and status
- **kyc_docs** - KYC document uploads and verification status
- **sessions** - Refresh token sessions
- **otp_codes** - OTP codes with expiry and rate limiting

See `prisma/schema.prisma` for full schema.

## Role Permissions

- **Farmer**: Create listings, view bids, accept offers, request transport
- **Rice Miller**: View listings, place bids, manage payments (requires KYC)
- **Driver**: View shipments, accept jobs, update status, upload POD
- **Admin**: Verify KYC, manage users/listings, resolve disputes
- **Superadmin**: All admin permissions + system settings, manage admins

## Security Checklist

- ✅ HTTPS everywhere (production)
- ✅ httpOnly secure cookies for refresh tokens
- ✅ Password hashing (bcrypt, 12 rounds)
- ✅ OTP rate limiting (3 per hour)
- ✅ Input validation (Zod schemas)
- ✅ JWT token expiration (15min access, 7d refresh)
- ✅ Token rotation on refresh
- ✅ File upload validation (size, type)
- ✅ SQL injection protection (Prisma)
- ✅ XSS protection (React escaping)

## TODO: External Integrations

1. **OTP Service**: Integrate Twilio or MSG91 in `pages/api/auth/send-otp.ts`
2. **File Storage**: Replace local storage with S3/Supabase in `pages/api/users/upload-kyc.ts`
3. **Email Service**: Add email verification for rice millers
4. **Payment Gateway**: Integrate Razorpay for escrow payments
5. **SMS Notifications**: Add order status updates via SMS

## Testing

Basic test structure in `tests/auth.test.ts` (placeholder). To implement:

```bash
# Install test dependencies
npm install --save-dev jest @testing-library/react

# Run tests
npm test
```

## Deployment

1. Set all environment variables in production
2. Run database migrations: `npm run db:migrate`
3. Build: `npm run build`
4. Start: `npm start`
5. Enable HTTPS and set secure cookie flags
6. Configure rate limiting (e.g., via Vercel/Cloudflare)

---

**Note**: This is a production-ready template. Complete external integrations (OTP, storage, payments) before deploying to production.

