# GymPro Dashboard

A comprehensive gym management system built with Next.js, Supabase, and modern web technologies.

## 🚀 Features

- **Member Management**: Add, edit, and track gym members
- **Payment Processing**: Integrated with Razorpay for payments
- **Membership Plans**: Create and manage membership packages
- **Reports & Analytics**: Detailed insights and reports
- **Equipment Management**: Track gym equipment
- **WhatsApp Integration**: Automated notifications
- **Dark/Light Theme**: Modern UI with theme switching
- **Responsive Design**: Works on all devices

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Payments**: Razorpay
- **Notifications**: WhatsApp Business API
- **Charts**: Chart.js with React Chart.js 2
- **Icons**: Lucide React, Heroicons

## 📋 Prerequisites

- Node.js 18+ 
- npm 8+
- Supabase account
- Razorpay account (optional)
- WhatsApp Business API (optional)

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd gympro-dashboard
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy the example environment file:

```bash
cp env.example .env.local
```

Fill in your environment variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Razorpay Configuration (optional)
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

# WhatsApp Business API (optional)
WHATSAPP_ACCESS_TOKEN=your_whatsapp_access_token
WHATSAPP_PHONE_NUMBER_ID=your_whatsapp_phone_number_id

# Application Configuration
NEXT_PUBLIC_BASE_URL=https://your-domain.com
NODE_ENV=production
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect your repository** to Vercel
2. **Set environment variables** in Vercel dashboard
3. **Deploy** - Vercel will automatically build and deploy

### Manual Deployment

1. **Build for production**:

```bash
npm run build
```

2. **Start production server**:

```bash
npm start
```

## 📊 Database Setup

### Supabase Setup

1. Create a new Supabase project
2. Run the database migration script:

```bash
# Copy the SQL from supabase-update-queries.sql and run it in Supabase SQL editor
```

3. Set up Row Level Security (RLS) policies
4. Configure authentication settings

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `RAZORPAY_KEY_ID` | Razorpay key ID | No |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret | No |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook secret | No |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp access token | No |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp phone number ID | No |
| `NEXT_PUBLIC_BASE_URL` | Your domain URL | Yes |

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking
- `npm run clean` - Clean build files

### Project Structure

```
src/
├── app/                 # Next.js app directory
│   ├── api/            # API routes
│   ├── dashboard/      # Dashboard page
│   ├── members/        # Member management
│   ├── payments/       # Payment pages
│   └── ...
├── components/         # Reusable components
├── contexts/          # React contexts
├── hooks/             # Custom hooks
└── lib/               # Utility libraries
```

## 🔒 Security

- Environment variables for sensitive data
- Row Level Security (RLS) in Supabase
- Input validation and sanitization
- HTTPS enforcement in production
- Security headers configured

## 📈 Performance

- Next.js 15 with App Router
- Image optimization
- Code splitting
- Bundle analysis available
- Caching strategies
- Compression enabled

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please open an issue in the GitHub repository or contact the development team.

## 🔄 Updates

Keep your dependencies updated:

```bash
npm update
npm audit fix
```

---

**Built with ❤️ using Next.js and Supabase**
