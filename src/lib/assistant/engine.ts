/**
 * LocalRuleBasedAssistant - 100% FREE, NO external API calls
 *
 * This assistant uses:
 * - Regex pattern matching
 * - Keyword detection
 * - Predefined response templates
 * - Context-aware suggestions
 *
 * NO OpenAI, NO Claude, NO paid APIs, NO billing
 */

import {
  AssistantContext,
  AssistantResponse,
  AssistantProvider,
  Intent,
} from './types';
import { intents, getPageSuggestions, getWelcomeMessage } from './intents';

class LocalRuleBasedAssistant implements AssistantProvider {
  private intents: Intent[];

  constructor() {
    this.intents = intents;
  }

  async processMessage(
    input: string,
    context: AssistantContext
  ): Promise<AssistantResponse> {
    // All processing is local - no external calls
    const normalizedInput = this.normalizeInput(input);
    const matchedIntent = this.findBestIntent(normalizedInput, context);

    if (matchedIntent) {
      const message =
        typeof matchedIntent.response === 'function'
          ? matchedIntent.response(context)
          : matchedIntent.response;

      return {
        message,
        suggestions: matchedIntent.suggestions || this.getSuggestions(context),
      };
    }

    return {
      message: this.getFallbackResponse(context),
      suggestions: this.getSuggestions(context),
    };
  }

  getSuggestions(context: AssistantContext): string[] {
    return getPageSuggestions(context.page);
  }

  getWelcome(context: AssistantContext): AssistantResponse {
    return {
      message: getWelcomeMessage(context.page),
      suggestions: this.getSuggestions(context),
    };
  }

  private normalizeInput(input: string): string {
    return input
      .toLowerCase()
      .trim()
      .replace(/[^\w\s₹?!.,-]/g, '')
      .replace(/\s+/g, ' ');
  }

  private findBestIntent(input: string, context: AssistantContext): Intent | null {
    let bestMatch: Intent | null = null;
    let highestScore = 0;

    for (const intent of this.intents) {
      const score = this.scoreIntent(intent, input, context);

      if (score > highestScore) {
        highestScore = score;
        bestMatch = intent;
      }
    }

    return highestScore > 0 ? bestMatch : null;
  }

  private scoreIntent(intent: Intent, input: string, context: AssistantContext): number {
    let score = 0;

    // Pattern matching (highest weight)
    for (const pattern of intent.patterns) {
      if (pattern.test(input)) {
        score = intent.priority * 100;
        break;
      }
    }

    // Keyword matching (medium weight)
    if (score === 0) {
      const matchedKeywords = intent.keywords.filter((keyword) =>
        input.includes(keyword.toLowerCase())
      );
      if (matchedKeywords.length > 0) {
        score = intent.priority * matchedKeywords.length * 10;
      }
    }

    // Context boost for relevant intents
    score += this.getContextBoost(intent.id, context);

    return score;
  }

  private getContextBoost(intentId: string, context: AssistantContext): number {
    const boosts: Record<string, Record<string, number>> = {
      home: { find_stay: 5, greeting: 3 },
      search: { find_stay: 5, budget_help: 3, family_stay: 3 },
      results: { explain_rankings: 5, price_trends: 4, demand_signals: 3 },
      details: { amenities: 5, cancellation: 4, checkin: 3 },
    };

    return boosts[context.page]?.[intentId] || 0;
  }

  private getFallbackResponse(context: AssistantContext): string {
    const responses = [
      "I'm not sure I understand. Could you rephrase that?",
      "I didn't quite catch that. Here are some things I can help with:",
      "Let me help you with something else.",
    ];

    const contextualTip = this.getContextualTip(context);
    const randomIndex = Math.floor(Date.now() / 1000) % responses.length;

    return contextualTip
      ? `${responses[randomIndex]}\n\n${contextualTip}`
      : responses[randomIndex];
  }

  private getContextualTip(context: AssistantContext): string {
    const tips: Record<string, string> = {
      home: "Tip: Start by entering your destination in the search bar above!",
      search: "Tip: Try adding keywords like 'budget', 'luxury', or 'pool' to refine your search.",
      results: "Tip: Look for labels like 'Best Value' or 'Top Rated' to find great options.",
      details: "Tip: Check the amenities list and cancellation policy before booking.",
    };

    return tips[context.page] || "";
  }
}

// Singleton instance - no external connections
let assistantInstance: LocalRuleBasedAssistant | null = null;

export function getAssistant(): LocalRuleBasedAssistant {
  if (!assistantInstance) {
    assistantInstance = new LocalRuleBasedAssistant();
  }
  return assistantInstance;
}

export function resetAssistant(): void {
  assistantInstance = null;
}

export { LocalRuleBasedAssistant };
