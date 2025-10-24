# 🔧 Environment Variables Setup

## 📋 Required Environment Variables

The Music Request App requires the following environment variables to be set in your `.env` file:

### 1. InstantDB Configuration
```bash
VITE_INSTANT_APP_ID=your_instantdb_app_id_here
```

### 2. Spotify API Configuration
```bash
VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id_here
VITE_SPOTIFY_CLIENT_SECRET=your_spotify_client_secret_here
```

### 3. OpenAI API Configuration
```bash
VITE_OPENAI_API_KEY=sk-proj-your_openai_api_key_here
```

## 🚀 Quick Setup

1. **Copy the example file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit the `.env` file with your actual API keys:**
   ```bash
   nano .env  # or use your preferred editor
   ```

3. **Get your API keys:**

   **OpenAI API Key:**
   - Go to https://platform.openai.com/account/api-keys
   - Create a new API key
   - Copy the key (starts with `sk-proj-`)

   **Spotify API Keys:**
   - Go to https://developer.spotify.com/dashboard
   - Create a new app
   - Copy Client ID and Client Secret

   **InstantDB App ID:**
   - Use the provided ID or create your own at https://instantdb.com

## ⚠️ Important Notes

- **Never commit your `.env` file to version control**
- The `.env` file is already in `.gitignore`
- All environment variables must start with `VITE_` to be accessible in the frontend
- Restart your development server after changing environment variables

## 🔍 Troubleshooting

If you see errors like "Missing required environment variables", check:

1. Your `.env` file exists in the project root
2. All required variables are set
3. No typos in variable names
4. You've restarted the development server

## 🧪 Testing Configuration

Run the build command to test your configuration:
```bash
npm run build
```

If successful, your environment variables are properly configured!
