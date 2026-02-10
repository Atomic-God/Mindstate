import type { Message, ApiResponse } from '../types';
import { getClinicalSystemPrompt, checkForCrisis, getCrisisResponse } from './promptService';
import { getContextWindow, getModelContextLimit } from '../utils/tokenManager';
import { getProvider } from './providerConfig';
import { getApiKey, getCustomProvider } from './providerConfig';

export async function sendMessage(
  providerId: string,
  model: string,
  messages: Message[],
  customBaseUrl?: string
): Promise<ApiResponse> {
  // Check for crisis
  const lastMessage = messages[messages.length - 1];
  if (lastMessage && lastMessage.role === 'user' && checkForCrisis(lastMessage.content)) {
    return {
      content: getCrisisResponse(),
      finishReason: 'stop',
    };
  }

  const provider = getProvider(providerId);
  if (!provider && providerId !== 'custom') {
    throw new Error('Provider not found');
  }

  const apiKey = getApiKey(providerId);
  if (!apiKey && providerId !== 'custom') {
    throw new Error('API key not configured');
  }

  // Get clinical system prompt
  const clinicalPrompt = getClinicalSystemPrompt();
  
  // Prepend clinical system prompt to messages
  const systemMessage: Message = {
    id: 'system-clinical',
    role: 'system',
    content: clinicalPrompt,
    timestamp: Date.now(),
  };

  const allMessages = [systemMessage, ...messages];

  // Manage context window
  const contextLimit = getModelContextLimit(model);
  const { messages: prunedMessages } = getContextWindow(allMessages, contextLimit);

  // API call based on provider
  if (providerId === 'openai') {
    return await sendOpenAIRequest(apiKey, model, prunedMessages);
  } else if (providerId === 'anthropic') {
    return await sendAnthropicRequest(apiKey, model, prunedMessages);
  } else if (providerId === 'google') {
    return await sendGoogleRequest(apiKey, model, prunedMessages);
  } else if (providerId === 'groq') {
    return await sendGroqRequest(apiKey, model, prunedMessages);
  } else if (providerId === 'custom') {
    const custom = getCustomProvider();
    if (!custom) {
      throw new Error('Custom provider not configured');
    }
    return await sendCustomRequest(customBaseUrl || custom.baseUrl, apiKey || '', custom.model, prunedMessages);
  }

  throw new Error('Unsupported provider');
}

async function sendOpenAIRequest(apiKey: string, model: string, messages: Message[]): Promise<ApiResponse> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    throw new Error('OpenAI API error');
  }

  const data = await response.json();
  return {
    content: data.choices[0]?.message?.content || '',
    finishReason: data.choices[0]?.finish_reason,
    usage: data.usage ? {
      promptTokens: data.usage.prompt_tokens,
      completionTokens: data.usage.completion_tokens,
      totalTokens: data.usage.total_tokens,
    } : undefined,
  };
}

async function sendAnthropicRequest(apiKey: string, model: string, messages: Message[]): Promise<ApiResponse> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 2048,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    }),
  });

  if (!response.ok) {
    throw new Error('Anthropic API error');
  }

  const data = await response.json();
  return {
    content: data.content[0]?.text || '',
    finishReason: data.stop_reason,
    usage: data.usage ? {
      promptTokens: data.usage.input_tokens,
      completionTokens: data.usage.output_tokens,
      totalTokens: data.usage.input_tokens + data.usage.output_tokens,
    } : undefined,
  };
}

async function sendGoogleRequest(apiKey: string, model: string, messages: Message[]): Promise<ApiResponse> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
    }),
  });

  if (!response.ok) {
    throw new Error('Google API error');
  }

  const data = await response.json();
  return {
    content: data.candidates[0]?.content?.parts[0]?.text || '',
    finishReason: data.candidates[0]?.finishReason,
  };
}

async function sendGroqRequest(apiKey: string, model: string, messages: Message[]): Promise<ApiResponse> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    throw new Error('Groq API error');
  }

  const data = await response.json();
  return {
    content: data.choices[0]?.message?.content || '',
    finishReason: data.choices[0]?.finish_reason,
    usage: data.usage ? {
      promptTokens: data.usage.prompt_tokens,
      completionTokens: data.usage.completion_tokens,
      totalTokens: data.usage.total_tokens,
    } : undefined,
  };
}

async function sendCustomRequest(baseUrl: string, apiKey: string, model: string, messages: Message[]): Promise<ApiResponse> {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    throw new Error('Custom API error');
  }

  const data = await response.json();
  return {
    content: data.choices[0]?.message?.content || '',
    finishReason: data.choices[0]?.finish_reason,
  };
}

export async function testConnection(providerId: string, apiKey: string, customBaseUrl?: string): Promise<boolean> {
  try {
    if (providerId === 'openai') {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
      return response.ok;
    } else if (providerId === 'anthropic') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({ model: 'claude-3-haiku-20240307', max_tokens: 1, messages: [{role: 'user', content: 'test'}] }),
      });
      return response.ok;
    }
    return true;
  } catch {
    return false;
  }
}
