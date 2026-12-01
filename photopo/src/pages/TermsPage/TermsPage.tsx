import LegalDocument from '@/components/LegalDocument';
import { TERMS_DOC } from '@/data/legal';

/** 서비스 이용약관 */
function TermsPage() {
  return <LegalDocument doc={TERMS_DOC} />;
}

export default TermsPage;
