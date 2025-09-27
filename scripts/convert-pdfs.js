const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

async function convertPdfsToText() {
  const publicYearbooksDir = path.join(__dirname, '../public/yearbooks');
  const dataYearbooksDir = path.join(__dirname, '../src/data/yearbooks');
  
  console.log('Starting PDF to text conversion...');
  
  // Ensure output directory exists
  if (!fs.existsSync(dataYearbooksDir)) {
    fs.mkdirSync(dataYearbooksDir, { recursive: true });
  }
  
  // Read all PDF files from public/yearbooks
  const files = fs.readdirSync(publicYearbooksDir).filter(file => file.endsWith('.pdf'));
  
  if (files.length === 0) {
    console.log('No PDF files found in public/yearbooks directory');
    return;
  }
  
  const metadata = {
    yearbooks: [],
    converted_at: new Date().toISOString()
  };
  
  for (const file of files) {
    try {
      console.log(`Converting ${file}...`);
      
      const pdfPath = path.join(publicYearbooksDir, file);
      const pdfBuffer = fs.readFileSync(pdfPath);
      
      // Parse PDF
      const data = await pdfParse(pdfBuffer);
      
      // Extract year from filename (e.g., "BELEN 2015.pdf" -> "2015")
      const yearMatch = file.match(/(\d{4})/);
      const year = yearMatch ? yearMatch[1] : 'unknown';
      
      // Clean and format text
      let cleanText = data.text
        .replace(/\s+/g, ' ')  // Replace multiple whitespace with single space
        .replace(/\n+/g, '\n') // Replace multiple newlines with single newline
        .trim();
      
      // Create output filename
      const outputFilename = `belen-${year}.txt`;
      const outputPath = path.join(dataYearbooksDir, outputFilename);
      
      // Write text file
      fs.writeFileSync(outputPath, cleanText, 'utf8');
      
      // Add to metadata
      metadata.yearbooks.push({
        year: parseInt(year),
        filename: outputFilename,
        source_pdf: file,
        size: `${Math.round(cleanText.length / 1024)}KB`,
        pages: data.numpages,
        converted_at: new Date().toISOString()
      });
      
      console.log(`✓ Converted ${file} -> ${outputFilename} (${data.numpages} pages, ${Math.round(cleanText.length / 1024)}KB)`);
      
    } catch (error) {
      console.error(`✗ Error converting ${file}:`, error.message);
    }
  }
  
  // Write metadata file
  const metadataPath = path.join(dataYearbooksDir, 'metadata.json');
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
  
  console.log(`\n✓ Conversion complete! Converted ${metadata.yearbooks.length} yearbooks.`);
  console.log(`✓ Metadata saved to ${metadataPath}`);
}

// Run the conversion
convertPdfsToText().catch(console.error);