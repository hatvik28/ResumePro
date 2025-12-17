# ResumePro - AI-Powered Job Matching

Upload your resume, set your preferences, and find matching jobs from real job boards!

## How It Works

1. **Upload Resume** → We extract your skills and technologies
2. **Set Filters** → Choose experience level, location, and job type
3. **View Jobs** → See real job listings that match your profile

## Quick Start

### 1. Install Dependencies

```bash
npm run install-all
```

### 2. Set Up Environment Variables

Create a `.env` file in the `server` folder:

```env
PORT=5000
OPENAI_API_KEY=your-openai-key        # Optional: Better keyword extraction
ADZUNA_APP_ID=your-adzuna-app-id      # Optional: More job sources
ADZUNA_API_KEY=your-adzuna-api-key    # Optional: More job sources
```

**Getting API Keys:**

- **OpenAI** (optional): https://platform.openai.com/api-keys
- **Adzuna** (optional, free): https://developer.adzuna.com/

The app works without these keys - it will use fallback methods.

### 3. Start the App

```bash
npm run dev
```

### 4. Open in Browser

Go to: http://localhost:3000

## Project Structure

```
ResumePro/
├── client/                    # Frontend (React)
│   └── src/
│       └── App.jsx           # Main UI component
├── server/                    # Backend (Express)
│   ├── index.js              # API routes
│   └── services/
│       ├── keywordExtractor.js   # Extracts skills from resume
│       └── jobSearcher.js        # Searches for jobs
└── package.json              # Root package file
```

## Understanding the Code

### Frontend (App.jsx)

- **State**: Variables that React watches and re-renders when changed
- **Handlers**: Functions that run when user clicks/types
- **JSX**: HTML-like syntax that React uses to build the UI

### Backend (index.js)

- **Routes**: Different URLs the server responds to
- **Middleware**: Functions that process every request
- **Controllers**: Handle specific actions (upload, search)

### Services

- **keywordExtractor.js**: Reads resume files and finds technologies/skills
- **jobSearcher.js**: Calls job APIs and filters results

## Job Sources

1. **Remotive API** - Free, no key needed (remote jobs)
2. **Adzuna API** - Free tier with API key (millions of jobs)
3. **Fallback** - Links to real company career pages

## Filters

- **Experience Level**: Internship, Entry, Junior, Mid, Senior
- **Location**: Any city or "Remote"
- **Job Type**: Full-time, Part-time, Contract, Internship

## Troubleshooting

**"npm not recognized"**

```powershell
$env:PATH += ";C:\Program Files\nodejs"
```

**"Connection refused" error**
The backend isn't running. Make sure `npm run dev` is running.

**No jobs found**

- Try broader search terms
- Remove some filters
- Check if APIs are working (look at terminal output)

## License

MIT
