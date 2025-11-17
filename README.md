# StreamSupport - Indian Donation Platform for Streamers

A comprehensive donation platform specifically designed for Indian streamers, featuring multiple payment options, OBS/Streamlabs integration, and real-time message display. Built with vanilla HTML, CSS, and JavaScript for maximum compatibility and easy deployment.

## 🔎 Overview

StreamSupport is a front-end only donation suite that lets streamers share a branded donation page, receive payments via Razorpay, and surface donor shout-outs inside OBS/Streamlabs overlays in real time. Because everything runs client-side, you can host it on any static site provider without worrying about backend infrastructure.

## 🙋 About This Project

- Purpose-built for creators who need an India-friendly alternative to international tipping tools
- Includes dashboards, widgets, and alerts so fans, streamers, and moderators stay in sync
- Ships as a zero-build, zero-dependency static bundle that you can customize or white-label

## 🧰 Tech Stack

- HTML5 for structure (`index.html`, `widget.html`, `alert.html`, `portfolio.html`)
- CSS3 for theming and responsiveness (`styles.css`, `donor-styles.css`, `portfolio-styles.css`)
- Vanilla JavaScript for state management, Razorpay checkout, localStorage persistence, and widget animation (`script.js`, `donor-script.js`, `portfolio-script.js`)

## ⚙️ Getting Started

### Prerequisites

- Git
- Any static file server or modern browser
- Razorpay account (test/live) for production-ready payments

### Local Setup

1. Clone the repository  
   ```bash
   git clone https://github.com/abhinyaay/splitwise.git
   cd splitwise
   ```
2. Serve the site (optional but recommended for Razorpay callbacks)  
   ```bash
   python3 -m http.server 3000
   ```
3. Visit `http://localhost:3000` to explore the dashboard, donation form, and widgets.

### How to Use

#### For Streamers

## 🌟 Features

### 💰 Payment Integration
- **Razorpay Integration**: Secure payments with UPI, Credit/Debit Cards, Net Banking, and Wallets
- **Indian Payment Methods**: Full support for Indian payment systems
- **Instant Processing**: Real-time payment verification and confirmation
- **Multiple Currency**: Optimized for INR with international support

### 🎮 Streamer Tools
- **Custom Donation Pages**: Personalized donation links for each streamer
- **OBS/Streamlabs Integration**: Ready-to-use overlay widgets
- **Real-time Alerts**: Animated donation notifications for streams
- **Message Moderation**: Optional approval system for donation messages
- **Goal Tracking**: Monthly donation goals with progress indicators

### 📊 Dashboard & Analytics
- **Donation Management**: Complete history and analytics
- **Real-time Updates**: Live donation tracking and notifications
- **Supporter Insights**: View donor information and messages
- **Revenue Tracking**: Monthly, weekly, and daily breakdowns

### 🎨 Customization
- **Branded Experience**: Custom streamer profiles with avatars and bios
- **Flexible Overlays**: Customizable widgets for different stream layouts
- **Message Display**: Show/hide donation messages with moderation
- **Minimum Amounts**: Set custom minimum donation thresholds

#### For Streamers

1. **Setup Your Profile**
   - Go to "Streamer Setup" tab
   - Enter your display name, bio, and avatar URL
   - Set minimum donation amount and monthly goals
   - Configure message moderation preferences

2. **Get Your Donation Link**
   - Click "Copy Donation Link" on the dashboard
   - Share this link with your audience
   - Use it in your stream descriptions and social media

3. **Add OBS Overlay**
   - Go to "OBS Overlay" tab
   - Copy the widget URL
   - Add as "Browser Source" in OBS (400x600px recommended)
   - Position the widget on your stream layout

#### For Viewers

1. **Make a Donation**
   - Visit the streamer's donation link
   - Enter donation amount (₹10 minimum)
   - Add an optional message
   - Complete payment via Razorpay

2. **Payment Methods**
   - UPI (Google Pay, PhonePe, Paytm, etc.)
   - Credit/Debit Cards (Visa, Mastercard, RuPay)
   - Net Banking (All major Indian banks)
   - Digital Wallets (Paytm, Mobikwik, etc.)

## 📱 How It Works

### Payment Flow
1. Viewer enters donation details and clicks "Donate Now"
2. Razorpay secure checkout opens with multiple payment options
3. Payment is processed instantly with confirmation
4. Donation appears in streamer's dashboard and overlay (if enabled)
5. Message is shown on stream (subject to moderation settings)

### Real-time Features
- Live donation feed updates without page refresh
- Instant overlay notifications for new donations
- Real-time goal progress tracking
- Automatic message moderation queue updates

## 🛠️ Technical Setup

### Razorpay Configuration

1. **Get Razorpay Account**
   - Sign up at [razorpay.com](https://razorpay.com)
   - Complete KYC verification
   - Get your API keys from the dashboard

2. **Update Configuration**
   ```javascript
   // In script.js, update the key
   this.razorpayKeyId = 'your_razorpay_key_here';
   ```

3. **Webhook Setup** (Optional)
   - Set up webhooks for payment confirmation
   - Update the webhook URL in Razorpay dashboard
   - Handle webhook events for additional security

### OBS/Streamlabs Integration

1. **Donation Widget**
   ```
   URL: https://yourdomain.com/widget.html?streamer=YOUR_STREAMER_ID
   Width: 400px
   Height: 600px
   ```

2. **Donation Alerts**
   ```
   URL: https://yourdomain.com/alert.html?streamer=YOUR_STREAMER_ID
   Width: 800px
   Height: 600px
   ```

## 🎨 Customization Options

### Widget Styling
- Transparent background for overlay integration
- Customizable colors and animations
- Responsive design for different screen sizes
- Multiple layout options

### Alert Animations
- Smooth slide-in/slide-out animations
- Particle effects and sound notifications
- Customizable display duration
- Queue system for multiple donations

### Message Moderation
- Automatic approval or manual moderation
- Filter inappropriate content
- Custom approval workflow
- Streamer dashboard for quick moderation

## 📋 File Structure

```
streamsupport/
├── index.html          # Main platform interface
├── script.js           # Core application logic
├── styles.css          # Complete styling and responsive design
├── widget.html         # OBS donation widget overlay
├── alert.html          # OBS donation alert system
└── README.md           # This documentation
```

## 🌐 Publish to a Live Site

### Option 1: GitHub Pages (Free)
1. Commit and push your changes to `https://github.com/abhinyaay/splitwise.git`
2. In GitHub, go to **Settings → Pages**
3. Under **Build and deployment**, pick `main` and `/ (root)` then save
4. Your platform will be live at `https://<username>.github.io/splitwise/`

### Option 2: Netlify (Free)
1. Create account at [netlify.com](https://netlify.com)
2. Drag and drop project folder to Netlify
3. Get instant deployment with auto-generated URL
4. Optional: Connect custom domain

### Option 3: Vercel (Free)
1. Create account at [vercel.com](https://vercel.com)
2. Import project from GitHub or upload files
3. Automatic deployment with HTTPS
4. Custom domain support

### Option 4: Traditional Web Hosting
1. Upload files to any web hosting service
2. Ensure HTTPS is enabled (required for Razorpay)
3. Configure domain and SSL certificate

## 🔒 Security Features

- **HTTPS Required**: All payments processed over secure connections
- **No Sensitive Data Storage**: Payment details handled by Razorpay
- **Client-side Validation**: Input sanitization and validation
- **XSS Protection**: HTML escaping for user-generated content

## 💡 Best Practices

### For Streamers
- Set reasonable minimum donation amounts (₹10-50)
- Enable message moderation for family-friendly streams
- Regularly check donation dashboard for new messages
- Thank donors personally when possible
- Set achievable monthly goals

### For Integration
- Test overlay positioning before going live
- Ensure stable internet for real-time updates
- Configure OBS with proper browser source settings
- Test alert system with demo donations

## 🆘 Troubleshooting

### Common Issues

**Payments Not Processing**
- Verify Razorpay API key is correct
- Ensure HTTPS is enabled on your domain
- Check browser console for JavaScript errors

**Overlay Not Updating**
- Verify correct streamer ID in widget URL
- Check if donations are approved (if moderation enabled)
- Refresh browser source in OBS
- Verify localStorage permissions

**Mobile Display Issues**
- Platform is fully responsive
- Clear browser cache and cookies
- Ensure JavaScript is enabled
- Try different mobile browser

### Getting Help
- Check browser console for error messages
- Verify all files are uploaded correctly
- Test with demo mode: `?demo=true`
- Contact Razorpay support for payment issues

## 📊 Analytics & Insights

- **Total Donations**: Track lifetime earnings
- **Supporter Count**: Unique donor tracking
- **Monthly Progress**: Goal tracking and progress
- **Average Donation**: Calculate donor value
- **Time-based Filtering**: Daily, weekly, monthly views
- **Export Capabilities**: Download donation data

## 🤝 Contributing

This project is open source and welcomes contributions:

- Fork the repository
- Create feature branches
- Submit pull requests
- Report bugs and suggest features
- Improve documentation

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Support

If you find this platform helpful, consider:
- ⭐ Starring the repository
- 🐛 Reporting bugs and issues
- 💡 Suggesting new features
- 📖 Improving documentation
- 💰 Supporting the development

---

**Made with ❤️ for the Indian streaming community**

### Important Notes

1. **Test Mode**: Always test payments in Razorpay test mode before going live
2. **Compliance**: Ensure compliance with local regulations for digital payments
3. **Backup**: Regularly backup your donation data
4. **Updates**: Keep track of Razorpay API updates and platform changes

**Start supporting your favorite streamers today! 🎮💖**