import { Message as MessageType } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MessageProps {
  message: MessageType;
}

export function Message({ message }: MessageProps) {
  const isUser = message.role === 'user';
  
  return (
    <div className={cn('flex w-full mb-4', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[80%] rounded-lg px-4 py-2 text-sm',
          isUser
            ? 'bg-primary text-primary-foreground ml-12'
            : 'bg-muted text-muted-foreground mr-12'
        )}
      >
        <div className="whitespace-pre-wrap break-words">
          {message.content}
        </div>
        <div className={cn('text-xs mt-1 opacity-70')}>
          {message.timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </div>
      </div>
    </div>
  );
}