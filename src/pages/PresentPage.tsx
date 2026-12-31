import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_CONCEPTS, CHAPTERS, LABS, SPECIAL_CONCEPTS } from '../data';
import { faNumber } from '../lib/grade';
import { markVisited } from '../lib/store';
import { Icon } from '../components/Icon';
import { ChapterArt } from '../components/ChapterArt';

const TOTAL_QUESTIONS = ALL_CONCEPTS.reduce((a, c) => a + c.questions.length, 0);

const SLIDES = [
  {
    id: 'cover',
    title: 'ریاضی‌کده',
    subtitle: 'پلتفرم جامع آموزش ریاضی پایه نهم — از صفر تا سمپاد',
    render: () => (
      <div className="slide-cover">
        <div className="slide-logo">π</div>
        <h1>
          ریاضی‌کده <span className="grad-text">| از صفر تا سمپاد</span>
        </h1>
        <p className="slide-lead">
          یک هسته واحد، چند پلتفرم؛ آموزش تعاملی ریاضی نهم با آزمایشگاه‌های زنده، واقعیت افزوده، هوش مصنوعی رایگان، کارگاه هنر ریاضی و طراحی گرافیکی نسخه ۵.
        </p>
        <div className="slide-chips">
          <span className="chip active">🌐 وب‌سایت</span>
          <span className="chip active">📲 PWA و آفلاین</span>
          <span className="chip active">🪟 نرم‌افزار ویندوز</span>
          <span className="chip active">🤖 اندروید</span>
          <span className="chip active">🍎 iOS</span>
        </div>
        <div className="slide-presenter">
          <span>ارائه‌دهنده: ....................................</span>
          <span>پایه نهم • مدرسه ....................................</span>
        </div>
      </div>
    ),
  },
  {
    id: 'problem',
    title: 'مسئله و ایده',
    render: () => (
      <div className="slide-grid-3">
        <div className="slide-card">
          <div className="slide-card-icon">🧩</div>
          <h3>پراکندگی و سطحی بودن</h3>
          <p>بیشتر ابزارها فقط جزوه و فیلم‌اند؛ مفاهیم پرچالش کتاب درسی را عمیق و تعاملی آموزش نمی‌دهند.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🧱</div>
          <h3>وابستگی به یک پلتفرم</h3>
          <p>بسیاری از اپلیکیشن‌ها فقط روی یک سیستم‌عامل یا فقط با اینترنت کار می‌کنند.</p>
        </div>
        <div className="slide-card highlight">
          <div className="slide-card-icon">💡</div>
          <h3>ایده ریاضی‌کده</h3>
          <p>یک هسته واحد وب که هم‌زمان وب‌سایت، PWA، نرم‌افزار ویندوز و اندروید می‌شود و همه ۱۲ مفهوم پرچالش را با آزمایشگاه و مربی هوشمند آموزش می‌دهد.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'coverage',
    title: 'پوشش کامل کتاب ریاضی نهم',
    render: () => (
      <div className="slide-coverage">
        <div className="slide-kpis">
          <div className="kpi">
            <b>{faNumber(CHAPTERS.length)}</b>
            <span>فصل کتاب درسی</span>
          </div>
          <div className="kpi">
            <b>{faNumber(ALL_CONCEPTS.length)}</b>
            <span>مفهوم</span>
          </div>
          <div className="kpi">
            <b>{faNumber(SPECIAL_CONCEPTS.length)}</b>
            <span>مفهوم امتیاز ویژه</span>
          </div>
          <div className="kpi">
            <b>{faNumber(TOTAL_QUESTIONS)}</b>
            <span>سؤال سطح‌بندی‌شده</span>
          </div>
          <div className="kpi">
            <b>{faNumber(LABS.length)}</b>
            <span>آزمایشگاه تعاملی</span>
          </div>
        </div>
        <div className="slide-chapters">
          {CHAPTERS.map((ch) => (
            <div key={ch.id} className="slide-chapter" style={{ '--accent': ch.color } as CSSProperties}>
              <ChapterArt chapterId={ch.id} color={ch.color} className="slide-chapter-art" />
              <span className="slide-chapter-num">فصل {faNumber(ch.id)}</span>
              <h3>{ch.title}</h3>
              <small>{faNumber(ch.concepts.length)} مفهوم</small>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'labs',
    title: 'آزمایشگاه‌های تعاملی و واقعیت افزوده',
    render: () => (
      <div className="slide-labs">
        {LABS.map((lab) => (
          <div key={lab.key} className="slide-lab">
            <span className="slide-lab-icon">{lab.icon}</span>
            <div>
              <h3>{lab.title}</h3>
              <p>{lab.description}</p>
            </div>
          </div>
        ))}
        <div className="slide-lab ar">
          <span className="slide-lab-icon">📱</span>
          <div>
            <h3>واقعیت افزوده (WebXR)</h3>
            <p>مخروط، هرم و کره را در اتاقت قرار بده، بچرخان و اندازه‌ها را تغییر بده.</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'smart',
    title: 'یادگیری تطبیقی و مربی هوشمند',
    render: () => (
      <div className="slide-grid-3">
        <div className="slide-card">
          <div className="slide-card-icon">🎯</div>
          <h3>تمرین تطبیقی</h3>
          <p>سؤال‌ها بر اساس تسلط و اشتباه‌های اخیر چیده می‌شوند؛ سؤال اشتباه زودتر تکرار می‌شود.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🤖</div>
          <h3>مربی هوشمند و آفلاین</h3>
          <p>تحلیل نقاط قوت و ضعف، تشخیص اشتباه‌ها و برنامه مطالعه شخصی‌سازی‌شده — هم با هوش مصنوعی آنلاین، هم با موتور آفلاین بدون اینترنت.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">📊</div>
          <h3>سنجش و کارنامه</h3>
          <p>آزمون‌ساز زمان‌دار، کارنامه، نمودار راداری تسلط، نقشه حرارتی فعالیت و نشان‌های انگیزشی.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'ai',
    title: 'هوش مصنوعی رایگان و خلاقیت',
    render: () => (
      <div className="slide-grid-3">
        <div className="slide-card">
          <div className="slide-card-icon">💬</div>
          <h3>مربی هوشمند و حل‌کننده</h3>
          <p>گفتگوی فارسی با فرمول‌های زنده، حل گام‌به‌گام با متن یا عکس، و موتور آفلاین که معادله‌ها، رادیکال‌ها، درصد و هندسه را در لحظه حل می‌کند.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🧩</div>
          <h3>آزمون‌ساز AI</h3>
          <p>ساخت آزمون اختصاصی از هر مبحث با پاسخ تشریحی؛ فقط سه ابزار در بخش هوش مصنوعی: چت‌بات، حل‌کننده سؤال و آزمون‌ساز.</p>
        </div>
        <div className="slide-card highlight">
          <div className="slide-card-icon">🎨</div>
          <h3>کارگاه هنر ریاضی</h3>
          <p>برخال مندلبروت، مارپیچ طلایی، درخت فیثاغورس، منحنی لیساژو و کاشی‌کاری ستاره‌ای — الگوریتمی، آفلاین و در لحظه؛ به‌همراه تصویرسازی با هوش مصنوعی.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🎮</div>
          <h3>بازی و کاوش</h3>
          <p>چالش سرعت، معمای ۲۴، کاوشگر هندسه، کاوشگر معادله خط، تخته هوشمند و کهکشان دانش ۱۶ مفهوم.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🏆</div>
          <h3>مأموریت و انگیزه</h3>
          <p>مأموریت‌های روزانه، ۲۴ نشان، ۵ تم رنگی، جست‌وجوی سریع و حالت ارائه حرفه‌ای.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🛡️</div>
          <h3>هوش مصنوعی مسئولانه</h3>
          <p>چند سرویس رایگان جایگزین، پشتیبان کامل آفلاین، ذخیره داده‌ها روی دستگاه و امکان کلید شخصی برای امنیت بیشتر.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'graphics',
    title: 'انقلاب گرافیکی و تجربه کاربری',
    render: () => (
      <div className="slide-grid-3">
        <div className="slide-card highlight">
          <div className="slide-card-icon">💎</div>
          <h3>زبان طراحی ۵.۰</h3>
          <p>پس‌زمینه چندلایه، سطوح شیشه‌ای با بلور، گرادیان‌های زنده، سایه‌های عمقی و ۵ پوسته رنگی که کل سایت را هماهنگ تغییر می‌دهند.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">✨</div>
          <h3>حرکت معنادار</h3>
          <p>ورود نرم صفحات، نمایان‌شدن بخش‌ها هنگام اسکرول، کارت‌های سه‌بعدی با تیلت، شمارنده‌های زنده، نوار پیشرفت مطالعه و ریزتعامل‌های دکمه‌ها.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">📊</div>
          <h3>داده‌های زنده</h3>
          <p>نمودار راداری با گرادیان و درخشش، نقشه حرارتی متحرک ۲۸ روزه، میله‌های سطح‌بندی‌شده و حلقه‌های پیشرفت با انیمیشن نرم.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🧭</div>
          <h3>هیروی الهام‌بخش</h3>
          <p>مارپیچ طلایی که ترسیم می‌شود، نمادهای ریاضی شناور، کارت آمار شیشه‌ای و دکمه «ادامه یادگیری» برای بازگشت سریع به مسیر.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">♿</div>
          <h3>دسترس‌پذیری و سرعت</h3>
          <p>احترام به تنظیم «کاهش حرکت»، کنتراست بالا، هدف‌های لمسی بزرگ، بارگذاری آفلاین PWA و بدون کتابخانه گرافیکی سنگین.</p>
        </div>
        <div className="slide-card">
          <div className="slide-card-icon">🏆</div>
          <h3>تجربه یکپارچه</h3>
          <p>از داشبورد تا آزمایشگاه، بازی، کارگاه هنر و کارنامه؛ همه صفحات یک زبان بصری و یک ریتم حرکتی دارند.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'platforms',
    title: 'یک هسته، چند پلتفرم',
    render: () => (
      <div className="slide-platforms">
        <div className="slide-platform">
          <Icon name="layers" size={30} />
          <h3>هسته واحد</h3>
          <p>React + TypeScript + Vite؛ یک محتوا، یک ظاهر، یک تجربه.</p>
        </div>
        <div className="slide-platform">
          <Icon name="flask" size={30} />
          <h3>وب‌سایت و PWA</h3>
          <p>اجرای آفلاین، نصب روی صفحه اصلی iOS، اندروید، ویندوز و مک.</p>
        </div>
        <div className="slide-platform">
          <Icon name="cube" size={30} />
          <h3>ویندوز و اندروید</h3>
          <p>نصب‌کننده Electron و پروژه Capacitor از همان هسته.</p>
        </div>
        <div className="slide-platform">
          <Icon name="shield" size={30} />
          <h3>استانداردها</h3>
          <p>رابط فارسی و راست‌به‌چپ، ذخیره پیشرفت روی دستگاه، بدون وابستگی به پلتفرم.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'closing',
    title: 'اثربخشی و جمع‌بندی',
    render: () => (
      <div className="slide-closing">
        <div className="slide-grid-3">
          <div className="slide-card">
            <div className="slide-card-icon">📈</div>
            <h3>سنجش اثربخشی</h3>
            <p>پیش‌آزمون و پس‌آزمون هم‌ارز روی دانش‌آموزان پایه نهم + پرسش‌نامه نگرش؛ نتایج در دفتر کارنما ثبت می‌شود.</p>
          </div>
          <div className="slide-card">
            <div className="slide-card-icon">✅</div>
            <h3>انطباق با شیوه‌نامه</h3>
            <p>پوشش هر ۱۶ ملاک داوری زیرمحور ریاضی و فناوری اطلاعات، از جمله خلاقیت، تعامل، استقلال از پلتفرم و فناوری‌های نوین.</p>
          </div>
          <div className="slide-card highlight">
            <div className="slide-card-icon">🚀</div>
            <h3>حرف آخر</h3>
            <p>ریاضی‌کده ریاضی را از حفظ‌کردن به «لمس‌کردن» تبدیل می‌کند: از صفر تا سمپاد، روی هر دستگاهی.</p>
          </div>
        </div>
        <p className="slide-thanks">با تشکر از توجه شما 🌟</p>
      </div>
    ),
  },
];

export default function PresentPage() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    markVisited('present');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        window.location.hash = '#/';
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const slide = SLIDES[index];

  return (
    <div className="present">
      <div className="present-bg" aria-hidden="true">
        <span className="aurora-blob blob-1" />
        <span className="aurora-blob blob-2" />
        <span className="aurora-blob blob-3" />
      </div>
      <header className="present-bar">
        <div className="present-brand">
          <span className="brand-mark small">π</span>
          <span>ریاضی‌کده • حالت ارائه</span>
        </div>
        <div className="present-meta">
          اسلاید {faNumber(index + 1)} از {faNumber(SLIDES.length)}
        </div>
        <Link to="/" className="btn btn-ghost btn-sm">
          خروج از ارائه (Esc)
        </Link>
      </header>

      <div className="present-progress">
        <div style={{ width: `${((index + 1) / SLIDES.length) * 100}%` }} />
      </div>

      <main className="present-stage" key={slide.id}>
        <div className="present-slide-title">{slide.title}</div>
        {slide.render()}
      </main>

      <footer className="present-controls">
        <button className="btn btn-ghost" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
          <Icon name="chevronRight" size={18} /> قبلی
        </button>
        <div className="present-dots">
          {SLIDES.map((s, i) => (
            <button key={s.id} aria-label={`اسلاید ${i + 1}`} className={`present-dot${i === index ? ' active' : ''}`} onClick={() => setIndex(i)} />
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))} disabled={index === SLIDES.length - 1}>
          بعدی <Icon name="chevronLeft" size={18} />
        </button>
      </footer>
    </div>
  );
}
