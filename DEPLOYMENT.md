# LDC Via Client - Deployment Guide

This guide provides multiple options for hosting the LDC Via Client for public access.

## 🌐 Hosting Options

### 1. **GitHub Pages** (Free, Multiple Sites Allowed)
You can have **unlimited GitHub Pages sites** - one per repository! Perfect for multiple projects.

**Multiple Sites Setup:**
- Main site: `https://yourusername.github.io/` (from `yourusername.github.io` repo)
- Project sites: `https://yourusername.github.io/repo-name/` (from any public repo)

**Steps:**
```bash
# Push your code to GitHub
git remote add origin https://github.com/yourusername/ldc-via-client.git
git branch -M main
git push -u origin main

# Enable GitHub Pages in repository settings
# Settings > Pages > Source: Deploy from branch (main) > / (root)
```

**Your LDC Via Client will be at:**
`https://yourusername.github.io/ldc-via-client/`

**Custom Domain (Optional):**
1. Create a `CNAME` file with your domain: `client.yourdomain.com`
2. Configure DNS: CNAME record pointing to `yourusername.github.io`

---

### 2. **Vercel** (Free tier, Recommended Alternative)
Excellent for static sites with automatic HTTPS, continuous deployment, and custom domains.

**Deployment:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Follow prompts, your site is live!
```

**Features:**
- Automatic HTTPS
- Custom domains
- Edge functions
- Analytics

---

### 4. **AWS S3 + CloudFront** (Pay-as-you-go)
Professional solution with global CDN.

**Setup:**
```bash
# Create S3 bucket with static website hosting
aws s3 mb s3://ldc-via-client
aws s3 website s3://ldc-via-client --index-document index.html

# Upload files
aws s3 sync . s3://ldc-via-client --exclude ".git/*"

# Create CloudFront distribution for HTTPS and CDN
```

**Features:**
- Global CDN
- Custom SSL certificates
- Fine-grained access control
- Integration with AWS services

---

### 5. **Cloudflare Pages** (Free tier available)
Fast, secure, and includes Cloudflare's CDN.

**Deployment:**
```bash
# Connect GitHub repo to Cloudflare Pages
# Or use Wrangler CLI:
npm install -g wrangler
wrangler pages publish . --project-name=ldc-via-client
```

**Features:**
- Cloudflare CDN included
- DDoS protection
- Web Analytics
- Workers for serverless functions

---

### 6. **Firebase Hosting** (Free tier available)
Google's hosting solution with excellent performance.

**Setup:**
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Initialize
firebase init hosting

# Deploy
firebase deploy
```

**firebase.json:**
```json
{
  "hosting": {
    "public": ".",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [
      {
        "source": "/**",
        "headers": [
          {
            "key": "Access-Control-Allow-Origin",
            "value": "*"
          }
        ]
      }
    ]
  }
}
```

---

## 🔒 Security Considerations

### 1. **API Key Protection**
⚠️ **Never hardcode API keys in the client code!**

**Options:**
- Let users enter their own API keys (current approach) ✅
- Use a proxy backend to hide keys
- Implement OAuth flow

### 2. **CORS Configuration**
Ensure your LDC Via API server allows requests from your client domain:

```javascript
// In LDC Via API app.js
app.use(cors({
  origin: [
    'https://client.yourdomain.com',
    'https://yourusername.github.io',
    'http://localhost:8000' // for development
  ],
  credentials: true,
  allowedHeaders: ['Content-Type', 'apikey']
}));
```

### 3. **HTTPS Required**
Always use HTTPS in production to protect API keys in transit.

---

## 📦 Pre-Deployment Checklist

### 1. **Update API Base URL**
Create a configuration file:

```javascript
// js/config.js
const config = {
  defaultApiUrl: 'https://api.yourdomain.com/2.0',
  allowCustomUrl: true // Let users override
};
```

### 2. **Optimize Assets**
```bash
# Minify CSS
npx csso css/styles.css -o css/styles.min.css

# Minify JavaScript (optional, be careful with ES6)
npx terser js/app.js -o js/app.min.js
```

### 3. **Add Error Pages**
Create `404.html` for better error handling.

### 4. **Add Meta Tags**
Update `index.html`:
```html
<meta name="description" content="LDC Via Client - Manage your documents">
<meta property="og:title" content="LDC Via Client">
<meta property="og:description" content="Web interface for LDC Via API">
<meta property="og:image" content="https://yourdomain.com/preview.png">
```

### 5. **Add Analytics (Optional)**
```html
<!-- Google Analytics or similar -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID"></script>
```

---

## 🚀 Quick Start Recommendations

### For Personal/Testing Use:
**→ GitHub Pages**
- Zero configuration
- Free unlimited repositories
- HTTPS included
- Perfect for multiple projects

### For Production/Business Use:
**→ Vercel or Cloudflare Pages with Git integration**
- Continuous deployment
- Environment variables
- Custom domain
- Performance monitoring

### For Enterprise Use:
**→ AWS S3 + CloudFront or Cloudflare Pages**
- Scalability
- Advanced security
- Global CDN
- SLA guarantees

---

## 📝 Environment-Specific Configurations

Create multiple configuration files:

```javascript
// js/environments.js
const environments = {
  production: {
    apiUrl: 'https://api.ldcvia.com/2.0',
    debug: false
  },
  staging: {
    apiUrl: 'https://staging-api.ldcvia.com/2.0',
    debug: true
  },
  development: {
    apiUrl: 'http://localhost:3000/2.0',
    debug: true
  }
};

// Detect environment
const currentEnv = window.location.hostname === 'localhost' ? 'development' : 
                  window.location.hostname.includes('staging') ? 'staging' : 
                  'production';

const config = environments[currentEnv];
```

---

## 🔄 Continuous Deployment

### GitHub Actions Example
Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./
```

---

## 🆘 Troubleshooting

### CORS Issues
- Check API server CORS configuration
- Ensure API URL uses HTTPS in production
- Verify allowed headers include 'apikey'

### API Connection Failed
- Check if API server is accessible from public internet
- Verify firewall rules
- Test with curl: `curl -H "apikey: YOUR_KEY" https://api.domain.com/2.0/databases`

### Mixed Content Errors
- Ensure all resources use HTTPS
- Update API URL to use HTTPS

---

## 📞 Support

For deployment issues:
- GitHub Pages: [docs.github.com/pages](https://docs.github.com/pages)
- Netlify: [docs.netlify.com](https://docs.netlify.com)
- Vercel: [vercel.com/docs](https://vercel.com/docs)

For LDC Via specific issues:
- Check the main README.md
- Open an issue on GitHub