import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, LABS, SPECIAL_CONCEPTS } from '../data';
import { faNumber } from '../lib/grade';
import { PageHeader } from '../components/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const RUBRIC = [
  { row: 1, title: 'تبیین فرایند طراحی و تولید اثر در دفتر کارنما و ارائه محتوای کدنویسی', weight: 1, answer: 'دفتر کارنما، شناسنامه اثر و مستندات کدنویسی باز و قابل ارائه در مرکز پروژه.' },
  { row: 2, title: 'داشتن دفتر کارنما و شناسنامه اثر و مطابقت کارکرد اثر با توضیحات', weight: 1, answer: 'بخش «مستندات» و شناسنامه اثر در مرکز پروژه.' },
  { row: 3, title: 'مطابقت با مفاهیم کتاب درسی ریاضی پایه تحصیلی دانش‌آموز', weight: 1, answer: '۸ فصل کامل ریاضی نهم و ۱۲ مفهوم پرچالش شیوه‌نامه.' },
  { row: 4, title: 'خلاقیت و نوآوری در ایده و اجرا', weight: 2, answer: 'آزمایشگاه‌های تعاملی، واقعیت افزوده، مربی هوشمند چندسرویسی، موتور ریاضی آفلاین، کارگاه هنر الگوریتمی، کاوشگر معادله خط، تخته هوشمند و بازی‌های ریاضی.' },
  { row: 5, title: 'صحت و دقت علمی', weight: 1, answer: 'محتوای بازبینی‌شده بر اساس کتاب ریاضی نهم و راه‌حل‌های گام‌به‌گام.' },
  { row: 6, title: 'انتخاب مفاهیم پرچالش مطرح‌شده در شیوه‌نامه', weight: 1, answer: 'همه ۱۲ مفهوم جدول ۱-۱۰ پایه نهم پوشش داده شده است.' },
  { row: 7, title: 'اثربخشی مثبت در تغییر باورهای ریاضی', weight: 1, answer: 'آزمایشگاه‌های شهودی و پیش‌آزمون/پس‌آزمون در برنامه اثربخشی.' },
  { row: 8, title: 'اثربخشی در توسعه کاربردهای مفاهیم ریاضی', weight: 1, answer: 'مسائل کاربردی، چالش‌ها و اتصال به زندگی روزمره.' },
  { row: 9, title: 'شیوه ارائه و تسلط بر محتوا و پاسخ به داوران', weight: 1, answer: 'حالت ارائه تمام‌صفحه (اسلایدهای حرفه‌ای) + دموی هدایت‌شده و سناریوی دفاع.' },
  { row: 10, title: 'قابلیت تجاری‌سازی در داخل و خارج کشور', weight: 1, answer: 'معماری چندسکویی (وب، PWA، ویندوز، اندروید) و محتوای قابل توسعه.' },
  { row: 11, title: 'تناسب با نیازهای روز، برنامه درسی و فرهنگ ایرانی و اسلامی', weight: 1, answer: 'رابط کاملاً فارسی و راست‌به‌چپ، محتوای منطبق با کتاب درسی.' },
  { row: 12, title: 'تعاملی بودن و پویا بودن اثر', weight: 1, answer: '۱۰ آزمایشگاه تعاملی، کاوشگر هندسه، کاوشگر معادله خط، کارگاه هنر ریاضی، کهکشان دانش، بازی‌های ریاضی، مأموریت‌های روزانه، تمرین تطبیقی، آزمون‌ساز زمان‌دار و AI، چالش روزانه و نقشه راه.' },
  { row: 13, title: 'عدم وابستگی به پلتفرم خاص و نمایش صحیح در همه پلتفرم‌ها', weight: 2, answer: 'هسته واحد وب + خروجی PWA، اندروید، ویندوز و iOS.' },
  { row: 14, title: 'تدوین راهنمای استفاده و کاربرد اثر', weight: 1, answer: 'راهنمای استفاده گام‌به‌گام در مرکز پروژه و راهنمای درون‌برنامه.' },
  { row: 15, title: 'کاربری آسان و تسهیل در بهره‌مندی از اجزای اثر', weight: 2, answer: 'طراحی ساده، ناوبری پایین موبایل، آفلاین و سریع.' },
  { row: 16, title: 'بهره‌مندی از بستر فناوری‌های نوین با رویکرد فناوری اطلاعات در ریاضی', weight: 2, answer: 'واقعیت افزوده WebXR، مربی هوشمند با زنجیره سرویس‌های رایگان، موتور ریاضی آفلاین، حل‌کننده و آزمون‌ساز AI، کارگاه هنر الگوریتمی (برخال و منحنی‌ها)، تخته هوشمند، PWA و ذخیره‌سازی آفلاین.' },
];

const PLATFORMS = [
  { name: 'وب‌سایت', icon: '🌐', status: 'فعال', desc: 'نسخه اصلی روی همه مرورگرها', badge: 'live' },
  { name: 'PWA (نصب روی iOS، اندروید، ویندوز، مک)', icon: '📲', status: 'فعال', desc: 'نصب از مرورگر، اجرای آفلاین', badge: 'live' },
  { name: 'نرم‌افزار نصبی ویندوز', icon: '🪟', status: 'آماده', desc: 'نصب‌کننده Electron — فایل release/Riyazikade-Setup-5.2.0.exe', badge: 'live' },
  { name: 'اپلیکیشن اندروید (APK)', icon: '🤖', status: 'پروژه آماده — ساخت با CI یا Android Studio', desc: 'بسته‌بندی Capacitor از همان هسته', badge: 'soon' },
  { name: 'iOS (بومی)', icon: '🍎', status: 'از طریق PWA', desc: 'نصب روی سافاری؛ نسخه بومی نیازمند مک', badge: 'pwa' },
];

export default function ProjectPage() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [installMsg, setInstallMsg] = useState('');

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    const installedHandler = () => setInstalled(true);
    window.addEventListener('appinstalled', installedHandler);
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  async function install() {
    if (!installEvent) {
      setInstallMsg('مرورگر فعلی دکمه نصب مستقیم را نمایش نمی‌دهد؛ از منوی مرورگر گزینه «نصب اپلیکیشن» یا «افزودن به صفحه اصلی» را انتخاب کن.');
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setInstallEvent(null);
  }

  const totalQuestions = ALL_CONCEPTS.reduce((a, c) => a + c.questions.length, 0);
  const rubricTotal = RUBRIC.reduce((a, r) => a + r.weight * 5, 0);

  return (
    <div className="page">
      <PageHeader
        title="مرکز پروژه ریاضی‌کده"
        subtitle="پلتفرم جامع آموزش ریاضی پایه نهم، از صفر تا سطح سمپاد — ویژه جشنواره نوجوان خوارزمی، محور ریاضیات، زیرمحور ریاضی و فناوری اطلاعات"
        icon="🚀"
        color="#7c5cff"
      />

      <section className="project-hero">
        <div>
          <span className="badge badge-special">⭐ منطبق با مفاهیم امتیاز ویژه</span>
          <h2>ریاضی‌کده چیست؟</h2>
          <p>
            ریاضی‌کده یک پلتفرم ترکیبی و هماهنگ است: یک هسته واحد وب که هم‌زمان به‌صورت وب‌سایت، اپلیکیشن نصب‌شدنی (PWA)، نسخه اندروید و نرم‌افزار نصبی ویندوز ارائه می‌شود. محتوای آن تمام ۸ فصل ریاضی نهم و ۱۲ مفهوم پرچالش شیوه‌نامه را پوشش می‌دهد و مسیر یادگیری را از سطح «از صفر» تا «سمپاد» می‌سازد.
          </p>
          <div className="project-kpis">
            <div className="kpi">
              <b>{faNumber(CHAPTERS.length)}</b>
              <span>فصل کتاب درسی</span>
            </div>
            <div className="kpi">
              <b>{faNumber(SPECIAL_CONCEPTS.length)}</b>
              <span>مفهوم امتیاز ویژه</span>
            </div>
            <div className="kpi">
              <b>{faNumber(ALL_CONCEPTS.length)}</b>
              <span>مفهوم تعاملی</span>
            </div>
            <div className="kpi">
              <b>{faNumber(totalQuestions)}</b>
              <span>سؤال سطح‌بندی‌شده</span>
            </div>
            <div className="kpi">
              <b>{faNumber(LABS.length)}</b>
              <span>آزمایشگاه تعاملی</span>
            </div>
          </div>
        </div>
        <div className="project-hero-side">
          <div className="project-badge-big">π</div>
          <p>«ریاضی را لمس کن، نه فقط حفظ کن.»</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>✨ تازه در نسخه‌های ۳ تا ۵</h2>
            <p>طراحی روشن و مدرن، انقلاب گرافیکی، هوش مصنوعی پایدار، موتور ریاضی آفلاین و کارگاه هنر الگوریتمی در خدمت یادگیری ریاضی.</p>
          </div>
        </div>
        <div className="tech-grid">
          <div className="tech-card">
            <h3>💎 انقلاب گرافیکی نسخه ۵</h3>
            <p>پس‌زمینه چندلایه و شیشه‌ای، هدر شیشه‌ای چسبان، نوار پیشرفت مطالعه، انیمیشن ورود صفحات و بخش‌ها هنگام اسکرول، هیرو با مارپیچ طلایی و نمادهای شناور، کارت‌های سه‌بعدی با تیلت، شمارنده‌های زنده، نمودارهای راداری و حرارتی متحرک و ۵ پوسته رنگی هماهنگ.</p>
          </div>
          <div className="tech-card">
            <h3>🎨 طراحی روشن و جذاب</h3>
            <p>کارت‌های سفید، بنرهای رنگی فصل‌ها، دسترسی سریع، پنج تم رنگی، منوی کشویی موبایل و جست‌وجوی سریع Ctrl+K.</p>
          </div>
          <div className="tech-card">
            <h3>🤖 مربی هوشمند چندسرویسی</h3>
            <p>زنجیره سرویس‌های رایگان (Free.ai، Jarvis، Pollinations) با پاسخ زنده، فرمول با KaTeX، خواندن پاسخ، ورودی صوتی، ارسال عکس و پشتیبان کامل آفلاین.</p>
          </div>
          <div className="tech-card">
            <h3>🧮 موتور ریاضی آفلاین</h3>
            <p>حل گام‌به‌گام معادله‌های خطی، نامعادله‌ها، دستگاه دو معادله، رادیکال‌ها، اتحادها، عبارت‌های عددی و فرمول‌های هندسه کتاب نهم — بدون اینترنت و در لحظه.</p>
          </div>
          <div className="tech-card">
            <h3>📈 کاوشگر معادله خط</h3>
            <p>نمودار زنده خط‌های $y = ax$ و $y = ax + b$ با اسلایدر شیب و عرض از مبدأ، حرکت خودکار، ویژگی‌های خط و جدول مقادیر.</p>
          </div>
          <div className="tech-card">
            <h3>🎯 مأموریت‌های روزانه</h3>
            <p>پنج مأموریت روزانه با نوار پیشرفت و جایزه XP، «ادامه یادگیری» هوشمند و ۲۴ نشان دستاورد.</p>
          </div>
          <div className="tech-card">
            <h3>✏️ حل‌کننده و آزمون‌ساز AI</h3>
            <p>حل گام‌به‌گام سؤال از روی متن یا عکس، ساخت آزمون اختصاصی از هر فصل با هوش مصنوعی.</p>
          </div>
          <div className="tech-card">
            <h3>🎨 کارگاه هنر ریاضی</h3>
            <p>هشت الگوریتم هنری آفلاین (برخال مندلبروت، مارپیچ طلایی، درخت فیثاغورس، منحنی لیساژو، کاشی‌کاری ستاره‌ای و…)، ۷ پالت رنگ، اسلایدر پارامتر، دانلود PNG و گالری؛ به‌همراه تصویرسازی اختیاری با هوش مصنوعی.</p>
          </div>
          <div className="tech-card">
            <h3>📝 تخته هوشمند</h3>
            <p>وایت‌برد تعاملی با قلم، ماژیک، پاک‌کن و شبکه؛ بررسی راه‌حل نوشته‌شده با هوش مصنوعی.</p>
          </div>
          <div className="tech-card">
            <h3>🎮 بازی‌های ریاضی</h3>
            <p>«چالش سرعت» ۶۰ ثانیه‌ای و «معمای ۲۴» با رکورد، امتیاز و حل‌کننده هوشمند.</p>
          </div>
          <div className="tech-card">
            <h3>📐 کاوشگر هندسه</h3>
            <p>مثلث زنده با ماوس یا لمس؛ اضلاع، زاویه‌ها، محیط، مساحت، دایره محیطی و قضیه فیثاغورس.</p>
          </div>
          <div className="tech-card">
            <h3>🌌 کهکشان دانش</h3>
            <p>نقشه صورت فلکی ۱۶ مفهوم با وضعیت تسلط و ورود مستقیم به درس هر مفهوم.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>📲 نسخه‌ها و دانلودها</h2>
            <p>یک هسته، چند خروجی؛ همه با ظاهر، محتوا و تجربه یکسان.</p>
          </div>
        </div>
        <div className="platform-grid">
          {PLATFORMS.map((p) => (
            <div key={p.name} className="platform-card">
              <span className="platform-icon">{p.icon}</span>
              <div className="platform-body">
                <h3>{p.name}</h3>
                <p>{p.desc}</p>
                <span className={`badge platform-status ${p.badge}`}>{p.status}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="install-box">
          <div>
            <h3>نصب ریاضی‌کده روی دستگاه تو</h3>
            <p className="muted">با نصب PWA، ریاضی‌کده مثل یک اپلیکیشن واقعی روی صفحه اصلی قرار می‌گیرد و بدون اینترنت هم کار می‌کند.</p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={install} disabled={installed}>
            {installed ? '✅ نصب شد' : '📲 نصب اپلیکیشن'}
          </button>
        </div>
        {installMsg && <p className="lab-hint">{installMsg}</p>}
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>🎯 انطباق با شیوه‌نامه داوری (۱۰۰ امتیاز)</h2>
            <p>هر ۱۶ ملاک جدول ارزیابی زیرمحور ریاضی و فناوری اطلاعات و پاسخ ریاضی‌کده به آن.</p>
          </div>
        </div>
        <div className="rubric-table-wrap">
          <table className="rubric-table">
            <thead>
              <tr>
                <th>ردیف</th>
                <th>ملاک ارزیابی</th>
                <th>ضریب</th>
                <th>پاسخ ریاضی‌کده</th>
              </tr>
            </thead>
            <tbody>
              {RUBRIC.map((r) => (
                <tr key={r.row}>
                  <td>{faNumber(r.row)}</td>
                  <td>{r.title}</td>
                  <td>
                    <span className="weight-pill">{faNumber(r.weight)}</span>
                  </td>
                  <td>{r.answer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">
          جمع حداکثر امتیاز: {faNumber(rubricTotal)} از ۱۰۰ (ضریب هر ملاک × ۵). مأخذ: شیوه‌نامه محور ریاضیات جشنواره نوجوان خوارزمی، سال تحصیلی ۱۴۰۴–۱۴۰۵.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>🧭 راهنمای استفاده سریع</h2>
            <p>در ۵ گام با ریاضی‌کده آشنا شو.</p>
          </div>
        </div>
        <div className="guide-grid">
          <div className="guide-step">
            <span className="guide-num">۱</span>
            <h3>مفهوم را انتخاب کن</h3>
            <p>از داشبورد، یکی از ۱۲ مفهوم پرچالش یا فصل‌های کتاب را انتخاب کن.</p>
          </div>
          <div className="guide-step">
            <span className="guide-num">۲</span>
            <h3>درسنامه و مثال‌ها</h3>
            <p>مفهوم را از پایه یاد بگیر و مثال‌های حل‌شده گام‌به‌گام را ببین.</p>
          </div>
          <div className="guide-step">
            <span className="guide-num">۳</span>
            <h3>در آزمایشگاه کاوش کن</h3>
            <p>پارامترها را تغییر بده و رابطه‌ها را زنده ببین؛ در آزمایشگاه حجم‌ها حتی در AR.</p>
          </div>
          <div className="guide-step">
            <span className="guide-num">۴</span>
            <h3>تمرین تطبیقی</h3>
            <p>۵ سؤال از سطح صفر تا سمپاد؛ سؤال‌های اشتباه بعداً زودتر تکرار می‌شوند.</p>
          </div>
          <div className="guide-step">
            <span className="guide-num">۵</span>
            <h3>آزمون و کارنامه</h3>
            <p>با آزمون‌ساز خودت را بسنج، کارنامه بگیر و برنامه بعدی را از مربی هوشمند بپرس.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>📚 مستندات جشنواره</h2>
            <p>مدارک موردنیاز داوری در مرکز پروژه نگهداری و ارائه می‌شود.</p>
          </div>
        </div>
        <div className="docs-grid">
          <div className="doc-card">
            <span className="doc-icon">🪪</span>
            <h3>شناسنامه اثر</h3>
            <p>مشخصات اثر، اهداف، کاربردها و اطلاعات گروه — مطابق نمون‌برگ ۱۰-۳.</p>
            <span className="badge platform-status live">فایل آماده: docs/shenasnameh-asar.md</span>
          </div>
          <div className="doc-card">
            <span className="doc-icon">📔</span>
            <h3>دفتر کارنما</h3>
            <p>گزارش هفتگی فعالیت‌ها، زمان پیش‌بینی‌شده و واقعی — مطابق نمون‌برگ ۱۰-۴.</p>
            <span className="badge platform-status live">فایل آماده: docs/karnameh.md</span>
          </div>
          <div className="doc-card">
            <span className="doc-icon">💻</span>
            <h3>محتوای کدنویسی</h3>
            <p>کد کامل پروژه به‌صورت باز و قابل ارائه؛ ساختار و توضیح ماژول‌ها در دفتر کارنما آمده است.</p>
            <Link to="/concept/sets-probability" className="btn btn-ghost btn-sm">
              نمونه محتوا
            </Link>
          </div>
          <div className="doc-card">
            <span className="doc-icon">🎤</span>
            <h3>ارائه و دفاع</h3>
            <p>سناریوی دموی ۵ دقیقه‌ای و پاسخ به پرسش‌های احتمالی داوران.</p>
            <span className="badge platform-status live">فایل آماده: docs/senario-defa.md</span>
          </div>
          <div className="doc-card">
            <span className="doc-icon">📊</span>
            <h3>طرح سنجش اثربخشی</h3>
            <p>پیش‌آزمون و پس‌آزمون هم‌ارز، پرسش‌نامه نگرش و جدول ثبت نتایج.</p>
            <span className="badge platform-status live">فایل آماده: docs/azmun-asar-bakhshi.md</span>
          </div>
          <div className="doc-card">
            <span className="doc-icon">📖</span>
            <h3>راهنمای استفاده</h3>
            <p>راهنمای گام‌به‌گام استفاده از همه نسخه‌ها و امکانات ریاضی‌کده.</p>
            <span className="badge platform-status live">فایل آماده: docs/rahnama-estefade.md</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2>🛠️ مشخصات فنی</h2>
            <p>ساخته‌شده برای کیفیت، سرعت و کار در همه پلتفرم‌ها.</p>
          </div>
        </div>
        <div className="tech-grid">
          <div className="tech-card">
            <h3>هسته</h3>
            <p>React + TypeScript + Vite، رندر فرمول‌ها با KaTeX، طراحی راست‌به‌چپ و فونت وزیرمتن.</p>
          </div>
          <div className="tech-card">
            <h3>آفلاین و PWA</h3>
            <p>سرویس‌ورکر و کش کامل دارایی‌ها؛ پیشرفت دانش‌آموز در حافظه محلی دستگاه ذخیره می‌شود.</p>
          </div>
          <div className="tech-card">
            <h3>سه‌بعدی و AR</h3>
            <p>Three.js برای آزمایشگاه حجم‌ها و WebXR برای قرار دادن شکل در محیط واقعی.</p>
          </div>
          <div className="tech-card">
            <h3>هوش مصنوعی</h3>
            <p>مربی هوشمند با زنجیره سرویس‌های رایگان (Free.ai، Jarvis، Pollinations) و امکان کلید شخصی Gemini یا سرویس سازگار با OpenAI؛ به‌همراه موتور ریاضی و مربی دانش‌محور آفلاین برای قطعی اینترنت.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
