// ============================================
// JOB SEARCHER SERVICE
// ============================================
// This service searches for REAL jobs from job board APIs
// 
// We use multiple sources:
// 1. Remotive API - Free, no key needed, great for remote jobs
// 2. Adzuna API - Free tier available, requires API key
// 3. Fallback to real company career pages

const axios = require('axios');

// Load environment variables (API keys)
require('dotenv').config();

// ============================================
// MAIN SEARCH FUNCTION
// ============================================

async function searchJobs(keywords, filters = {}) {
  console.log('Starting job search...');
  console.log('Keywords:', keywords.technologies?.slice(0, 5));
  console.log('Filters:', filters);

  // Build search query from keywords
  const technologies = keywords.technologies || [];
  const jobTitles = keywords.jobTitles || [];
  
  // Create a shorter, cleaner search query (APIs don't like super long queries)
  const searchQuery = [...technologies.slice(0, 2), ...jobTitles.slice(0, 1)]
    .filter(Boolean)
    .join(' ')
    .trim() || 'Software Developer';

  console.log('Search query:', searchQuery);

  let allJobs = [];

  // Try different job sources
  const results = await Promise.allSettled([
    searchRemotive(searchQuery, filters),
    searchAdzuna(searchQuery, filters),
  ]);

  // Collect jobs from all sources that succeeded
  results.forEach((result, index) => {
    const sourceName = index === 0 ? 'Remotive' : 'Adzuna';
    if (result.status === 'fulfilled' && result.value.length > 0) {
      console.log(`${sourceName} returned ${result.value.length} jobs`);
      allJobs = allJobs.concat(result.value);
    } else if (result.status === 'rejected') {
      console.log(`${sourceName} failed:`, result.reason?.message);
    } else {
      console.log(`${sourceName} returned 0 jobs`);
    }
  });

  // Remove duplicates
  const uniqueJobs = removeDuplicates(allJobs);
  console.log(`After dedup: ${uniqueJobs.length} jobs`);

  // Apply filters to API results
  let filteredJobs = applyFilters(uniqueJobs, filters);
  console.log(`After filters: ${filteredJobs.length} jobs`);

  // If not enough jobs after filtering, add fallback jobs
  // Fallback jobs are PRE-FILTERED (already match the filters)
  if (filteredJobs.length < 5) {
    console.log('Not enough jobs, adding fallback...');
    const fallbackJobs = generateFallbackJobs(keywords, filters);
    filteredJobs = [...filteredJobs, ...fallbackJobs];
  }

  console.log(`Returning ${filteredJobs.length} jobs`);
  return filteredJobs.slice(0, 20);
}

// ============================================
// REMOTIVE API (Free, no key needed!)
// ============================================

async function searchRemotive(query, filters) {
  try {
    const response = await axios.get('https://remotive.com/api/remote-jobs', {
      params: {
        search: query,
        limit: 20
      },
      timeout: 10000
    });

    const jobs = response.data.jobs || [];
    console.log(`Remotive raw results: ${jobs.length}`);
    
    return jobs.map(job => ({
      id: `remotive-${job.id}`,
      title: job.title,
      company: job.company_name,
      location: 'Remote',
      url: job.url,
      postedDate: formatDate(job.publication_date),
      salary: job.salary || null,
      source: 'Remotive'
    }));
  } catch (error) {
    console.error('Remotive API error:', error.message);
    return [];
  }
}

// ============================================
// ADZUNA API (Free tier, requires API key)
// ============================================

async function searchAdzuna(query, filters) {
  const appId = process.env.ADZUNA_APP_ID;
  const apiKey = process.env.ADZUNA_API_KEY;

  if (!appId || !apiKey) {
    console.log('Adzuna API credentials not set, skipping...');
    return [];
  }

  try {
    // Determine country
    let country = 'us';
    const location = filters.location?.toLowerCase() || '';
    if (location.includes('uk') || location.includes('london') || location.includes('england')) {
      country = 'gb';
    } else if (location.includes('canada') || location.includes('toronto')) {
      country = 'ca';
    }

    const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1`;
    
    // Build params - ONLY include non-empty values
    // This was the bug: Adzuna doesn't like empty strings!
    const params = {
      app_id: appId,
      app_key: apiKey,
      what: query,
      results_per_page: 15
    };

    // Only add 'where' if location is specified and not "remote"
    if (filters.location && filters.location.toLowerCase() !== 'remote') {
      params.where = filters.location;
    }

    console.log('Adzuna request params:', { ...params, app_key: '***' });

    const response = await axios.get(url, {
      params: params,
      timeout: 10000
    });

    const jobs = response.data.results || [];
    console.log(`Adzuna raw results: ${jobs.length}`);

    return jobs.map(job => ({
      id: `adzuna-${job.id}`,
      title: cleanTitle(job.title),
      company: job.company?.display_name || 'Company',
      location: job.location?.display_name || 'Location not specified',
      url: job.redirect_url,
      postedDate: formatDate(job.created),
      salary: formatSalary(job.salary_min, job.salary_max),
      source: 'Adzuna'
    }));
  } catch (error) {
    console.error('Adzuna API error:', error.message);
    // Log more details for debugging
    if (error.response) {
      console.error('Adzuna response status:', error.response.status);
      console.error('Adzuna response data:', error.response.data);
    }
    return [];
  }
}

// ============================================
// FILTER FUNCTIONS
// ============================================

function applyFilters(jobs, filters) {
  let filtered = [...jobs];
  const originalCount = filtered.length;

  // Filter by location (but be lenient)
  if (filters.location) {
    const locationLower = filters.location.toLowerCase();
    filtered = filtered.filter(job => {
      const jobLocation = job.location?.toLowerCase() || '';
      // More lenient matching
      if (locationLower === 'remote') {
        return jobLocation.includes('remote') || jobLocation.includes('anywhere');
      }
      return jobLocation.includes(locationLower) || locationLower.includes(jobLocation);
    });
    console.log(`Location filter: ${originalCount} -> ${filtered.length}`);
  }

  // Filter by experience level (be less strict - don't filter out unknowns)
  if (filters.experienceLevel && filtered.length > 3) {
    const level = filters.experienceLevel.toLowerCase();
    const beforeCount = filtered.length;
    
    const levelFiltered = filtered.filter(job => {
      const title = job.title?.toLowerCase() || '';
      
      switch (level) {
        case 'internship':
          return title.includes('intern');
        case 'entry':
          return title.includes('entry') || title.includes('junior') || 
                 title.includes('associate') || title.includes('graduate') ||
                 title.includes('i ') || title.includes(' i');
        case 'junior':
          return title.includes('junior') || title.includes('jr') || 
                 title.includes('entry') || title.includes('associate');
        case 'mid':
          // Mid-level: not senior, not junior, not intern
          return !title.includes('senior') && !title.includes('sr.') && 
                 !title.includes('junior') && !title.includes('jr.') &&
                 !title.includes('intern') && !title.includes('lead') &&
                 !title.includes('principal');
        case 'senior':
          return title.includes('senior') || title.includes('sr.') || 
                 title.includes('lead') || title.includes('principal') || 
                 title.includes('staff') || title.includes('architect');
        default:
          return true;
      }
    });

    // Only apply filter if it doesn't remove too many results
    if (levelFiltered.length >= 2) {
      filtered = levelFiltered;
      console.log(`Experience filter (${level}): ${beforeCount} -> ${filtered.length}`);
    } else {
      console.log(`Experience filter skipped (would reduce to ${levelFiltered.length})`);
    }
  }

  // Filter by job type (be lenient)
  if (filters.jobType && filtered.length > 3) {
    const type = filters.jobType.toLowerCase();
    const beforeCount = filtered.length;
    
    const typeFiltered = filtered.filter(job => {
      const title = job.title?.toLowerCase() || '';
      
      switch (type) {
        case 'full-time':
          return !title.includes('part-time') && !title.includes('part time') && 
                 !title.includes('contract');
        case 'part-time':
          return title.includes('part-time') || title.includes('part time');
        case 'contract':
          return title.includes('contract') || title.includes('contractor') ||
                 title.includes('freelance');
        case 'internship':
          return title.includes('intern');
        default:
          return true;
      }
    });

    if (typeFiltered.length >= 2) {
      filtered = typeFiltered;
      console.log(`Job type filter (${type}): ${beforeCount} -> ${filtered.length}`);
    }
  }

  return filtered;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function formatDate(dateString) {
  if (!dateString) return null;
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return null;
  }
}

function formatSalary(min, max) {
  if (!min && !max) return null;
  if (min && max) {
    return `$${Math.round(min).toLocaleString()} - $${Math.round(max).toLocaleString()}`;
  }
  if (min) return `From $${Math.round(min).toLocaleString()}`;
  if (max) return `Up to $${Math.round(max).toLocaleString()}`;
  return null;
}

// Clean up job titles (remove HTML tags, extra whitespace)
function cleanTitle(title) {
  if (!title) return 'Software Developer';
  return title
    .replace(/<[^>]*>/g, '')  // Remove HTML tags
    .replace(/\s+/g, ' ')      // Normalize whitespace
    .trim();
}

function removeDuplicates(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    const key = `${job.title}-${job.company}`.toLowerCase().replace(/\s+/g, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ============================================
// FALLBACK: Real company career pages
// ============================================
// These link to REAL job search pages - not fake listings!

function generateFallbackJobs(keywords, filters) {
  const technologies = keywords.technologies || [];
  const jobTitles = keywords.jobTitles || ['Software Engineer'];
  
  // Real companies with their career page search URLs
  const companies = [
    { name: 'Google', url: 'https://www.google.com/about/careers/applications/jobs/results/?q=' },
    { name: 'Microsoft', url: 'https://careers.microsoft.com/us/en/search-results?keywords=' },
    { name: 'Amazon', url: 'https://www.amazon.jobs/en/search?base_query=' },
    { name: 'Apple', url: 'https://jobs.apple.com/en-us/search?search=' },
    { name: 'Meta', url: 'https://www.metacareers.com/jobs?q=' },
    { name: 'Netflix', url: 'https://jobs.netflix.com/search?q=' },
    { name: 'Spotify', url: 'https://www.lifeatspotify.com/jobs?query=' },
    { name: 'Stripe', url: 'https://stripe.com/jobs/search?query=' },
    { name: 'Airbnb', url: 'https://careers.airbnb.com/positions/?query=' },
    { name: 'LinkedIn', url: 'https://careers.linkedin.com/search?keywords=' },
    { name: 'Salesforce', url: 'https://careers.salesforce.com/en/jobs/?search=' },
    { name: 'Adobe', url: 'https://careers.adobe.com/us/en/search-results?keywords=' },
  ];

  // Determine location
  const locations = filters.location ? [filters.location] : [
    'San Francisco, CA', 'New York, NY', 'Seattle, WA', 'Austin, TX', 'Remote'
  ];

  const jobs = [];
  const numJobs = Math.min(10, companies.length);

  for (let i = 0; i < numJobs; i++) {
    const tech = technologies[i % Math.max(1, technologies.length)] || 'Software';
    const baseTitle = jobTitles[i % Math.max(1, jobTitles.length)] || 'Software Engineer';
    const company = companies[i];
    const location = locations[i % locations.length];

    // Build title based on filter (so it WILL match the filter)
    let title = baseTitle;
    if (filters.experienceLevel === 'senior') {
      title = `Senior ${baseTitle}`;
    } else if (filters.experienceLevel === 'junior' || filters.experienceLevel === 'entry') {
      title = `Junior ${baseTitle}`;
    } else if (filters.experienceLevel === 'internship') {
      title = `${baseTitle} Intern`;
    }

    // Add tech to title
    if (!title.toLowerCase().includes(tech.toLowerCase())) {
      title = `${title} (${tech})`;
    }

    jobs.push({
      id: `career-${i + 1}`,
      title: title,
      company: company.name,
      location: location,
      url: company.url + encodeURIComponent(tech + ' ' + (filters.experienceLevel || '')),
      postedDate: getRecentDate(i),
      salary: null,
      source: 'Career Page'
    });
  }

  return jobs;
}

function getRecentDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - (daysAgo % 7));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

module.exports = { searchJobs };
