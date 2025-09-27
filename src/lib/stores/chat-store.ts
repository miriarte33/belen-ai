'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatStore, Message } from '@/lib/types';

const useChatStore = create<ChatStore>()(
  persist(
    (set) => ({
      messages: [],
      isLoading: false,
      error: null,

      addMessage: (content: string, role: 'user' | 'assistant') => {
        const newMessage: Message = {
          id: crypto.randomUUID(),
          content,
          role,
          timestamp: new Date(),
        };
        
        set((state) => ({
          messages: [...state.messages, newMessage],
          error: null,
        }));
      },

      clearMessages: () => {
        set({ messages: [], error: null });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error, isLoading: false });
      },

      sendMessage: async (content: string) => {
        // Add user message immediately
        set((state) => ({
          messages: [...state.messages, {
            id: crypto.randomUUID(),
            content,
            role: 'user' as const,
            timestamp: new Date(),
          }],
          isLoading: true,
          error: null,
        }));

        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: content }),
          });

          if (!response.ok) {
            throw new Error('Failed to send message');
          }

          // Handle streaming response
          const reader = response.body?.getReader();
          if (!reader) {
            throw new Error('No response stream');
          }

          // Add empty assistant message that we'll update with chunks
          const assistantMessageId = crypto.randomUUID();
          set((state) => ({
            messages: [...state.messages, {
              id: assistantMessageId,
              content: '',
              role: 'assistant' as const,
              timestamp: new Date(),
            }],
            isLoading: false,
          }));

          let assistantContent = '';
          
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n');
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  
                  if (data.error) {
                    throw new Error(data.error);
                  }
                  
                  if (data.done) {
                    return;
                  }
                  
                  if (data.content) {
                    assistantContent += data.content;
                    
                    // Update the assistant message with accumulated content
                    set((state) => ({
                      messages: state.messages.map((msg) =>
                        msg.id === assistantMessageId
                          ? { ...msg, content: assistantContent }
                          : msg
                      ),
                    }));
                  }
                } catch (e) {
                  // Skip invalid JSON lines
                }
              }
            }
          }
        } catch (error) {
          set((state) => ({
            error: error instanceof Error ? error.message : 'An error occurred',
            isLoading: false,
          }));
        }
      },
    }),
    {
      name: 'amdgpt-chat-storage',
      partialize: (state) => ({ messages: state.messages }),
      onRehydrateStorage: () => (state) => {
        if (state?.messages) {
          state.messages = state.messages.map((message) => ({
            ...message,
            timestamp: new Date(message.timestamp),
          }));
        }
      },
    }
  )
);

export default useChatStore;