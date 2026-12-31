import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LABS, getConcept } from '../data';
import { markToday, markVisited } from '../lib/store';
import { LabRenderer, PageHeader } from '../components/ui';

export default function LabPage() {
  const { key } = useParams();
  const lab = LABS.find((l) => l.key === key);
  const concept = lab ? getConcept(lab.conceptId) : undefined;

  useEffect(() => {
    if (lab) {
      markVisited(`lab:${lab.key}`);
      markToday('lab');
    }
  }, [lab]);

  if (!lab) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2>آزمایشگاه پیدا نشد</h2>
          <Link to="/labs" className="btn btn-primary">
            همه آزمایشگاه‌ها
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/">داشبورد</Link>
        <span>/</span>
        <Link to="/labs">آزمایشگاه‌ها</Link>
        <span>/</span>
        <span>{lab.title}</span>
      </div>
      <PageHeader title={lab.title} subtitle={lab.description} icon={lab.icon} color="#22d3ee">
        {concept && (
          <Link to={`/concept/${concept.id}`} className="btn btn-ghost btn-sm">
            📘 درسنامه {concept.title}
          </Link>
        )}
      </PageHeader>
      <section className="panel lab-panel">
        <LabRenderer labKey={lab.key} conceptId={lab.conceptId} />
      </section>
      {concept && (
        <div className="next-cta">
          <div>
            <h3>حالا مفهوم را تثبیت کن</h3>
            <p>با تمرین تطبیقی، سؤال‌های این مفهوم از سطح صفر تا سمپاد را حل کن.</p>
          </div>
          <Link to={`/practice/${concept.id}`} className="btn btn-primary">
            🚀 شروع تمرین
          </Link>
        </div>
      )}
    </div>
  );
}
