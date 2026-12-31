export interface FormulaItem {
  id: string;
  chapterId: number;
  title: string;
  tex: string;
  note?: string;
}

export const FORMULAS: FormulaItem[] = [
  { id: 'f-union', chapterId: 1, title: 'تعداد اعضای اجتماع دو مجموعه', tex: 'n(A \\cup B) = n(A) + n(B) - n(A \\cap B)', note: 'برای شمارش درست حالت‌های مشترک، اشتراک را یک بار کم می‌کنیم.' },
  { id: 'f-diff', chapterId: 1, title: 'تفاضل مجموعه‌ها', tex: 'A - B = \\{x \\mid x \\in A,\\; x \\notin B\\}', note: 'اعضای $A$ که در $B$ نیستند؛ در نمودار ون، بخش $A$ بیرون از $B$.' },
  { id: 'f-prob', chapterId: 1, title: 'احتمال پیشامد', tex: 'P(A) = \\frac{n(A)}{n(S)}', note: 'احتمال همیشه عددی بین ۰ و ۱ است؛ $P(\\varnothing) = 0$ و $P(S) = 1$.' },
  { id: 'f-real', chapterId: 2, title: 'زیرمجموعه‌های اعداد', tex: '\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}' },
  { id: 'f-abs', chapterId: 2, title: 'تعریف قدر مطلق', tex: '|a| = \\begin{cases} a & a > 0 \\\\ 0 & a = 0 \\\\ -a & a < 0 \\end{cases}' },
  { id: 'f-abs-prop', chapterId: 2, title: 'ویژگی‌های قدر مطلق', tex: '|ab| = |a||b|,\\qquad |a+b| \\le |a| + |b|,\\qquad \\sqrt{a^2} = |a|' },
  { id: 'f-sim', chapterId: 3, title: 'نسبت تشابه', tex: '\\frac{A\'B\'}{AB} = \\frac{B\'C\'}{BC} = \\frac{C\'A\'}{CA} = k' },
  { id: 'f-cong', chapterId: 3, title: 'هم‌نهشتی مثلث‌ها (ض ز ض)', tex: '\\overline{AB} = \\overline{A\'B\'},\\; \\overline{BC} = \\overline{B\'C\'},\\; \\widehat{B} = \\widehat{B\'} \\;\\Rightarrow\\; \\triangle ABC \\cong \\triangle A\'B\'C\'' },
  { id: 'f-power', chapterId: 4, title: 'قواعد توان', tex: 'a^m \\times a^n = a^{m+n},\\quad \\frac{a^m}{a^n} = a^{m-n},\\quad (a^m)^n = a^{mn}' },
  { id: 'f-power2', chapterId: 4, title: 'توان صفر و توان منفی', tex: 'a^0 = 1,\\qquad a^{-n} = \\frac{1}{a^n}', note: 'این رابطه‌ها برای پایه‌های ناصفر برقرارند.' },
  { id: 'f-root', chapterId: 4, title: 'قواعد رادیکال', tex: '\\sqrt{ab} = \\sqrt{a}\\sqrt{b},\\qquad \\sqrt{\\frac{a}{b}} = \\frac{\\sqrt{a}}{\\sqrt{b}},\\qquad \\sqrt{a^2} = |a|' },
  { id: 'f-id1', chapterId: 5, title: 'اتحاد مربع مجموع و تفاضل', tex: '(a \\pm b)^2 = a^2 \\pm 2ab + b^2' },
  { id: 'f-id2', chapterId: 5, title: 'اتحاد مزدوج (تفاضل مربع‌ها)', tex: 'a^2 - b^2 = (a - b)(a + b)' },
  { id: 'f-id3', chapterId: 5, title: 'اتحاد جمله مشترک', tex: '(x + a)(x + b) = x^2 + (a + b)x + ab', note: 'مربع سه‌جمله‌ای هم از اتحاد مربع دو جمله به دست می‌آید: $(a+b+c)^2 = a^2+b^2+c^2+2ab+2ac+2bc$.' },
  { id: 'f-ineq', chapterId: 5, title: 'حل نامعادله درجه اول', tex: 'ax + b > 0', note: 'با ضرب یا تقسیم در عدد منفی، جهت علامت برعکس می‌شود.' },
  { id: 'f-slope', chapterId: 6, title: 'شیب خط از دو نقطه', tex: 'm = \\frac{y_2 - y_1}{x_2 - x_1}' },
  { id: 'f-line', chapterId: 6, title: 'معادله خط (فرم شیب-عرض از مبدأ)', tex: 'y = ax + b' },
  { id: 'f-parallel', chapterId: 6, title: 'خط‌های موازی', tex: 'm_1 = m_2 \\;\\Rightarrow\\; \\text{دو خط موازی‌اند}', note: 'اگر عرض از مبدأ دو خط هم برابر باشد، هر دو معادله یک خط را توصیف می‌کنند.' },
  { id: 'f-rational', chapterId: 7, title: 'عبارت گویا', tex: '\\frac{P(x)}{Q(x)},\\qquad Q(x) \\neq 0' },
  { id: 'f-rem', chapterId: 7, title: 'رابطه تقسیم چندجمله‌ای‌ها', tex: 'P(x) = D(x)Q(x) + R(x),\\qquad \\deg R < \\deg D', note: 'اگر $R = 0$ باشد، مقسوم بر مقسوم‌علیه بخش‌پذیر است.' },
  { id: 'f-cone', chapterId: 8, title: 'حجم مخروط', tex: 'V = \\frac{1}{3}\\pi r^2 h' },
  { id: 'f-pyramid', chapterId: 8, title: 'حجم هرم', tex: 'V = \\frac{1}{3} S h', note: '$S$ مساحت قاعده و $h$ ارتفاع هرم است.' },
  { id: 'f-surface', chapterId: 8, title: 'سطح کل هرم منتظم', tex: 'S_{کل} = S_{قاعده} + S_{جانبی}', note: 'گسترده هرم منتظم: یک قاعده و چند وجه جانبی مثلثی.' },
  { id: 'f-sphere-v', chapterId: 8, title: 'حجم کره', tex: 'V = \\frac{4}{3}\\pi r^3' },
  { id: 'f-sphere-s', chapterId: 8, title: 'مساحت کره', tex: 'S = 4\\pi r^2' },
];
