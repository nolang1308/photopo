import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import './BackBar.scss';

interface BackBarProps {
  /** 지정하면 해당 경로로, 없으면 히스토리 뒤로 이동 */
  to?: string;
}

/** 뒤로 가기 줄 (로그인·회원가입 상단 공용) */
function BackBar({ to }: BackBarProps) {
  const navigate = useNavigate();

  return (
    <div className="back-bar">
      <button
        type="button"
        className="back-bar__button"
        aria-label="뒤로 가기"
        onClick={() => (to ? navigate(to) : navigate(-1))}
      >
        <ChevronLeft size={20} />
      </button>
    </div>
  );
}

export default BackBar;
