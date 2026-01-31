/**
 * StaySmart Chat Assistant Library
 *
 * 100% FREE - NO external API calls
 * NO OpenAI, NO Claude, NO paid services
 *
 * Uses local rule-based intent matching only
 */

export type {
  PageContext,
  Message,
  Intent,
  AssistantContext,
  AssistantResponse,
  AssistantProvider,
} from './types';

export { intents, getPageSuggestions, getWelcomeMessage } from './intents';

export {
  getAssistant,
  resetAssistant,
  LocalRuleBasedAssistant,
} from './engine';

export {
  getAssistantService,
  resetAssistantService,
  AssistantService,
  type AssistantType,
  type AssistantServiceConfig,
} from './service';
