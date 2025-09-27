import { NextRequest } from 'next/server';
import { geminiService } from '@/lib/services/gemini-service';
import { yearbookService } from '@/lib/services/yearbook-service';

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== 'string') {
      return new Response('Message is required', { status: 400 });
    }

    // Get relevant yearbook context based on the user's message
    const context = yearbookService.getRelevantContext(message);

    // Generate streaming response from Gemini
    const responseIterator = await geminiService.generateResponse(message, context);

    // Create a readable stream for the response
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        try {
          for await (const chunk of responseIterator) {
            // Send chunk as SSE format
            const data = `data: ${JSON.stringify({ content: chunk })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }
          
          // Send done signal
          const doneData = `data: ${JSON.stringify({ done: true })}\n\n`;
          controller.enqueue(encoder.encode(doneData));
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          const errorData = `data: ${JSON.stringify({ error: 'Failed to generate response' })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}

// Optional: Add a GET endpoint to test the API
export async function GET() {
  try {
    const yearbookInfo = yearbookService.getYearbookInfo();
    return Response.json({
      status: 'AMDGPT Chat API is running',
      available_yearbooks: yearbookInfo.map(yb => ({
        year: yb.year,
        pages: yb.pages,
        size: yb.size
      }))
    });
  } catch (error) {
    return Response.json({ error: 'Failed to load yearbook info' }, { status: 500 });
  }
}