const { OpenAI } = require('openai');

const groqKey =
  process.env.GROQ_API_KEY ||
  (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('gsk_')
    ? process.env.OPENAI_API_KEY
    : null);

const openAiKey =
  process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('gsk_')
    ? process.env.OPENAI_API_KEY
    : null;

let client = null;
let provider = null;
let modelName = 'openai/gpt-oss-120b';

if (groqKey && groqKey !== 'your_groq_api_key_here') {
  try {
    client = new OpenAI({
      apiKey: groqKey,
      baseURL: 'https://api.groq.com/openai/v1',
    });
    provider = 'groq';
    modelName = 'openai/gpt-oss-120b';
    console.log('⚡ [AI Config] Initialized ultra-fast Groq client (openai/gpt-oss-120b)');
  } catch (err) {
    console.warn('[Groq Warning] Failed to initialize Groq client:', err.message);
  }
} else if (openAiKey && openAiKey !== 'your_openai_api_key_here') {
  try {
    client = new OpenAI({ apiKey: openAiKey });
    provider = 'openai';
    modelName = 'gpt-4o-mini';
    console.log('🤖 [AI Config] Initialized OpenAI client (gpt-4o-mini)');
  } catch (err) {
    console.warn('[OpenAI Warning] Failed to initialize OpenAI client:', err.message);
  }
} else {
  console.warn(
    '[AI Config] No active Groq/OpenAI key detected. AI controller will use smart deterministic fallback engine.'
  );
}

const isAIConfigured = () => Boolean(client && client.apiKey);

module.exports = {
  openai: client,
  isOpenAIConfigured: isAIConfigured,
  isAIConfigured,
  getAIProvider: () => provider,
  getModelName: () => modelName,
};
