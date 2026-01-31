/**
 * AssistantService - 100% FREE, client-side only
 *
 * NO external API calls
 * NO paid services
 * NO usage-based billing
 *
 * Current: LocalRuleBasedAssistant (keyword matching + predefined responses)
 * Future: Can plug in other adapters if needed
 */

import {
  AssistantContext,
  AssistantResponse,
  AssistantProvider,
  PageContext,
} from './types';
import { getAssistant } from './engine';

export type AssistantType = 'local' | 'mock';

export interface AssistantServiceConfig {
  type: AssistantType;
  debug?: boolean;
}

const DEFAULT_CONFIG: AssistantServiceConfig = {
  type: 'local',
  debug: false,
};

class AssistantService {
  private provider: AssistantProvider;
  private config: AssistantServiceConfig;

  constructor(config: AssistantServiceConfig = DEFAULT_CONFIG) {
    this.config = config;
    this.provider = this.createProvider(config.type);
  }

  private createProvider(type: AssistantType): AssistantProvider {
    // Always returns local rule-based assistant - NO EXTERNAL APIS
    switch (type) {
      case 'local':
      case 'mock':
      default:
        return getAssistant();
    }
  }

  async chat(message: string, context: AssistantContext): Promise<AssistantResponse> {
    if (this.config.debug) {
      console.log('[AssistantService] Input:', message);
      console.log('[AssistantService] Context:', context);
    }

    const response = await this.provider.processMessage(message, context);

    if (this.config.debug) {
      console.log('[AssistantService] Response:', response);
    }

    return response;
  }

  getSuggestions(context: AssistantContext): string[] {
    return this.provider.getSuggestions(context);
  }

  getWelcome(page: PageContext): AssistantResponse {
    const assistant = getAssistant();
    return assistant.getWelcome({ page });
  }
}

// Singleton service instance
let serviceInstance: AssistantService | null = null;

export function getAssistantService(config?: AssistantServiceConfig): AssistantService {
  if (!serviceInstance) {
    serviceInstance = new AssistantService(config);
  }
  return serviceInstance;
}

export function resetAssistantService(): void {
  serviceInstance = null;
}

export { AssistantService };
