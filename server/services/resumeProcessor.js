const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');
const mammoth = require('mammoth');
const PDFDocument = require('pdfkit');
const pdfParse = require('pdf-parse');

require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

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

async function adjustResumeWithAI(resumeText, jobDescription) {
  const prompt = `You are an expert resume writer. Your task is to optimize a resume to match a job description while maintaining the original structure and layout.

RESUME TO OPTIMIZE:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

INSTRUCTIONS:
1. Analyze the job description to identify key skills, qualifications, and requirements
2. Adjust the resume content to highlight relevant experience and skills that match the job
3. Reorder sections if needed to emphasize the most relevant qualifications first
4. Use industry-standard formatting and professional language
5. Maintain the original structure (sections like Contact, Summary, Experience, Education, Skills)
6. Ensure all dates, company names, and personal information remain accurate
7. Optimize bullet points to use action verbs and quantify achievements where possible
8. Add relevant keywords from the job description naturally throughout the resume
9. Keep the overall layout similar but improve formatting to industry standards

Return ONLY the optimized resume text, maintaining clear section headers and formatting. Do not include any explanations or meta-commentary.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are an expert resume writer who optimizes resumes for specific job applications while maintaining professional formatting.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 3000
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw new Error('Failed to process resume with AI. Please check your API key.');
  }
}

function parseResumeSections(resumeText) {
  const sections = {
    contact: '',
    summary: '',
    experience: '',
    education: '',
    skills: '',
    other: ''
  };

  const lines = resumeText.split('\n');
  let currentSection = 'other';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const upperLine = line.toUpperCase();
    
    // Detect section headers
    if (upperLine.includes('CONTACT') || upperLine.includes('PHONE') || upperLine.includes('EMAIL')) {
      currentSection = 'contact';
    } else if (upperLine.includes('SUMMARY') || upperLine.includes('PROFILE') || upperLine.includes('OBJECTIVE')) {
      currentSection = 'summary';
    } else if (upperLine.includes('EXPERIENCE') || upperLine.includes('WORK HISTORY') || upperLine.includes('EMPLOYMENT')) {
      currentSection = 'experience';
    } else if (upperLine.includes('EDUCATION')) {
      currentSection = 'education';
    } else if (upperLine.includes('SKILL') || upperLine.includes('COMPETENCIES') || upperLine.includes('TECHNICAL')) {
      currentSection = 'skills';
    }
    
    if (sections[currentSection]) {
      sections[currentSection] += line + '\n';
    } else {
      sections[currentSection] = line + '\n';
    }
  }

  return sections;
}

function createPDF(resumeText) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: 50, bottom: 50, left: 50, right: 50 }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Parse and format resume
      const sections = parseResumeSections(resumeText);
      const lines = resumeText.split('\n');

      // Set up fonts
      const fontRegular = 'Helvetica';
      const fontBold = 'Helvetica-Bold';
      
      let yPosition = 50;
      const lineHeight = 14;
      const sectionSpacing = 20;
      const pageHeight = 750;

      // Process each line
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (!line) {
          yPosition += lineHeight / 2;
          continue;
        }

        // Check if we need a new page
        if (yPosition > pageHeight) {
          doc.addPage();
          yPosition = 50;
        }

        // Check if this is a section header
        const upperLine = line.toUpperCase();
        const isSectionHeader = upperLine.includes('CONTACT') || 
                                upperLine.includes('SUMMARY') || 
                                upperLine.includes('PROFILE') || 
                                upperLine.includes('OBJECTIVE') ||
                                upperLine.includes('EXPERIENCE') || 
                                upperLine.includes('EDUCATION') || 
                                upperLine.includes('SKILL');

        if (isSectionHeader && i > 0) {
          yPosition += sectionSpacing;
        }

        // Format section headers
        if (isSectionHeader) {
          doc.font(fontBold)
             .fontSize(14)
             .text(line, 50, yPosition, { align: 'left' });
          yPosition += lineHeight + 5;
          
          // Add underline
          doc.moveTo(50, yPosition - 2)
             .lineTo(550, yPosition - 2)
             .stroke();
          yPosition += 5;
        } else {
          // Regular text
          doc.font(fontRegular)
             .fontSize(11)
             .text(line, 50, yPosition, { 
               align: 'left',
               width: 500,
               lineGap: 2
             });
          
          // Calculate actual height used
          const textHeight = doc.heightOfString(line, { width: 500, lineGap: 2 });
          yPosition += textHeight + 2;
        }
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

async function processResume(filename, jobDescription) {
  const filePath = path.join(__dirname, '../uploads', filename);
  
  if (!fs.existsSync(filePath)) {
    throw new Error('Resume file not found');
  }

  // Extract text from resume
  const resumeText = await extractTextFromFile(filePath);
  
  if (!resumeText || resumeText.trim().length < 50) {
    throw new Error('Could not extract meaningful text from the resume file');
  }

  // Adjust resume with AI
  const optimizedResume = await adjustResumeWithAI(resumeText, jobDescription);

  // Generate PDF
  const pdfBuffer = await createPDF(optimizedResume);

  return pdfBuffer;
}

module.exports = { processResume };

