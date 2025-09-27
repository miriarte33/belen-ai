import fs from 'fs';
import path from 'path';

interface YearbookMetadata {
  year: number;
  filename: string;
  source_pdf: string;
  size: string;
  pages: number;
  converted_at: string;
}

interface Metadata {
  yearbooks: YearbookMetadata[];
  converted_at: string;
}

class YearbookService {
  private readonly dataDir = path.join(process.cwd(), 'src/data/yearbooks');
  private metadata: Metadata | null = null;

  private loadMetadata(): Metadata {
    if (!this.metadata) {
      const metadataPath = path.join(this.dataDir, 'metadata.json');
      const metadataContent = fs.readFileSync(metadataPath, 'utf8');
      this.metadata = JSON.parse(metadataContent);
    }
    return this.metadata!;
  }

  getAvailableYears(): number[] {
    const metadata = this.loadMetadata();
    return metadata.yearbooks.map(yb => yb.year).sort((a, b) => b - a);
  }

  loadYearbook(year: number): string | null {
    try {
      const metadata = this.loadMetadata();
      const yearbook = metadata.yearbooks.find(yb => yb.year === year);
      
      if (!yearbook) {
        return null;
      }

      const filePath = path.join(this.dataDir, yearbook.filename);
      return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      console.error(`Error loading yearbook for year ${year}:`, error);
      return null;
    }
  }

  detectYears(query: string): number[] {
    const availableYears = this.getAvailableYears();
    const detectedYears: number[] = [];
    
    // Look for 4-digit years in the query
    const yearMatches = query.match(/\b(19|20)\d{2}\b/g);
    if (yearMatches) {
      for (const yearStr of yearMatches) {
        const year = parseInt(yearStr);
        if (availableYears.includes(year)) {
          detectedYears.push(year);
        }
      }
    }

    // Look for grade-related terms and estimate years
    const currentYear = new Date().getFullYear();
    const gradeTerms = [
      { terms: ['senior', 'seniors', 'grade 12', '12th grade'], yearsAgo: 0 },
      { terms: ['junior', 'juniors', 'grade 11', '11th grade'], yearsAgo: 1 },
      { terms: ['sophomore', 'sophomores', 'grade 10', '10th grade'], yearsAgo: 2 },
      { terms: ['freshman', 'freshmen', 'grade 9', '9th grade'], yearsAgo: 3 }
    ];

    for (const gradeInfo of gradeTerms) {
      for (const term of gradeInfo.terms) {
        if (query.toLowerCase().includes(term)) {
          const estimatedYear = currentYear - gradeInfo.yearsAgo;
          if (availableYears.includes(estimatedYear)) {
            detectedYears.push(estimatedYear);
          }
        }
      }
    }

    // Remove duplicates and sort
    return [...new Set(detectedYears)].sort((a, b) => b - a);
  }

  getRelevantContext(query: string): string {
    const detectedYears = this.detectYears(query);
    const availableYears = this.getAvailableYears();
    
    let yearsToLoad: number[] = [];

    if (detectedYears.length > 0) {
      // Use detected years, but limit to 3 for context size
      yearsToLoad = detectedYears.slice(0, 3);
    } else {
      // No specific years detected, use most recent yearbook
      yearsToLoad = [availableYears[0]];
    }

    const contexts: string[] = [];
    
    for (const year of yearsToLoad) {
      const content = this.loadYearbook(year);
      if (content) {
        contexts.push(`=== BELEN YEARBOOK ${year} ===\n${content}\n`);
      }
    }

    return contexts.join('\n');
  }

  getAllYearbooks(): string {
    const availableYears = this.getAvailableYears();
    const contexts: string[] = [];
    
    for (const year of availableYears) {
      const content = this.loadYearbook(year);
      if (content) {
        contexts.push(`=== BELEN YEARBOOK ${year} ===\n${content}\n`);
      }
    }

    return contexts.join('\n');
  }

  getYearbookInfo(): YearbookMetadata[] {
    const metadata = this.loadMetadata();
    return metadata.yearbooks;
  }
}

export const yearbookService = new YearbookService();