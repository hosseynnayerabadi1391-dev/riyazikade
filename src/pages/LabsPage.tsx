import { Link } from 'react-router-dom';
import { LABS, getConcept } from '../data';
import { MathText } from '../lib/math';
import { PageHeader } from '../components/ui';

export default function LabsPage() {
  return (
    <div className="page">
      <PageHeader
        title="آزمایشگاه‌های تعاملی"
        subtitle="ریاضی را نه فقط بخوان، بلکه لمس کن! پارامترها را تغییر بده و نتیجه را زنده ببین."
        icon="🔬"
        color="#22d3ee"
      />
      <section className="section">
        <div className="labs-grid">
          {LABS.map((lab) => {
            const concept = getConcept(lab.conceptId);
            return (
              <article key={lab.key} className="lab-card">
                <div className="lab-card-icon">{lab.icon}</div>
                <h3>{lab.title}</h3>
                <p>
                  <MathText text={lab.description} />
                </p>
                <div className="lab-card-actions">
                  <Link to={`/lab/${lab.key}`} className="btn btn-primary btn-sm">
                    ورود به آزمایشگاه
                  </Link>
                  {concept && (
                    <Link to={`/concept/${concept.id}`} className="btn btn-ghost btn-sm">
                      درسنامه
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="panel">
        <h2>📱 واقعیت افزوده (AR)</h2>
        <p className="muted">
          آزمایشگاه سه‌بعدی حجم‌ها روی گوشی‌های اندروید سازگار با ARCore قابلیت واقعیت افزوده دارد: شکل را در اتاقت قرار بده، بچرخان و از نزدیک ببین. روی دستگاه‌هایی که AR پشتیبانی نمی‌کنند، همان شکل به‌صورت سه‌بعدی تعاملی نمایش داده می‌شود.
        </p>
        <Link to="/lab/solids" className="btn btn-primary">
          🧊 آزمایشگاه سه‌بعدی و AR
        </Link>
      </section>
    </div>
  );
}
