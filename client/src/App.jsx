import { useState } from 'react'
import axios from 'axios'
import './App.css'

function App() {
  // ============================================
  // STATE MANAGEMENT
  // ============================================
  // Think of state like "memory" - these variables remember things
  // useState(initialValue) creates a variable that React watches
  // When it changes, React re-renders (redraws) the page
  
  const [step, setStep] = useState(1)              // Which step are we on? 1=Upload, 2=Filters, 3=Results
  const [resumeFile, setResumeFile] = useState(null)  // The file the user selected
  const [loading, setLoading] = useState(false)    // Are we waiting for something?
  const [error, setError] = useState('')           // Any error messages to show
  const [jobs, setJobs] = useState([])             // The list of jobs we found
  const [keywords, setKeywords] = useState(null)   // Skills extracted from resume
  
  // NEW: Filter state - what the user wants to filter by
  const [filters, setFilters] = useState({
    experienceLevel: '',   // "internship", "entry", "junior", "mid", "senior"
    location: '',          // City/state or "remote"
    jobType: ''            // "full-time", "part-time", "contract"
  })

  // ============================================
  // EVENT HANDLERS
  // ============================================
  // These are functions that run when the user does something
  
  // When user picks a file from their computer
  const handleFileChange = (e) => {
    const file = e.target.files[0]  // Get the first file they selected
    if (file) {
      setResumeFile(file)  // Remember the file
      setError('')         // Clear any old errors
    }
  }

  // When user clicks "Continue to Filters"
  // This uploads the resume and extracts keywords, then shows filter step
  const handleUpload = async () => {
    if (!resumeFile) {
      setError('Please select a resume file')
      return  // Stop here if no file
    }

    setLoading(true)   // Show "loading" spinner
    setError('')       // Clear old errors

    try {
      // FormData is how we send files to a server
      // It's like putting your resume in an envelope
      const formData = new FormData()
      formData.append('resume', resumeFile)

      // axios.post sends data to the server
      // '/api/analyze-resume' is the URL we're sending to
      const response = await axios.post('/api/analyze-resume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'  // Tell server "this contains a file"
        }
      })

      // Server responds with keywords it found
      setKeywords(response.data.keywords)
      setStep(2)  // Move to filter step
    } catch (err) {
      // Something went wrong - show error message
      setError(err.response?.data?.error || 'Failed to upload and analyze resume')
    } finally {
      setLoading(false)  // Hide loading spinner
    }
  }

  // When user clicks "Search Jobs" after setting filters
  const handleSearch = async () => {
    setLoading(true)
    setError('')
    setJobs([])

    try {
      // Send keywords + filters to the server
      // Server will search for jobs matching both
      const response = await axios.post('/api/search-jobs', {
        keywords: keywords,
        filters: filters
      })

      setJobs(response.data.jobs || [])
      setStep(3)  // Move to results step
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to search for jobs')
    } finally {
      setLoading(false)
    }
  }

  // Reset everything and start over
  const handleReset = () => {
    setStep(1)
    setResumeFile(null)
    setJobs([])
    setKeywords(null)
    setFilters({ experienceLevel: '', location: '', jobType: '' })
    setError('')
  }

  // Helper function to update one filter at a time
  // This is a common pattern: spread operator (...) copies old values,
  // then we override just the one we want to change
  const updateFilter = (key, value) => {
    setFilters(prev => ({
      ...prev,      // Keep all existing filters
      [key]: value  // Update just this one (e.g., [key]="experienceLevel", value="junior")
    }))
  }

  // ============================================
  // RENDER (what shows on screen)
  // ============================================
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">ResumePro</h1>
          <p className="text-gray-600">Find Jobs Matching Your Resume</p>
        </div>

        {/* Progress indicator - shows which step we're on */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="flex items-center justify-center gap-4">
            {/* Step 1 indicator */}
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${step >= 1 ? 'bg-blue-600' : 'bg-gray-300'}`}>1</div>
              <span className="font-medium">Upload</span>
            </div>
            <div className={`w-16 h-1 ${step >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
            {/* Step 2 indicator */}
            <div className={`flex items-center gap-2 ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${step >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`}>2</div>
              <span className="font-medium">Filters</span>
            </div>
            <div className={`w-16 h-1 ${step >= 3 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
            {/* Step 3 indicator */}
            <div className={`flex items-center gap-2 ${step >= 3 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${step >= 3 ? 'bg-blue-600' : 'bg-gray-300'}`}>3</div>
              <span className="font-medium">Results</span>
            </div>
          </div>
        </div>

        {/* Error message - shows if something went wrong */}
        {error && (
          <div className="max-w-2xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Main content area - changes based on which step */}
        <div className="flex gap-6 justify-center">
          
          {/* ====== STEP 1: UPLOAD RESUME ====== */}
          {step === 1 && (
            <div className="w-full max-w-2xl">
              <div className="bg-white rounded-lg shadow-xl p-8">
                <h2 className="text-2xl font-semibold text-gray-700 mb-4">
                  Step 1: Upload Your Resume
                </h2>
                <p className="text-gray-600 mb-6">
                  We'll analyze your resume to find your skills and match you with relevant jobs.
                </p>
                
                {/* File upload area */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors mb-6">
                  <input
                    type="file"
                    id="resume-upload"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={loading}
                  />
                  <label htmlFor="resume-upload" className={`cursor-pointer block ${loading ? 'opacity-50' : ''}`}>
                    <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                      <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="mt-2 block text-sm font-medium text-gray-700">
                      {resumeFile ? resumeFile.name : 'Click to upload or drag and drop'}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">PDF, DOC, DOCX, or TXT (MAX. 10MB)</span>
                  </label>
                </div>

                <button
                  onClick={handleUpload}
                  disabled={loading || !resumeFile}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Analyzing Resume...' : 'Continue to Filters →'}
                </button>

                {loading && (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="mt-2 text-gray-600">Extracting skills from your resume...</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ====== STEP 2: SET FILTERS ====== */}
          {step === 2 && (
            <div className="w-full max-w-2xl">
              <div className="bg-white rounded-lg shadow-xl p-8">
                <h2 className="text-2xl font-semibold text-gray-700 mb-4">
                  Step 2: Set Your Preferences
                </h2>
                <p className="text-gray-600 mb-6">
                  Tell us what kind of jobs you're looking for.
                </p>

                {/* Show detected skills */}
                {keywords && (
                  <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-semibold text-gray-700 mb-2">Detected Skills:</h3>
                    <div className="flex flex-wrap gap-2">
                      {keywords.technologies?.slice(0, 10).map((tech, idx) => (
                        <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Filter options */}
                <div className="space-y-4">
                  {/* Experience Level filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Experience Level
                    </label>
                    <select
                      value={filters.experienceLevel}
                      onChange={(e) => updateFilter('experienceLevel', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Any Experience Level</option>
                      <option value="internship">Internship</option>
                      <option value="entry">Entry Level</option>
                      <option value="junior">Junior (1-2 years)</option>
                      <option value="mid">Mid-Level (3-5 years)</option>
                      <option value="senior">Senior (5+ years)</option>
                    </select>
                  </div>

                  {/* Location filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location
                    </label>
                    <input
                      type="text"
                      value={filters.location}
                      onChange={(e) => updateFilter('location', e.target.value)}
                      placeholder="e.g., New York, Remote, San Francisco"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {/* Quick location buttons */}
                    <div className="flex gap-2 mt-2">
                      {['Remote', 'New York', 'San Francisco', 'Austin'].map((loc) => (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => updateFilter('location', loc)}
                          className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                            filters.location === loc
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                          }`}
                        >
                          {loc}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Job Type filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Job Type
                    </label>
                    <select
                      value={filters.jobType}
                      onChange={(e) => updateFilter('jobType', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Any Job Type</option>
                      <option value="full-time">Full-Time</option>
                      <option value="part-time">Part-Time</option>
                      <option value="contract">Contract</option>
                      <option value="internship">Internship</option>
                    </select>
                  </div>
                </div>

                {/* Navigation buttons */}
                <div className="flex gap-4 mt-8">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleSearch}
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                  >
                    {loading ? 'Searching...' : 'Search Jobs →'}
                  </button>
                </div>

                {loading && (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="mt-2 text-gray-600">Searching for matching jobs...</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ====== STEP 3: JOB RESULTS ====== */}
          {step === 3 && (
            <>
              {/* Left side - Summary and filters */}
              <div className="w-full max-w-md">
                <div className="bg-white rounded-lg shadow-xl p-6 sticky top-8">
                  <h2 className="text-xl font-bold text-gray-800 mb-4">Your Search</h2>
                  
                  {/* Show detected skills */}
                  {keywords && (
                    <div className="mb-4">
                      <h3 className="text-sm font-medium text-gray-600 mb-2">Skills:</h3>
                      <div className="flex flex-wrap gap-1">
                        {keywords.technologies?.slice(0, 6).map((tech, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Show active filters */}
                  <div className="mb-4">
                    <h3 className="text-sm font-medium text-gray-600 mb-2">Filters:</h3>
                    <div className="space-y-1 text-sm">
                      {filters.experienceLevel && (
                        <p><span className="text-gray-500">Level:</span> {filters.experienceLevel}</p>
                      )}
                      {filters.location && (
                        <p><span className="text-gray-500">Location:</span> {filters.location}</p>
                      )}
                      {filters.jobType && (
                        <p><span className="text-gray-500">Type:</span> {filters.jobType}</p>
                      )}
                      {!filters.experienceLevel && !filters.location && !filters.jobType && (
                        <p className="text-gray-400">No filters applied</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setStep(2)}
                      className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
                    >
                      Edit Filters
                    </button>
                    <button
                      onClick={handleReset}
                      className="flex-1 bg-red-100 text-red-700 py-2 px-4 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors"
                    >
                      Start Over
                    </button>
                  </div>
                </div>
              </div>

              {/* Right side - Job listings */}
              <div className="w-full max-w-2xl">
                <div className="bg-white rounded-lg shadow-xl p-6">
                  <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Matching Jobs ({jobs.length})
                  </h2>
                  
                  {jobs.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No jobs found matching your criteria.</p>
                      <p className="text-sm mt-2">Try adjusting your filters.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto">
                      {jobs.map((job, index) => (
                        <div
                          key={job.id || index}
                          className="border border-gray-200 rounded-lg p-4 hover:border-blue-400 hover:shadow-md transition-all"
                        >
                          <h3 className="font-semibold text-lg text-gray-800 mb-1">
                            {job.title}
                          </h3>
                          <p className="text-blue-600 text-sm font-medium mb-1">{job.company}</p>
                          <p className="text-gray-500 text-xs mb-2">
                            {job.location} {job.postedDate && `• ${job.postedDate}`}
                          </p>
                          {job.salary && (
                            <p className="text-green-600 text-sm mb-2">{job.salary}</p>
                          )}
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                          >
                            Apply Now →
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
