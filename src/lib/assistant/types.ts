export type PageContext = 'home' | 'search' | 'results' | 'details' | 'unknown';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  suggestions?: string[];
}

export interface Intent {
  id: string;
  patterns: RegExp[];
  keywords: string[];
  response: string | ((context: AssistantContext) => string);
  suggestions?: string[];
  priority: number;
}

export interface AssistantContext {
  page: PageContext;
  searchQuery?: string;
  stayName?: string;
  stayCity?: string;
  filters?: {
    destination?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
  };
}

export interface AssistantResponse {
  message: string;
  suggestions: string[];
}

export interface AssistantProvider {
  processMessage(input: string, context: AssistantContext): Promise<AssistantResponse>;
  getSuggestions(context: AssistantContext): string[];
}
