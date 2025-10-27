import Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is required');
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

export interface ClaudeRequest {
  system: string;
  userMessage: string;
  maxTokens?: number;
}

export async function callClaude(req: ClaudeRequest): Promise<string> {
  const { system, userMessage, maxTokens = 4096 } = req;

  const response = await getClient().messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: maxTokens,
    system,
    messages: [
      {
        role: 'user',
        content: userMessage,
      },
    ],
  });

  const firstBlock = response.content[0];
  if (firstBlock.type !== 'text') {
    throw new Error('Expected text response from Claude');
  }

  return firstBlock.text;
}
