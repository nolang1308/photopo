import { useNavigate } from 'react-router-dom';
import { ChevronLeft, UserRound, Mail, AtSign, CalendarDays } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useAuth } from '@/store/AuthContext';
import './AccountInfoPage.scss';

/** 가입일: 2026년 8월 29일 */
function formatJoinedAt(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 계정 정보 */
function AccountInfoPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const joinedAt = formatJoinedAt(user?.metadata?.creationTime);

  const rows = [
    { key: 'name', label: '이름', tint: 'pink', Icon: UserRound, value: profile?.name },
    { key: 'handle', label: '아이디', tint: 'sky', Icon: AtSign, value: profile ? `@${profile.handle}` : undefined },
    { key: 'email', label: '이메일', tint: 'yellow', Icon: Mail, value: profile?.email },
    { key: 'joined', label: '가입일', tint: 'pink', Icon: CalendarDays, value: joinedAt },
  ].filter((row) => row.value);

  return (
    <div className="account-info-page">
      <StatusBar />

      <div className="account-info-page__top-bar">
        <button
          type="button"
          className="account-info-page__back"
          aria-label="뒤로 가기"
          onClick={() => navigate('/settings')}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="account-info-page__title">계정 정보</h1>
      </div>

      <div className="account-info-page__content">
        <div className="account-info-page__hero">
          {profile?.avatarUrl ? (
            <img className="account-info-page__avatar" src={profile.avatarUrl} alt="프로필 사진" />
          ) : (
            <span className="account-info-page__avatar account-info-page__avatar--empty">
              {profile?.name?.charAt(0) ?? '포'}
            </span>
          )}
          <span className="account-info-page__hero-name">{profile?.name ?? '포토포 사용자'}</span>
          {profile?.handle && (
            <span className="account-info-page__hero-handle">@{profile.handle}</span>
          )}
        </div>

        <div className="account-info-page__card">
          {rows.map((row, i) => (
            <div key={row.key} className="account-info-page__row-wrap">
              {i > 0 && (
                <div className="account-info-page__divider-wrap">
                  <span className="account-info-page__divider" />
                </div>
              )}
              <div className="account-info-page__row">
                <span
                  className={`account-info-page__icon-chip account-info-page__icon-chip--${row.tint}`}
                >
                  <row.Icon size={16} />
                </span>
                <span className="account-info-page__row-label">{row.label}</span>
                <span className="account-info-page__row-value">{row.value}</span>
              </div>
            </div>
          ))}
        </div>

        <p className="account-info-page__hint">
          이름과 프로필 사진은 프로필 화면에서 바꿀 수 있어요.
        </p>
      </div>
    </div>
  );
}

export default AccountInfoPage;
