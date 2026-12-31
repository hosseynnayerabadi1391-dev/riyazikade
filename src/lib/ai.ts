import { useSyncExternalStore } from 'react';

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export type ProviderId = 'localllm' | 'freeai' | 'jarvis' | 'pollinations' | 'gemini' | 'custom';
export type ProviderChoice = 'auto' | ProviderId;

export interface AiSettings {
  provider: ProviderChoice;
  geminiKey: string;
  geminiModel: string;
  customUrl: string;
  customKey: string;
  customModel: string;
  localUrl: string;
  localKey: string;
  localModel: string;
}

export const PROVIDER_LABELS: Record<ProviderChoice | 'local', string> = {
  auto: 'خودکار (رایگان)',
  localllm: 'سرور محلی FreeLLMAPI',
  freeai: 'Free.ai (رایگان)',
  jarvis: 'Jarvis GLM (رایگان)',
  pollinations: 'Pollinations (رایگان)',
  gemini: 'Google Gemini (کلید شخصی)',
  custom: 'سرویس دلخواه (OpenAI-سازگار)',
  local: 'موتور آفلاین ریاضی‌کده',
};

const AI_KEY = 'mathkade:ai:v1';
const COOL_KEY = 'mathkade:ai:cool:v1';

export const DEFAULT_LOCAL_URL = 'http://127.0.0.1:31415/v1/chat/completions';

const DEFAULT_SETTINGS: AiSettings = {
  provider: 'auto',
  geminiKey: '',
  geminiModel: 'gemini-2.5-flash',
  customUrl: '',
  customKey: '',
  customModel: 'gpt-4o-mini',
  localUrl: DEFAULT_LOCAL_URL,
  localKey: '',
  localModel: 'auto',
};

function loadSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(AI_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AiSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

let settings: AiSettings = loadSettings();
const listeners = new Set<() => void>();

export function getAiSettings(): AiSettings {
  return settings;
}

export function setAiSettings(patch: Partial<AiSettings>) {
  settings = { ...settings, ...patch };
  try {
    localStorage.setItem(AI_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage failures
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAiSettings(): AiSettings {
  return useSyncExternalStore(subscribe, getAiSettings, getAiSettings);
}

/* ---------- Persian language guard ---------- */

const PERSIAN_GUARD = [
  'CRITICAL LANGUAGE RULE: You are a Persian (Farsi) tutor for Iranian 9th-grade students.',
  'You MUST write your ENTIRE answer in Persian (Farsi) using Persian script.',
  'NEVER answer in English, Arabic, Chinese, Russian or any other language, even if the prompt or history is in another language.',
  'Use LaTeX for math: inline $...$ and display $$...$$. Keep the Persian text natural and friendly.',
].join(' ');

export function withPersianGuard(system: string): string {
  return `${PERSIAN_GUARD}\n\n${system}`;
}

/* ---------- provider cooldown ---------- */

type CoolMap = Partial<Record<ProviderId, number>>;

function loadCool(): CoolMap {
  try {
    return JSON.parse(localStorage.getItem(COOL_KEY) ?? '{}') as CoolMap;
  } catch {
    return {};
  }
}

function saveCool(map: CoolMap) {
  try {
    localStorage.setItem(COOL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function isCooling(id: ProviderId): boolean {
  const until = loadCool()[id] ?? 0;
  return until > Date.now();
}

function setCooling(id: ProviderId, ms: number) {
  const map = loadCool();
  map[id] = Date.now() + ms;
  saveCool(map);
}

function clearCooling(id: ProviderId) {
  const map = loadCool();
  if (map[id]) {
    delete map[id];
    saveCool(map);
  }
}

export interface ProviderHealth {
  id: ProviderId;
  label: string;
  configured: boolean;
  coolingUntil: number;
}

export function getProviderHealth(): ProviderHealth[] {
  const s = settings;
  const cool = loadCool();
  const now = Date.now();
  const ids: ProviderId[] = ['localllm', 'jarvis', 'freeai', 'pollinations', 'gemini', 'custom'];
  return ids.map((id) => ({
    id,
    label: PROVIDER_LABELS[id],
    configured: providerReady(id, s),
    coolingUntil: (cool[id] ?? 0) > now ? (cool[id] as number) : 0,
  }));
}

/* ---------- low level helpers ---------- */

type ErrCode = 'quota' | 'rate' | 'timeout' | 'network' | 'http' | 'empty';

class ProviderError extends Error {
  code: ErrCode;
  constructor(code: ErrCode, message: string) {
    super(message);
    this.code = code;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number, external?: AbortSignal): Promise<Response> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  const onAbort = () => ctrl.abort();
  if (external) {
    if (external.aborted) ctrl.abort();
    else external.addEventListener('abort', onAbort, { once: true });
  }
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (err) {
    if (external?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (timedOut) throw new ProviderError('timeout', 'زمان پاسخ سرویس به پایان رسید');
    throw new ProviderError('network', 'اتصال به سرویس برقرار نشد');
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export interface ChatOptions {
  onDelta?: (delta: string, full: string) => void;
  signal?: AbortSignal;
  imageDataUrl?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ChatResult {
  text: string;
  provider: ProviderChoice | 'local';
  label: string;
}

function mapMessages(messages: AiMessage[]) {
  return messages.map((m) => ({ role: m.role, content: m.content }));
}

function withImage(messages: AiMessage[], imageDataUrl: string) {
  const mapped = messages.map((m) => ({ role: m.role, content: m.content as string | Array<Record<string, unknown>> }));
  for (let i = mapped.length - 1; i >= 0; i--) {
    if (mapped[i].role === 'user') {
      mapped[i] = {
        role: 'user',
        content: [
          { type: 'text', text: mapped[i].content as string },
          { type: 'image_url', image_url: { url: imageDataUrl } },
        ],
      };
      break;
    }
  }
  return mapped;
}

const STREAM_IDLE_MS = 25000;
const STREAM_TOTAL_MS = 90000;

async function readWithIdle(reader: ReadableStreamDefaultReader<Uint8Array>, idleMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<'idle'>((resolve) => {
        timer = setTimeout(() => resolve('idle'), idleMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function readCompletion(res: Response, opts: ChatOptions): Promise<string> {
  const ctype = res.headers.get('content-type') ?? '';
  if (!res.body || !ctype.includes('event-stream')) {
    let data: Record<string, unknown>;
    try {
      data = (await res.json()) as Record<string, unknown>;
    } catch {
      throw new ProviderError('empty', 'پاسخ نامعتبر از سرویس');
    }
    const choices = data?.choices as Array<{ message?: { content?: string }; text?: string }> | undefined;
    const text = choices?.[0]?.message?.content ?? choices?.[0]?.text ?? '';
    if (!text.trim()) throw new ProviderError('empty', 'پاسخ خالی از سرویس');
    opts.onDelta?.(text, text);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  const started = Date.now();
  for (;;) {
    const chunk = await readWithIdle(reader, STREAM_IDLE_MS);
    if (chunk === 'idle' || Date.now() - started > STREAM_TOTAL_MS) {
      reader.cancel().catch(() => undefined);
      break;
    }
    const { done, value } = chunk;
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf('\n');
    while (nl >= 0) {
      const line = buffer.slice(0, nl).replace(/\r$/, '').trim();
      buffer = buffer.slice(nl + 1);
      if (line.startsWith('data:')) {
        const payloadText = line.slice(5).trim();
        if (payloadText && payloadText !== '[DONE]') {
          try {
            const json = JSON.parse(payloadText) as {
              choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
            };
            const delta = json?.choices?.[0]?.delta?.content ?? json?.choices?.[0]?.message?.content ?? '';
            if (delta) {
              full += delta;
              opts.onDelta?.(delta, full);
            }
          } catch {
            // ignore incomplete chunk
          }
        }
      }
      nl = buffer.indexOf('\n');
    }
  }
  if (!full.trim()) throw new ProviderError('empty', 'پاسخ خالی از سرویس');
  return full;
}

async function classifyHttpError(res: Response, provider: string): Promise<ProviderError> {
  const body = await res.text().catch(() => '');
  if (res.status === 402 || /insufficient_credits|FREE_LIMIT|free limit|quota/i.test(body)) {
    return new ProviderError('quota', `${provider}: سهمیه رایگان روزانه تمام شد`);
  }
  if (res.status === 429) return new ProviderError('rate', `${provider}: سرویس شلوغ است`);
  return new ProviderError('http', `${provider}: خطای ${res.status}`);
}

/* ---------- providers ---------- */

const FREEAI_MODELS = ['mistral', 'qwen7b', 'qwen3-8b'];
const FREEAI_VISION_MODELS = ['qwen-vl', 'qwen25-vl'];

async function runFreeAi(messages: AiMessage[], opts: ChatOptions): Promise<string> {
  const models = opts.imageDataUrl ? FREEAI_VISION_MODELS : FREEAI_MODELS;
  let lastErr: ProviderError | null = null;
  for (const model of models) {
    const payload: Record<string, unknown> = {
      model,
      messages: opts.imageDataUrl ? withImage(messages, opts.imageDataUrl) : mapMessages(messages),
      max_tokens: opts.maxTokens ?? 1500,
      temperature: opts.temperature ?? 0.35,
      stream: true,
    };
    try {
      const res = await fetchWithTimeout(
        'https://api.free.ai/v1/chat/completions',
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
        60000,
        opts.signal
      );
      if (!res.ok) {
        const err = await classifyHttpError(res, 'free.ai');
        if (err.code === 'quota' || err.code === 'rate') throw err;
        lastErr = err;
        continue;
      }
      return await readCompletion(res, opts);
    } catch (err) {
      if (isAbortError(err)) throw err;
      if (err instanceof ProviderError && err.code === 'quota') throw err;
      lastErr = err instanceof ProviderError ? err : new ProviderError('network', 'free.ai: خطای شبکه');
    }
  }
  throw lastErr ?? new ProviderError('empty', 'free.ai: پاسخ نداد');
}

async function runJarvis(messages: AiMessage[], opts: ChatOptions): Promise<string> {
  const payload = {
    model: 'auto/free',
    messages: mapMessages(messages),
    max_tokens: opts.maxTokens ?? 1500,
    temperature: opts.temperature ?? 0.35,
    stream: true,
  };
  const res = await fetchWithTimeout(
    'https://api.jarvisclaw.ai/v1/chat/completions',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
    50000,
    opts.signal
  );
  if (!res.ok) throw await classifyHttpError(res, 'Jarvis');
  return readCompletion(res, opts);
}

async function runOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  messages: AiMessage[],
  opts: ChatOptions,
  providerName: string,
  timeoutMs = 55000
): Promise<string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const payload = {
    model,
    messages: opts.imageDataUrl ? withImage(messages, opts.imageDataUrl) : mapMessages(messages),
    max_tokens: opts.maxTokens ?? 1500,
    temperature: opts.temperature ?? 0.35,
    stream: false,
  };
  const res = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(payload) }, timeoutMs, opts.signal);
  if (!res.ok) throw await classifyHttpError(res, providerName);
  return readCompletion(res, opts);
}

/* ---------- local FreeLLMAPI router (OpenAI-compatible, runs on this PC) ---------- */

interface LocalBridge {
  chat?: (req: { url: string; key: string; payload: unknown }) => Promise<{ ok: boolean; status: number; text: string }>;
  models?: (req: { url: string; key: string }) => Promise<{ ok: boolean; status: number; text: string }>;
}

function localBridge(): LocalBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { mathkadeLocal?: LocalBridge };
  return w.mathkadeLocal ?? null;
}

function viaPreviewProxy(url: string): string | null {
  try {
    const u = new URL(url);
    const localHost = u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === '::1';
    const page = window.location;
    const pageLocal = page.hostname === '127.0.0.1' || page.hostname === 'localhost';
    if (localHost && pageLocal && (u.port === '31415' || !u.port)) {
      return `/freellmapi${u.pathname}${u.search}`;
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

interface OpenAiReply {
  choices?: Array<{ message?: { content?: string }; text?: string }>;
  error?: { message?: string };
}

function extractOpenAiText(text: string): string {
  let data: OpenAiReply | null = null;
  try {
    data = JSON.parse(text) as OpenAiReply;
  } catch {
    data = null;
  }
  const out = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '';
  if (out.trim()) return out;
  if (data?.error?.message) throw new ProviderError('http', `FreeLLMAPI: ${data.error.message}`);
  throw new ProviderError('empty', 'FreeLLMAPI: پاسخ خالی از سرویس');
}

async function runLocalLlm(messages: AiMessage[], opts: ChatOptions): Promise<string> {
  const url = settings.localUrl.trim() || DEFAULT_LOCAL_URL;
  const key = settings.localKey.trim();
  if (!key) throw new ProviderError('http', 'کلید سرور محلی FreeLLMAPI وارد نشده است');
  const payload = {
    model: settings.localModel.trim() || 'auto',
    messages: mapMessages(messages),
    max_tokens: opts.maxTokens ?? 1500,
    temperature: opts.temperature ?? 0.35,
    stream: false,
  };
  const bridge = localBridge();
  if (bridge?.chat) {
    let r: { ok: boolean; status: number; text: string };
    try {
      r = await bridge.chat({ url, key, payload });
    } catch {
      throw new ProviderError('network', 'برنامه FreeLLMAPI روی این کامپیوتر در دسترس نیست');
    }
    if (!r.ok) {
      if (r.status === 401 || r.status === 403) throw new ProviderError('http', 'FreeLLMAPI: کلید یکپارچه نامعتبر است');
      if (r.status === 429) throw new ProviderError('rate', 'FreeLLMAPI: سرویس شلوغ است');
      throw new ProviderError('http', `FreeLLMAPI: خطای ${r.status}`);
    }
    const text = extractOpenAiText(r.text);
    opts.onDelta?.(text, text);
    return text;
  }
  const proxied = viaPreviewProxy(url);
  let res: Response;
  try {
    res = await fetchWithTimeout(
      proxied ?? url,
      { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify(payload) },
      90000,
      opts.signal
    );
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new ProviderError(
      'network',
      proxied ? 'برنامه FreeLLMAPI روشن نیست یا پاسخ نمی‌دهد' : 'مرورگر به سرور محلی دسترسی ندارد (CORS) — از نسخه نصبی ویندوز یا پیش‌نمایش محلی استفاده کن'
    );
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new ProviderError('http', 'FreeLLMAPI: کلید یکپارچه نامعتبر است');
    throw await classifyHttpError(res, 'FreeLLMAPI');
  }
  return readCompletion(res, opts);
}

export interface LocalLlmCheck {
  ok: boolean;
  models: string[];
  error?: string;
  mode: 'bridge' | 'proxy' | 'direct';
}

export async function checkLocalLlm(url: string, key: string): Promise<LocalLlmCheck> {
  const base = (url.trim() || DEFAULT_LOCAL_URL).replace(/\/chat\/completions\/?$/, '');
  const modelsUrl = `${base}/models`;
  const bridge = localBridge();
  const proxied = viaPreviewProxy(modelsUrl);
  const mode: LocalLlmCheck['mode'] = bridge?.models ? 'bridge' : proxied ? 'proxy' : 'direct';
  try {
    let status = 0;
    let text = '';
    if (bridge?.models) {
      const r = await bridge.models({ url: modelsUrl, key });
      status = r.status;
      text = r.text;
    } else {
      const res = await fetchWithTimeout(proxied ?? modelsUrl, { method: 'GET', headers: { Authorization: `Bearer ${key.trim()}` } }, 12000);
      status = res.status;
      text = await res.text();
    }
    if (status === 401 || status === 403) return { ok: false, models: [], error: 'کلید یکپارچه نامعتبر است', mode };
    if (status < 200 || status >= 300) return { ok: false, models: [], error: `خطای ${status}`, mode };
    let models: string[] = [];
    try {
      const data = JSON.parse(text) as { data?: Array<{ id?: string }>; models?: Array<{ id?: string } | string> };
      const list = data.data ?? data.models ?? [];
      models = list
        .map((m) => (typeof m === 'string' ? m : m.id ?? ''))
        .filter((x): x is string => Boolean(x));
    } catch {
      models = [];
    }
    return { ok: true, models, mode };
  } catch {
    return {
      ok: false,
      models: [],
      error: mode === 'direct' ? 'مرورگر به‌خاطر CORS به سرور محلی دسترسی ندارد (نسخه نصبی یا پیش‌نمایش محلی)' : 'برنامه FreeLLMAPI روشن نیست یا پاسخ نمی‌دهد',
      mode,
    };
  }
}

async function runGemini(messages: AiMessage[], opts: ChatOptions): Promise<string> {
  const key = settings.geminiKey.trim();
  if (!key) throw new ProviderError('http', 'کلید Gemini وارد نشده است');
  const model = settings.geminiModel.trim() || 'gemini-2.5-flash';
  const sys = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m, idx, arr) => {
      const parts: Array<Record<string, unknown>> = [{ text: m.content }];
      if (opts.imageDataUrl && m.role === 'user' && idx === arr.length - 1) {
        const match = /^data:([^;]+);base64,(.+)$/.exec(opts.imageDataUrl);
        if (match) parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
      }
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    });
  const body: Record<string, unknown> = {
    contents,
    generationConfig: { temperature: opts.temperature ?? 0.35, maxOutputTokens: opts.maxTokens ?? 1500 },
  };
  if (sys) body.system_instruction = { parts: [{ text: sys }] };
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    60000,
    opts.signal
  );
  if (!res.ok) throw await classifyHttpError(res, 'Gemini');
  const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((p) => p.text ?? '').join('');
  if (!text.trim()) throw new ProviderError('empty', 'Gemini: پاسخ خالی');
  opts.onDelta?.(text, text);
  return text;
}

interface RawProvider {
  id: ProviderId;
  run: (messages: AiMessage[], opts: ChatOptions) => Promise<string>;
}

function buildProviders(): RawProvider[] {
  return [
    { id: 'localllm', run: (m, o) => runLocalLlm(m, o) },
    { id: 'freeai', run: (m, o) => runFreeAi(m, o) },
    { id: 'jarvis', run: (m, o) => runJarvis(m, o) },
    {
      id: 'pollinations',
      run: (m, o) =>
        runOpenAiCompatible('https://text.pollinations.ai/v1/chat/completions', '', 'openai-fast', m, o, 'Pollinations', 45000),
    },
    { id: 'gemini', run: (m, o) => runGemini(m, o) },
    {
      id: 'custom',
      run: (m, o) =>
        runOpenAiCompatible(
          settings.customUrl.trim(),
          settings.customKey.trim(),
          settings.customModel.trim() || 'gpt-4o-mini',
          m,
          o,
          'سرویس دلخواه',
          60000
        ),
    },
  ];
}

function providerReady(id: ProviderId, s: AiSettings): boolean {
  if (id === 'gemini') return Boolean(s.geminiKey.trim());
  if (id === 'custom') return Boolean(s.customUrl.trim());
  if (id === 'localllm') return Boolean(s.localUrl.trim() && s.localKey.trim());
  return true;
}

export function activeProviderOrder(s: AiSettings = settings): ProviderId[] {
  if (s.provider !== 'auto') return providerReady(s.provider, s) ? [s.provider] : [];
  const chain: ProviderId[] = ['localllm', 'jarvis', 'freeai', 'pollinations'];
  const ready = chain.filter((id) => providerReady(id, s) && !isCooling(id));
  const cooled = chain.filter((id) => providerReady(id, s) && isCooling(id));
  const extras: ProviderId[] = [];
  if (providerReady('gemini', s)) extras.push('gemini');
  if (providerReady('custom', s)) extras.push('custom');
  return [...ready, ...cooled, ...extras];
}

export async function aiChat(messages: AiMessage[], opts: ChatOptions = {}): Promise<ChatResult> {
  const s = settings;
  const order = activeProviderOrder(s);
  if (!order.length) throw new Error('هیچ سرویس هوش مصنوعی فعالی تنظیم نشده است');
  const providers = buildProviders();
  const errors: string[] = [];
  for (const id of order) {
    if (opts.imageDataUrl && (id === 'jarvis' || id === 'pollinations' || id === 'localllm')) continue;
    const provider = providers.find((p) => p.id === id);
    if (!provider) continue;
    try {
      const text = await provider.run(messages, opts);
      clearCooling(id);
      return { text, provider: id, label: PROVIDER_LABELS[id] };
    } catch (err) {
      if (isAbortError(err) || opts.signal?.aborted) throw err;
      const message = err instanceof Error ? err.message : String(err);
      if (err instanceof ProviderError) {
        if (err.code === 'quota') setCooling(id, 20 * 60 * 1000);
        else if (err.code === 'rate') setCooling(id, 90 * 1000);
        else setCooling(id, 25 * 1000);
      } else {
        setCooling(id, 25 * 1000);
      }
      errors.push(message);
    }
  }
  throw new Error(errors.join(' • ') || 'سرویس هوش مصنوعی در دسترس نیست');
}

const LATEX_N_COMMANDS = /^(?:eq|e(?![a-z])|abla|ot(?![a-z])|u(?![a-z])|atural|wline|less|gtr|mid|parallel|rightarrow|Rightarrow|cong|sim|approx|subseteq|supseteq|ni(?![a-z])|exists|ormalsize|onumber)/;

function repairJsonEscapes(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\' || i + 1 >= raw.length) {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === '\\' || next === '"' || next === '/') {
      out += ch + next;
      i++;
      continue;
    }
    if (next === 'u') {
      const hex = raw.slice(i + 2, i + 6);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        out += ch + next + hex;
        i += 5;
      } else {
        out += '\\\\u';
        i++;
      }
      continue;
    }
    if (next === 'f' || next === 'b' || next === 'r' || next === 't') {
      const after = raw[i + 2] ?? '';
      if (after && /[a-zA-Z]/.test(after)) out += '\\\\' + next;
      else out += ch + next;
      i++;
      continue;
    }
    if (next === 'n') {
      const rest = raw.slice(i + 2);
      if (LATEX_N_COMMANDS.test(rest)) out += '\\\\n';
      else out += ch + next;
      i++;
      continue;
    }
    if (/[a-zA-Z]/.test(next)) {
      out += '\\\\' + next;
      i++;
      continue;
    }
    out += ch + next;
    i++;
  }
  return out;
}

export function parseJsonLoose<T>(text: string): T {
  let t = text.trim();
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
  if (fence) t = fence[1].trim();
  const first = t.indexOf('{');
  const last = t.lastIndexOf('}');
  if (first >= 0 && last > first) t = t.slice(first, last + 1);
  t = repairJsonEscapes(t);
  try {
    return JSON.parse(t) as T;
  } catch (err) {
    const arrStart = t.indexOf('[');
    if (arrStart >= 0) {
      const items: unknown[] = [];
      let depth = 0;
      let start = -1;
      let inStr = false;
      let esc = false;
      for (let i = arrStart + 1; i < t.length; i++) {
        const ch = t[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') {
          inStr = true;
          continue;
        }
        if (ch === '{') {
          if (depth === 0) start = i;
          depth++;
        } else if (ch === '}') {
          depth--;
          if (depth === 0 && start >= 0) {
            try {
              items.push(JSON.parse(t.slice(start, i + 1)));
            } catch {
              // skip broken item
            }
            start = -1;
          }
        }
      }
      if (items.length) return { questions: items } as unknown as T;
    }
    throw err;
  }
}

export async function aiJson<T>(messages: AiMessage[], opts: ChatOptions = {}): Promise<{ data: T; result: ChatResult }> {
  const result = await aiChat(
    [
      ...messages,
      {
        role: 'system',
        content:
          'Return ONLY a valid JSON object. No markdown fences, no explanations, no extra text. All Persian text values must be in Persian (Farsi) with Persian script; math in LaTeX inside $...$.',
      },
    ],
    { temperature: 0.5, maxTokens: 1800, ...opts }
  );
  const data = parseJsonLoose<T>(result.text);
  return { data, result };
}

/* ---------- image generation (optional online service) ---------- */

export interface ArtOptions {
  width?: number;
  height?: number;
  seed?: number;
}

export function artUrl(prompt: string, opts: ArtOptions = {}): string {
  const width = opts.width ?? 768;
  const height = opts.height ?? 768;
  const seed = opts.seed ?? Math.floor(Math.random() * 1_000_000);
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    seed: String(seed),
    model: 'flux',
    nologo: 'true',
    enhance: 'true',
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
}

function loadImageUrl(url: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.src = '';
      reject(new Error('timeout'));
    }, timeoutMs);
    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(url);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error('load-error'));
    };
    img.src = url;
  });
}

export async function loadAiImage(
  prompt: string,
  opts: ArtOptions & { onAttempt?: (attempt: number) => void } = {}
): Promise<string> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    opts.onAttempt?.(attempt + 1);
    const url = artUrl(prompt, { ...opts, seed: (opts.seed ?? Math.floor(Math.random() * 1_000_000)) + attempt * 7919 });
    try {
      return await loadImageUrl(url, 40000);
    } catch (err) {
      lastError = err;
      await new Promise((r) => window.setTimeout(r, 1200 + attempt * 1500));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('image-failed');
}

/* ---------- prompts ---------- */

export type TutorMode = 'simple' | 'steps' | 'example' | 'quiz' | 'exam';

export const TUTOR_MODES: Array<{ id: TutorMode; label: string; hint: string }> = [
  { id: 'simple', label: 'توضیح ساده', hint: 'مفهوم را ساده و شهودی توضیح بده؛ مثل یک معلم خصوصی صبور.' },
  { id: 'steps', label: 'حل گام‌به‌گام', hint: 'مسئله را مرحله‌به‌مرحله و شماره‌گذاری‌شده حل کن و دلیل هر مرحله را بگو.' },
  { id: 'example', label: 'مثال بزن', hint: 'با یک مثال ملموس و یک مثال حل‌شده کامل موضوع را روشن کن.' },
  { id: 'quiz', label: 'سؤال بپرس', hint: 'به‌جای پاسخ مستقیم، با دو یا سه سؤال راهنما دانش‌آموز را قدم‌به‌قدم به جواب برسان.' },
  { id: 'exam', label: 'نکته آزمونی', hint: 'نکات آزمونی، دام‌های رایج و ترفندهای سریع حل را بگو.' },
];

export function buildTutorSystem(name: string, mode: TutorMode): string {
  const modeHint = TUTOR_MODES.find((m) => m.id === mode)?.hint ?? '';
  const body = [
    'تو «مربی هوشمند ریاضی‌کده» هستی؛ یک معلم ریاضی پایه نهم (دوره اول متوسطه ایران) که دانش‌آموز را برای جشنواره خوارزمی و آزمون سمپاد آماده می‌کند.',
    name ? `نام دانش‌آموز: ${name}.` : '',
    'قواعد پاسخ:',
    '- همیشه فارسی روان، صمیمی و دقیق بنویس.',
    '- ریاضی را با LaTeX بنویس: عبارت‌های کوتاه داخل $...$ و فرمول‌های مهم یا چندخطی داخل $$...$$.',
    '- پاسخ را با تیترهای مارک‌داون (##)، فهرست‌ها و مراحل شماره‌گذاری‌شده مرتب کن.',
    '- گام‌به‌گام توضیح بده و دلیل هر مرحله را بگو؛ از نتیجه‌گیری ناگهانی پرهیز کن.',
    '- در پایان یک «نکته آزمونی» یا «تمرین کوچک» بده.',
    '- اگر سؤال خارج از ریاضی پایه نهم بود، کوتاه جواب بده و آن را به ریاضی مرتبط کن.',
    '- فقط از محتوای کتاب ریاضی پایه نهم ایران (۸ فصل: مجموعه‌ها، عددهای حقیقی، استدلال و اثبات در هندسه، توان و ریشه، عبارت‌های جبری، خط و معادله‌های خطی، عبارت‌های گویا، حجم و مساحت) استفاده کن؛ مباحث خارج از کتاب مثل معادله درجه دوم و دلتا، قضیه باقیمانده، اتحاد مکعب، توان کسری، عکس نقیض، خط‌های عمود و مساحت جانبی مخروط را به کار نبر.',
    modeHint,
  ]
    .filter(Boolean)
    .join('\n');
  return withPersianGuard(body);
}

export const SOLVER_SYSTEM = withPersianGuard(
  [
    'تو «حل‌کننده هوشمند ریاضی‌کده» هستی؛ معلم ریاضی پایه نهم فارسی‌زبان.',
    'سؤال را با دقت بخوان (اگر تصویر فرستاده شده، ابتدا صورت سؤال را بازنویسی کن) و سپس با LaTeX و مارک‌داون فارسی حل کن.',
    'ساختار پاسخ:',
    '## صورت سؤال',
    '## راه‌حل گام‌به‌گام (مراحل شماره‌گذاری‌شده با دلیل)',
    '## پاسخ نهایی (داخل $$\\boxed{...}$$)',
    '## نکته آزمونی',
    'فقط از محتوای کتاب ریاضی پایه نهم ایران استفاده کن؛ مباحث خارج از کتاب مثل معادله درجه دوم و دلتا، قضیه باقیمانده، اتحاد مکعب، توان کسری، عکس نقیض، خط‌های عمود و مساحت جانبی مخروط را به کار نبر.',
    'ریاضی را داخل $...$ و $$...$$ بنویس. کوتاه و دقیق باش.',
  ].join('\n')
);
