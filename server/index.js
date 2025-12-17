// ============================================
// SERVER SETUP
// ============================================
// This file is the "entry point" - it's the first thing that runs
// Think of it as the receptionist who directs requests to the right place

const express = require('express');       // Express is a framework for building web servers
const cors = require('cors');             // CORS allows our frontend to talk to our backend
const multer = require('multer');         // Multer handles file uploads
const path = require('path');             // Path helps us work with file paths
const fs = require('fs');                 // fs = "file system" - lets us read/write files
const { extractKeywordsFromResume } = require('./services/keywordExtractor');
const { searchJobs } = require('./services/jobSearcher');

// Create the Express app - this IS our server
const app = express();
const PORT = process.env.PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================
// Middleware are functions that run on EVERY request
// They process the request before it reaches our route handlers

app.use(cors());                          // Allow requests from our frontend (different port)
app.use(express.json());                  // Parse JSON data in request bodies
app.use(express.urlencoded({ extended: true }));  // Parse form data

// ============================================
// FILE UPLOAD SETUP
// ============================================
// Create a folder to store uploaded files (if it doesn't exist)
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure how Multer handles file uploads
const storage = multer.diskStorage({
  // WHERE to save the file
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  // WHAT to name the file (we add timestamp to make it unique)
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },  // Max 10MB
  // Only allow certain file types
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);   // Accept the file
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.'));
    }
  }
});

// ============================================
// API ROUTES
// ============================================
// Routes are like different "pages" or "actions" our server can handle
// Each route has a METHOD (GET, POST, etc.) and a PATH (/api/something)

// ROUTE 1: Analyze Resume (Step 1)
// This extracts keywords from the uploaded resume
app.post('/api/analyze-resume', upload.single('resume'), async (req, res) => {
  try {
    // Check if a file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('Analyzing resume:', req.file.filename);

    // Call our keyword extractor service
    // This reads the file and pulls out skills, technologies, etc.
    const keywords = await extractKeywordsFromResume(req.file.filename);

    // Send back the keywords to the frontend
    // The frontend will show these and ask user for filters
    res.json({
      message: 'Resume analyzed successfully',
      filename: req.file.filename,
      keywords: keywords
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ROUTE 2: Search Jobs (Step 2)
// This searches for jobs based on keywords + filters
app.post('/api/search-jobs', async (req, res) => {
  try {
    // Get keywords and filters from the request body
    // req.body contains the JSON data the frontend sent
    const { keywords, filters } = req.body;

    if (!keywords) {
      return res.status(400).json({ error: 'Keywords are required' });
    }

    console.log('Searching jobs with filters:', filters);

    // Call our job search service
    // It will find real jobs that match the keywords and filters
    const jobs = await searchJobs(keywords, filters);

    // Send back the jobs
    res.json({
      message: 'Jobs found successfully',
      count: jobs.length,
      jobs: jobs
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ROUTE 3: Health Check
// A simple endpoint to check if the server is running
// Useful for monitoring and debugging
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// ============================================
// START THE SERVER
// ============================================
// This makes the server start listening for requests
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
