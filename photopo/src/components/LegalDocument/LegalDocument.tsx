import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import type { LegalDoc } from '@/data/legal';
import './LegalDocument.scss';

/** 약관·방침 문서를 읽기 좋게 보여주는 공용 화면 */
function LegalDocument({ doc }: { doc: LegalDoc }) {
  const navigate = useNavigate();

  return (
    <div className="legal-page">
      <StatusBar />

      <div className="legal-page__top-bar">
        <button
          type="button"
          className="legal-page__back"
          aria-label="뒤로 가기"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="legal-page__top-title">{doc.title}</h1>
        <span className="legal-page__top-right" />
      </div>

      <div className="legal-page__content">
        <p className="legal-page__subtitle">{doc.subtitle}</p>

        {doc.sections.map((section) => (
          <section key={section.title} className="legal-page__section">
            <h2 className="legal-page__section-title">{section.title}</h2>
            {section.paragraphs?.map((paragraph, i) => (
              <p key={i} className="legal-page__paragraph">
                {paragraph}
              </p>
            ))}
            {section.items && (
              <ol className="legal-page__list">
                {section.items.map((item, i) => (
                  <li key={i} className="legal-page__item">
                    <span className="legal-page__item-number">{i + 1}</span>
                    <span className="legal-page__item-text">{item}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export default LegalDocument;
