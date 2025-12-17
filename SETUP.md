# Setup Instructions

## Quick Start

1. **Install Dependencies**
   ```bash
   npm run install-all
   ```

2. **Configure Environment Variables**
   
   Create a `.env` file in the `server` directory:
   ```
   OPENAI_API_KEY=your-openai-api-key-here
   PORT=5000
   ```
   
   To get an OpenAI API key:
   - Visit https://platform.openai.com/api-keys
   - Sign up or log in
   - Create a new API key
   - Copy and paste it into your `.env` file

3. **Start the Application**
   ```bash
   npm run dev
   ```
   
   This will start:
   - Frontend server on http://localhost:3000
   - Backend server on http://localhost:5000

4. **Open Your Browser**
   
   Navigate to http://localhost:3000 to use the application.

## Troubleshooting

### Port Already in Use
If port 3000 or 5000 is already in use, you can:
- Change the frontend port in `client/vite.config.js`
- Change the backend port in `server/.env`

### OpenAI API Errors
- Make sure your API key is correct
- Check that you have credits in your OpenAI account
- Verify the API key has proper permissions

### File Upload Issues
- Ensure the file is less than 10MB
- Supported formats: PDF, DOC, DOCX, TXT
- Check that the `server/uploads` directory exists and is writable

### Job Description URL Issues
- Some websites may block automated access
- Try using a direct link to the job posting
- The scraper works best with standard HTML job postings

