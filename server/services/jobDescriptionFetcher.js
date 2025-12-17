const axios = require('axios');
const cheerio = require('cheerio');

async function fetchJobDescription(url) {
  try {
    // Fetch the webpage
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // Remove script and style elements
    $('script, style, nav, header, footer').remove();

    // Try to find job description content
    // Common selectors for job description sections
    const selectors = [
      '[class*="job-description"]',
      '[class*="description"]',
      '[id*="job-description"]',
      '[id*="description"]',
      'main',
      'article',
      '[role="main"]'
    ];

    let jobDescription = '';

    for (const selector of selectors) {
      const element = $(selector).first();
      if (element.length && element.text().trim().length > 100) {
        jobDescription = element.text().trim();
        break;
      }
    }

    // Fallback: get all text content
    if (!jobDescription || jobDescription.length < 100) {
      jobDescription = $('body').text().trim();
    }

    // Clean up the text
    jobDescription = jobDescription
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim();

    // Limit to reasonable length (first 5000 characters)
    if (jobDescription.length > 5000) {
      jobDescription = jobDescription.substring(0, 5000) + '...';
    }

    return jobDescription || null;
  } catch (error) {
    console.error('Error fetching job description:', error.message);
    return null;
  }
}

module.exports = { fetchJobDescription };

