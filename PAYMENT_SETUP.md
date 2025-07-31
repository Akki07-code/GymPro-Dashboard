# 🏋️‍♂️ GymPro Payment System Setup Guide

## 📋 Overview

This guide will help you set up the complete payment flow for GymPro:

```
[Admin adds Member] → [Backend creates Payment Link (Razorpay)]
                               ↓
                     [Send QR/Link via WhatsApp]
                               ↓
                      [User completes Payment]
                               ↓
                     [Webhook triggers receipt]
                               ↓
                   [PDF Receipt → Supabase & WhatsApp]
                               ↓
                 [Member portal → Payment marked ✅]
```

## 🔧 Required Services Setup

### 1. Razorpay Setup

1. **Create Razorpay Account**
   - Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
   - Sign up for a business account
   - Complete KYC verification

2. **Get API Keys**
   - Navigate to Settings → API Keys
   - Copy your `Key ID` and `Key Secret`
   - Keep these secure!

3. **Configure Webhook**
   - Go to Settings → Webhooks
   - Add webhook URL: `https://yourdomain.com/api/payments/webhook`
   - Select events: `payment.captured`, `payment.failed`
   - Copy the webhook secret

### 2. WhatsApp Business API Setup

1. **Create Meta Developer Account**
   - Go to [Meta Developers](https://developers.facebook.com/)
   - Create a new app
   - Add WhatsApp Business API product

2. **Configure WhatsApp Business**
   - Set up your business phone number
   - Get your `Phone Number ID`
   - Generate a permanent access token

3. **Message Templates** (Optional)
   - Create message templates for payment links and receipts
   - Get approval from Meta

### 3. Environment Variables

Create a `.env.local` file in your project root:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Razorpay Configuration
RAZORPAY_KEY_ID=your_razorpay_key_id_here
RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret_here

# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN=your_whatsapp_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_whatsapp_phone_number_id_here

# Application Configuration
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Gym Information (customize as needed)
GYM_NAME=GymPro Fitness Center
GYM_ADDRESS=123 Fitness Street, City, State - 123456
GYM_PHONE=+91 98765 43210
GYM_EMAIL=info@gympro.com
GYM_GST_NUMBER=GST123456789
```

## 🚀 Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

Make sure your Supabase database has the required tables:

```sql
-- Members table
CREATE TABLE members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  gym_id TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  membership_plan TEXT,
  status TEXT DEFAULT 'active',
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payments table
CREATE TABLE payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  gym_id TEXT NOT NULL,
  member_id UUID REFERENCES members(id),
  amount DECIMAL(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  method TEXT,
  status TEXT DEFAULT 'pending',
  description TEXT,
  razorpay_payment_id TEXT,
  razorpay_order_id TEXT,
  receipt_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Plans table
CREATE TABLE plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  gym_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  duration INTEGER NOT NULL,
  duration_unit TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 3. Start Development Server

```bash
npm run dev
```

## 🎯 How to Use

### 1. Add a Member
- Go to `/members/add`
- Fill in member details
- Select a membership plan
- Save the member

### 2. Send Payment Link
- Go to `/members`
- Click the credit card icon (💳) next to any member
- The system will:
  - Generate a Razorpay payment link
  - Send it via WhatsApp to the member
  - Show success/error status

### 3. Payment Flow
1. **Member receives WhatsApp message** with payment link
2. **Member clicks link** and completes payment
3. **Razorpay webhook** triggers receipt generation
4. **Receipt is sent** via WhatsApp to member
5. **Payment status** is updated in database

### 4. View Receipts
- Go to `/payments` to see all payments
- Click on any payment to view/download receipt
- Receipts are also available at `/api/payments/receipt/{payment_id}`

## 🔍 Testing

### 1. Test Payment Link Generation
```bash
curl -X POST http://localhost:3000/api/payments/generate-link \
  -H "Content-Type: application/json" \
  -d '{"memberId": "member-uuid", "planId": "plan-uuid"}'
```

### 2. Test Webhook (using ngrok)
```bash
# Install ngrok
npm install -g ngrok

# Start tunnel
ngrok http 3000

# Update Razorpay webhook URL with ngrok URL
```

### 3. Test WhatsApp Integration
- Use test phone numbers during development
- Check WhatsApp Business API logs for delivery status

## 🛠️ Customization

### 1. Receipt Template
Edit `src/lib/receipt-generator.ts` to customize:
- Gym logo and branding
- Receipt layout and styling
- Additional fields or information

### 2. WhatsApp Messages
Edit `src/lib/whatsapp-service.ts` to customize:
- Message templates
- Button layouts
- Language and tone

### 3. Payment Flow
Edit `src/lib/razorpay-service.ts` to customize:
- Payment link parameters
- Webhook processing logic
- Error handling

## 🔒 Security Considerations

1. **Environment Variables**
   - Never commit `.env.local` to version control
   - Use different keys for development and production
   - Rotate API keys regularly

2. **Webhook Security**
   - Always verify webhook signatures
   - Use HTTPS in production
   - Implement rate limiting

3. **Data Protection**
   - Encrypt sensitive member data
   - Implement proper access controls
   - Follow GDPR compliance

## 🚨 Troubleshooting

### Common Issues

1. **Payment Link Not Generated**
   - Check Razorpay API keys
   - Verify member and plan exist
   - Check browser console for errors

2. **WhatsApp Not Sending**
   - Verify WhatsApp API credentials
   - Check phone number format (include country code)
   - Ensure message templates are approved

3. **Webhook Not Working**
   - Verify webhook URL is accessible
   - Check webhook secret configuration
   - Monitor server logs for errors

4. **Receipt Not Generated**
   - Check if payment was successful
   - Verify member and plan data exists
   - Check file storage permissions

### Debug Mode

Enable debug logging by setting:
```bash
DEBUG=true
```

This will show detailed logs for:
- API requests and responses
- Webhook processing
- WhatsApp message delivery
- Receipt generation

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review server logs for error messages
3. Verify all environment variables are set correctly
4. Test with a simple payment flow first

## 🔄 Updates

Keep your dependencies updated:
```bash
npm update
```

Check for security updates:
```bash
npm audit
```

---

**Happy coding! 🎉**

Your GymPro payment system is now ready to handle real payments with Razorpay and WhatsApp integration!