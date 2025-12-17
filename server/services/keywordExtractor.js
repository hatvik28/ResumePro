const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const OpenAI = require('openai');

require('dotenv').config();

let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

async function extractTextFromFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  
  if (ext === '.txt') {
    return fs.readFileSync(filePath, 'utf-8');
  } else if (ext === '.docx' || ext === '.doc') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  } else if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }
  
  return '';
}

async function extractKeywords(resumeText) {
  // If OpenAI is not available, use fallback
  if (!openai) {
    console.log('OpenAI API key not set, using fallback keyword extraction');
    return extractKeywordsFallback(resumeText);
  }

  const prompt = `Analyze this resume and extract:
1. Programming languages and technologies (e.g., Python, JavaScript, React, HTML, CSS, Node.js, etc.)
2. Skills and competencies
3. Job titles/roles mentioned
4. Industry keywords

Return a JSON object with this structure:
{
  "technologies": ["technology1", "technology2", ...],
  "skills": ["skill1", "skill2", ...],
  "jobTitles": ["title1", "title2", ...],
  "keywords": ["keyword1", "keyword2", ...]
}

RESUME TEXT:
${resumeText.substring(0, 3000)}

Return ONLY the JSON object, no other text.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are an expert at analyzing resumes and extracting relevant keywords, technologies, and skills. Always return valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    const response = completion.choices[0].message.content.trim();
    // Remove markdown code blocks if present
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(response);
  } catch (error) {
    console.error('OpenAI API error:', error);
    // Fallback: extract basic keywords manually
    return extractKeywordsFallback(resumeText);
  }
}

function extractKeywordsFallback(resumeText) {
  // Common technologies
  const techKeywords = [
    'python', 'javascript', 'java', 'c++', 'c#', 'react', 'angular', 'vue',
    'node.js', 'express', 'html', 'css', 'typescript', 'sql', 'mongodb',
    'postgresql', 'aws', 'docker', 'kubernetes', 'git', 'linux', 'rest',
    'api', 'graphql', 'redux', 'next.js', 'django', 'flask', 'spring',
    'tensorflow', 'pytorch', 'machine learning', 'ai', 'data science'
  ];

  const text = resumeText.toLowerCase();
  const foundTech = techKeywords.filter(tech => text.includes(tech.toLowerCase()));

  return {
    technologies: foundTech,
    skills: [],
    jobTitles: [],
    keywords: foundTech
  };
}

async function extractKeywordsFromResume(filename) {
  const filePath = path.join(__dirname, '../uploads', filename);
  
  if (!fs.existsSync(filePath)) {
    throw new Error('Resume file not found');
  }

  const resumeText = await extractTextFromFile(filePath);
  
  if (!resumeText || resumeText.trim().length < 50) {
    throw new Error('Could not extract meaningful text from the resume file');
  }

  const keywords = await extractKeywords(resumeText);
  return keywords;
}

module.exports = { extractKeywordsFromResume };

