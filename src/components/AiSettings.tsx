import { useEffect, useState } from 'react';
import {
  checkLocalLlm,
  getProviderHealth,
  PROVIDER_LABELS,
  setAiSettings,
  useAiSettings,
  type AiSettings,
  type ProviderChoice,
  type ProviderHealth,
} from '../lib/ai';
import { faNumber } from '../lib/grade';
import { Icon } from './Icon';

const OPTIONS: Array<{ id: ProviderChoice; desc: string; tag: string }> = [
  { id: 'auto', desc: 'اگر سرور محلی FreeLLMAPI تنظیم شده باشد اول آن امتحان می‌شود؛ سپس سرویس رایگان Jarvis (سریع)، بعد Free.ai و Pollinations و در نهایت موتور آفلاین.', tag: 'پیشنهادی' },
  { id: 'localllm', desc: 'برنامه FreeLLMAPI روی همین کامپیوتر؛ ده‌ها سرویس رایگان را با یک کلید یکپارچه و زنجیره جایگزین ترکیب می‌کند. کلید را از صفحه Keys همان برنامه (http://127.0.0.1:31415) کپی کن.', tag: 'محلی' },
  { id: 'jarvis', desc: 'سرویس رایگان Jarvis با مدل GLM-4-Flash؛ سریع و پایدار برای پاسخ‌های متنی فارسی.', tag: 'رایگان' },
  { id: 'freeai', desc: 'سرویس رایگان Free.ai با مدل‌های Mistral و Qwen (سهمیه روزانه محدود و کمی کندتر؛ تصویر سؤال را هم می‌خواند).', tag: 'رایگان' },
  { id: 'pollinations', desc: 'سرویس رایگان Pollinations با مدل سریع (۳۰ پاسخ در روز).', tag: 'رایگان' },
  { id: 'gemini', desc: 'کلید رایگان Google AI Studio را وارد کن تا مستقیم با Gemini گفتگو کنی (تصویر سؤال هم پشتیبانی می‌شود).', tag: 'با کلید' },
  { id: 'custom', desc: 'هر سرویس سازگار با OpenAI (OpenRouter، Groq، اولاما و…) با آدرس و کلید خودت.', tag: 'با کلید' },
];

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function statusOf(h: ProviderHealth): { text: string; cls: string } {
  if (!h.configured) return { text: 'نیاز به کلید', cls: 'off' };
  if (h.coolingUntil > Date.now()) return { text: `استراحت ${formatRemaining(h.coolingUntil - Date.now())}`, cls: 'cool' };
  return { text: 'آماده', cls: 'ok' };
}

export function AiSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const current = useAiSettings();
  const [form, setForm] = useState<AiSettings>(current);
  const [health, setHealth] = useState<ProviderHealth[]>([]);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setForm(current);
      setHealth(getProviderHealth());
    }
  }, [open, current]);

  useEffect(() => {
    if (!open) return undefined;
    const t = window.setInterval(() => setHealth(getProviderHealth()), 1000);
    return () => window.clearInterval(t);
  }, [open]);

  if (!open) return null;

  function patch(p: Partial<AiSettings>) {
    setForm((prev) => ({ ...prev, ...p }));
  }

  function save() {
    setAiSettings(form);
    onClose();
  }

  async function testLocal() {
    setTesting(true);
    setTestResult(null);
    const r = await checkLocalLlm(form.localUrl, form.localKey);
    setTesting(false);
    if (r.ok) {
      const sample = r.models.slice(0, 2).join('، ');
      setTestResult({ ok: true, text: `اتصال برقرار است • ${faNumber(r.models.length)} مدل در دسترس${sample ? ` • ${sample}` : ''}` });
    } else {
      setTestResult({ ok: false, text: r.error ?? 'اتصال ناموفق بود' });
    }
  }

  const statusMap = new Map(health.map((h) => [h.id, h]));

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card ai-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>
              <Icon name="settings" size={20} /> تنظیمات هوش مصنوعی
            </h2>
            <p>ریاضی‌کده به‌صورت پیش‌فرض از چند سرویس رایگان و بدون کلید استفاده می‌کند و اگر همه در دسترس نبودند، موتور آفلاین پاسخ می‌دهد.</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="بستن">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="provider-list">
          {OPTIONS.map((o) => {
            const h = statusMap.get(o.id as ProviderHealth['id']);
            const st = o.id !== 'auto' && h ? statusOf(h) : null;
            return (
              <label key={o.id} className={`provider-option${form.provider === o.id ? ' active' : ''}`}>
                <input type="radio" name="ai-provider" checked={form.provider === o.id} onChange={() => patch({ provider: o.id })} />
                <span className="provider-radio" />
                <span className="provider-body">
                  <b>
                    {PROVIDER_LABELS[o.id]} <em>{o.tag}</em>
                    {st && <span className={`provider-status ${st.cls}`}>{st.text}</span>}
                  </b>
                  <small>{o.desc}</small>
                </span>
              </label>
            );
          })}
        </div>

        {form.provider === 'localllm' && (
          <div className="settings-fields">
            <div className="form-row">
              <label htmlFor="local-url">آدرس سرور محلی (پیش‌فرض برنامه دسکتاپ FreeLLMAPI)</label>
              <input id="local-url" dir="ltr" value={form.localUrl} placeholder="http://127.0.0.1:31415/v1/chat/completions" onChange={(e) => patch({ localUrl: e.target.value })} />
            </div>
            <div className="form-row">
              <label htmlFor="local-key">کلید یکپارچه FreeLLMAPI (از صفحه Keys برنامه)</label>
              <input id="local-key" type="password" dir="ltr" value={form.localKey} placeholder="کلید یکپارچه را اینجا بگذار" onChange={(e) => patch({ localKey: e.target.value })} />
            </div>
            <div className="form-row">
              <label htmlFor="local-model">نام مدل (auto یعنی خود روتر بهترین مدل آزاد را انتخاب کند)</label>
              <input id="local-model" dir="ltr" value={form.localModel} placeholder="auto" onChange={(e) => patch({ localModel: e.target.value })} />
            </div>
            <div className="local-test-row">
              <button className="btn btn-ghost btn-sm" type="button" onClick={testLocal} disabled={testing}>
                <Icon name="refresh" size={15} /> {testing ? 'در حال تست…' : 'تست اتصال'}
              </button>
              {testResult && <span className={`local-test-result ${testResult.ok ? 'ok' : 'bad'}`}>{testResult.text}</span>}
            </div>
            <p className="local-test-hint">
              برنامه FreeLLMAPI باید روی همین کامپیوتر روشن باشد. در نسخه نصبی ویندوز ریاضی‌کده و در پیش‌نمایش محلی، اتصال بدون مشکل CORS برقرار می‌شود؛ در مرورگر عادی اگر سایت از آدرس دیگری باز شده باشد ممکن است مرورگر جلوی اتصال به localhost را بگیرد.
            </p>
          </div>
        )}

        {form.provider === 'gemini' && (
          <div className="settings-fields">
            <div className="form-row">
              <label htmlFor="gemini-key">کلید API گوگل (رایگان از aistudio.google.com)</label>
              <input id="gemini-key" type="password" dir="ltr" value={form.geminiKey} placeholder="AIza..." onChange={(e) => patch({ geminiKey: e.target.value })} />
            </div>
            <div className="form-row">
              <label htmlFor="gemini-model">نام مدل</label>
              <input id="gemini-model" dir="ltr" value={form.geminiModel} placeholder="gemini-2.5-flash" onChange={(e) => patch({ geminiModel: e.target.value })} />
            </div>
          </div>
        )}

        {form.provider === 'custom' && (
          <div className="settings-fields">
            <div className="form-row">
              <label htmlFor="custom-url">آدرس کامل endpoint (مثلاً https://openrouter.ai/api/v1/chat/completions)</label>
              <input id="custom-url" dir="ltr" value={form.customUrl} placeholder="https://.../v1/chat/completions" onChange={(e) => patch({ customUrl: e.target.value })} />
            </div>
            <div className="form-row">
              <label htmlFor="custom-key">کلید API (اختیاری)</label>
              <input id="custom-key" type="password" dir="ltr" value={form.customKey} placeholder="sk-..." onChange={(e) => patch({ customKey: e.target.value })} />
            </div>
            <div className="form-row">
              <label htmlFor="custom-model">نام مدل</label>
              <input id="custom-model" dir="ltr" value={form.customModel} placeholder="gpt-4o-mini" onChange={(e) => patch({ customModel: e.target.value })} />
            </div>
          </div>
        )}

        <div className="ai-privacy-note">
          <Icon name="shield" size={16} />
          <p>
            کلیدها فقط در همین مرورگر (localStorage) ذخیره می‌شوند و مستقیم به همان سرویس فرستاده می‌شوند. سؤال‌های تو به سرویس‌های رایگان ارسال می‌شود؛
            اطلاعات شخصی یا رمز عبور را در چت ننویس. اگر سهمیه روزانه یک سرویس رایگان تمام شود، چند دقیقه استراحت می‌کند و سرویس بعدی یا موتور آفلاین ریاضی‌کده جواب می‌دهد.
          </p>
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={save}>
            <Icon name="check" size={16} /> ذخیره تنظیمات
          </button>
          <button className="btn btn-ghost" onClick={onClose}>
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
