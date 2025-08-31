# GitHub Pages Setup for LDC Via Client

## ✅ Yes, You Can Have Multiple GitHub Pages Sites!

GitHub allows **unlimited GitHub Pages sites** - one per public repository. Since you already have one, you can definitely add this LDC Via Client as another one.

### Your Sites Structure:
- **Organization main site**: `https://ldcvia.github.io/` (if you have ldcvia.github.io repo)
- **Existing project sites**: `https://ldcvia.github.io/existing-repo/` (unaffected!)
- **LDC Via Client**: `https://ldcvia.github.io/ldcvia-client/` ← New one!

## 🚀 Step-by-Step Setup

### 1. Push to GitHub
```bash
cd /Users/mattwhite/Documents/github/ldc-via-client

# Remote already configured for LDCVia organization
git remote add origin https://github.com/LDCVia/ldcvia-client.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### 2. Enable GitHub Pages
1. Go to your repository: `https://github.com/LDCVia/ldcvia-client`
2. Click **Settings** tab
3. Scroll down to **Pages** section (left sidebar)
4. Under **Source**:
   - Select: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/ (root)**
5. Click **Save**

### 3. Wait for Deployment
- GitHub will show: "Your site is ready to be published"
- Wait 2-5 minutes for first deployment
- You'll get: ✅ "Your site is live at `https://ldcvia.github.io/ldcvia-client/`"

### 4. Test Your Site
Visit: `https://ldcvia.github.io/ldcvia-client/`

## 🔧 Configuration for GitHub Pages

### Update API Configuration
Since the site will be served from a subdirectory, you might want to update the default API URL:

**Option A: Let users configure (current approach - works fine)**
- Users enter their own API URL ✅

**Option B: Set a default in code**
```javascript
// In js/app.js, update the config:
this.config = {
    baseUrl: 'https://api.yourdomain.com/2.0', // Your API server
    apiKey: ''
};
```

### Add Custom Domain (Optional)
If you want a custom domain like `client.yourdomain.com`:

1. **Create CNAME file**:
```bash
echo "client.yourdomain.com" > CNAME
git add CNAME
git commit -m "Add custom domain"
git push
```

2. **Configure DNS**:
   - Add CNAME record: `client` → `ldcvia.github.io`

3. **Enable HTTPS** (GitHub does this automatically)

## 🎯 GitHub Pages Benefits

### ✅ Advantages:
- **Free forever**
- **Unlimited repositories** (unlimited sites)
- **Automatic HTTPS**
- **Custom domains supported**
- **No build process needed** for static sites
- **Git-based deployment**
- **Global CDN included**

### ⚠️ Limitations:
- Public repositories only (for free accounts)
- 1GB soft limit per repository
- No server-side processing
- Static sites only

## 🔄 Deployment Workflow

### Automatic Updates:
Every time you push to the `main` branch, GitHub automatically updates your live site!

```bash
# Make changes to your code
git add .
git commit -m "Update feature X"
git push

# Site automatically updates in 1-2 minutes!
```

### Manual Trigger:
You can also manually trigger deployments in:
`Repository Settings > Pages > Source > Re-deploy`

## 🚨 Troubleshooting

### Site Not Loading?
1. Check repository is **public**
2. Verify **Pages is enabled** in Settings
3. Wait 5-10 minutes for first deployment
4. Check for **build errors** in the Actions tab

### 404 Errors?
1. Ensure `index.html` is in the root directory ✅
2. Check file paths are correct
3. All file names are case-sensitive on GitHub

### API Connection Issues?
1. **CORS**: Make sure your API server allows requests from `https://ldcvia.github.io`
2. **HTTPS**: API must use HTTPS when accessed from GitHub Pages (mixed content policy)

## 🔐 Security Considerations

### API Keys:
- ✅ **Current approach is secure**: Users enter their own keys
- ✅ **Keys stored in localStorage** (client-side only)
- ✅ **No server-side secrets** to worry about

### CORS Headers:
Make sure your LDC Via API server includes:
```javascript
app.use(cors({
  origin: [
    'https://ldcvia.github.io',
    'http://localhost:8000' // for development
  ],
  credentials: true,
  allowedHeaders: ['Content-Type', 'apikey']
}));
```

## 📊 Example URLs

For the LDCVia organization:
- **Repository**: `https://github.com/LDCVia/ldcvia-client`
- **Live Site**: `https://ldcvia.github.io/ldcvia-client/`
- **Custom Domain**: `https://client.yourdomain.com` (if configured)

## 🎉 Ready to Deploy?

Run these commands when you're ready:

```bash
# From your ldc-via-client directory (already configured!)
git push -u origin main

# Then enable Pages in GitHub repository settings at:
# https://github.com/LDCVia/ldcvia-client/settings/pages
```

Your LDC Via Client will be live and accessible worldwide! 🌍