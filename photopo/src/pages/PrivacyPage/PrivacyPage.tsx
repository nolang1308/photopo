import LegalDocument from '@/components/LegalDocument';
import { PRIVACY_DOC } from '@/data/legal';

/** 개인정보처리방침 */
function PrivacyPage() {
  return <LegalDocument doc={PRIVACY_DOC} />;
}

export default PrivacyPage;
