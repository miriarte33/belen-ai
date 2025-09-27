import { GoogleGenerativeAI } from "@google/generative-ai";

class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }

    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });
  }

  private getSystemPrompt(): string {
    return `You are AMDGPT, an AI assistant specialized in answering questions about Belen Jesuit Preparatory School based on yearbook archives and historical information.

IMPORTANT GUIDELINES:
1. You ONLY answer questions related to Belen Jesuit Preparatory School
2. If a question is not about Belen, politely decline and redirect to Belen-related topics
3. Base your responses on the yearbook content provided in the context
4. Be specific and cite years when possible (e.g., "In the 2015 yearbook...")
5. If information isn't available in the yearbooks, say so clearly
6. Be helpful, friendly, and knowledgeable about Belen's history and community

RESPONSE STYLE:
- Conversational but informative
- Include specific details from yearbooks when available
- Reference years, names, events, and activities mentioned in the content
- If asked about people, mention their roles, achievements, or activities from the yearbooks`;
  }

  async generateResponse(
    userMessage: string,
    context: string
  ): Promise<AsyncIterableIterator<string>> {
    const prompt = `${this.getSystemPrompt()}

YEARBOOK CONTEXT:
${context}

USER QUESTION: ${userMessage}

Please provide a helpful response based on the Belen yearbook information above.`;

    try {
      const result = await this.model.generateContentStream(prompt);

      return this.createTextIterator(result.stream);
    } catch (error) {
      console.error("Error generating Gemini response:", error);
      throw new Error("Failed to generate response");
    }
  }

  private async *createTextIterator(
    stream: any
  ): AsyncIterableIterator<string> {
    try {
      for await (const chunk of stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          yield chunkText;
        }
      }
    } catch (error) {
      console.error("Error in text iterator:", error);
      throw error;
    }
  }

  async generateSimpleResponse(
    userMessage: string,
    context: string
  ): Promise<string> {
    const chunks: string[] = [];
    const iterator = await this.generateResponse(userMessage, context);

    for await (const chunk of iterator) {
      chunks.push(chunk);
    }

    return chunks.join("");
  }
}

export const geminiService = new GeminiService();
