import { Link, useParams } from 'react-router-dom';
import { getChapter } from '../data';
import { faNumber } from '../lib/grade';
import { ConceptCard, PageHeader } from '../components/ui';

export default function ChapterPage() {
  const { id } = useParams();
  const chapter = getChapter(Number(id));

  if (!chapter) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2>فصل پیدا نشد</h2>
          <p>فصل مورد نظر وجود ندارد.</p>
          <Link to="/" className="btn btn-primary">
            بازگشت به داشبورد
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
        <span>فصل {faNumber(chapter.id)}</span>
      </div>
      <PageHeader
        title={chapter.title}
        subtitle={`فصل ${faNumber(chapter.id)} • ${chapter.subtitle}`}
        icon={chapter.icon}
        color={chapter.color}
      >
        <Link to="/" className="btn btn-ghost btn-sm">
          همه فصل‌ها
        </Link>
      </PageHeader>

      <section className="section">
        <div className="concept-grid">
          {chapter.concepts.map((concept) => (
            <ConceptCard key={concept.id} concept={concept} color={chapter.color} />
          ))}
        </div>
      </section>
    </div>
  );
}
