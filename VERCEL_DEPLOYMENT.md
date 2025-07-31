# 🚀 Vercel Deployment Guide

## Quick Start

### 1. Prepare Your Repository

1. **Push to GitHub/GitLab**
   ```bash
   git add .
   git commit -m "Ready for Vercel deployment"
   git push origin main
   ```

2. **Ensure these files are in your repository:**
   - ✅ `vercel.json` - Vercel configuration
   - ✅ `next.config.ts` - Next.js configuration
   - ✅ `package.json` - Dependencies and scripts
   - ✅ `env.example` - Environment variables template

### 2. Deploy to Vercel

1. **Go to [vercel.com](https://vercel.com)**
2. **Sign in** with GitHub/GitLab
3. **Click "New Project"**
4. **Import your repository**
5. **Configure project settings**

### 3. Environment Variables Setup

In your Vercel project dashboard, go to **Settings → Environment Variables** and add:

#### Required Variables:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
NEXT_PUBLIC_BASE_URL=https://your-vercel-domain.vercel.app
```

#### Optional Variables (for full functionality):
```
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
WHATSAPP_ACCESS_TOKEN=your_whatsapp_access_token
WHATSAPP_PHONE_NUMBER_ID=your_whatsapp_phone_number_id
```

### 4. Build Settings

Vercel will automatically detect Next.js and use these settings:

- **Framework Preset**: Next.js
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Install Command**: `npm install`

### 5. Deploy

1. **Click "Deploy"**
2. **Wait for build to complete** (usually 2-3 minutes)
3. **Test your application**

## Post-Deployment

### ✅ Verify Deployment

1. **Check build logs** for any errors
2. **Test the application** at your Vercel URL
3. **Verify environment variables** are working
4. **Test all major features**:
   - User registration/login
   - Dashboard functionality
   - Member management
   - Payment processing (if configured)

### 🔧 Custom Domain (Optional)

1. **Go to Settings → Domains**
2. **Add your custom domain**
3. **Update DNS records** as instructed
4. **Update `NEXT_PUBLIC_BASE_URL`** to your custom domain

### 📊 Monitoring

1. **Analytics**: Vercel Analytics (optional)
2. **Performance**: Built-in performance monitoring
3. **Health Check**: Visit `/api/health` to verify status

## Troubleshooting

### Common Issues

#### Build Fails
- **Check build logs** in Vercel dashboard
- **Verify environment variables** are set correctly
- **Ensure all dependencies** are in `package.json`

#### Environment Variables Not Working
- **Check variable names** match exactly
- **Redeploy** after adding variables
- **Verify** variables are set for Production environment

#### Database Connection Issues
- **Verify Supabase credentials**
- **Check Supabase project** is active
- **Test connection** locally first

#### Payment Issues
- **Verify Razorpay credentials**
- **Check webhook URL** is correct
- **Test in development** first

### Performance Optimization

1. **Enable Vercel Analytics** for insights
2. **Use Edge Functions** for API routes (if needed)
3. **Optimize images** with Next.js Image component
4. **Monitor Core Web Vitals** in Vercel dashboard

## Advanced Configuration

### Edge Functions

For better performance, you can convert API routes to Edge Functions:

```typescript
// Add to your API routes
export const runtime = 'edge';
```

### Caching

Vercel automatically handles caching, but you can customize:

```typescript
// In your API routes
export const revalidate = 3600; // Revalidate every hour
```

### Environment-Specific Variables

Set different variables for different environments:

- **Production**: Main deployment
- **Preview**: Pull request deployments
- **Development**: Local development

## Security

### Environment Variables
- ✅ Never commit `.env` files
- ✅ Use Vercel's environment variable system
- ✅ Rotate keys regularly

### HTTPS
- ✅ Automatically enabled on Vercel
- ✅ Custom domains also get HTTPS

### Headers
- ✅ Security headers configured in `next.config.ts`
- ✅ Additional headers in `vercel.json`

## Support

### Vercel Support
- **Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Community**: [github.com/vercel/vercel/discussions](https://github.com/vercel/vercel/discussions)
- **Status**: [vercel-status.com](https://vercel-status.com)

### Application Support
- **Health Check**: `/api/health`
- **Logs**: Available in Vercel dashboard
- **Analytics**: Built-in performance monitoring

---

**Your GymPro Dashboard is now ready for Vercel deployment! 🚀** 