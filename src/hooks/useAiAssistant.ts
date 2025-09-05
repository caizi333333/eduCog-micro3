import { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { aiStudyAssistant, type AiStudyAssistantInput, type AiStudyAssistantOutput } from '@/ai/flows/ai-study-assistant';
import { studentData } from '@/lib/mock-data';
import { aiHandlers, type AIResponseResult } from '@/lib/ai-response-handler';

export type Message = {
  role: 'user' | 'model';
  content: string;
  chapters?: AiStudyAssistantOutput['relevantChapters'];
  videos?: AiStudyAssistantOutput['relevantVideos'];
};

const initialMessages: Message[] = [
  {
    role: 'model',
    content: `你好，${studentData.profile.name}同学！我是你的AI学习伙伴"芯智育才"。关于8051微控制器，有什么可以帮你的吗？你可以问我关于课程概念、代码示例或学习建议的问题。`,
  }
];

export const useAiAssistant = () => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    const currentInput = input;
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // 使用AI响应处理器
    const result = await aiHandlers.chat.execute<AiStudyAssistantOutput>(
      async () => {
        const historyForApi = messages.map(m => ({ role: m.role, content: [{text: m.content}] }));
        const assistantInput: AiStudyAssistantInput = { question: currentInput, history: historyForApi };
        
        const response = await aiStudyAssistant(assistantInput);
        
        // 添加安全检查
        if (!response || !response.answer) {
          throw new Error('Invalid response from AI assistant');
        }
        
        return response;
      },
      () => {
        // 开始处理回调
        console.log('Starting AI chat request...');
      },
      (retryCount) => {
        // 重试进度回调
        console.log(`AI chat retry attempt: ${retryCount}`);
      }
    );

    if (result.success && result.data) {
      const modelMessage: Message = {
        role: 'model',
        content: result.data.answer,
        chapters: result.data.relevantChapters,
        videos: result.data.relevantVideos,
      };
      setMessages((prev) => [...prev, modelMessage]);
    } else {
      // 处理失败时移除用户消息
      setMessages((prev) => prev.slice(0, -1));
      
      // 显示详细错误信息（如果需要）
      if (result.error) {
        console.error('AI chat error:', result.error);
      }
    }

    setIsLoading(false);
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return {
    messages,
    input,
    setInput,
    isLoading,
    scrollAreaRef,
    handleSubmit,
    handleKeyDown
  };
};