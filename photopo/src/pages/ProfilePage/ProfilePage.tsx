import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Pencil, Share2, Award, Medal, Flame, UserRound, Camera } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useAuth } from '@/store/AuthContext';
import { useStamps } from '@/store/StampContext';
import { useAlbums } from '@/store/AlbumContext';
import { dayKey } from '@/utils/formatDate';
import { shareText } from '@/utils/shareText';
import './ProfilePage.scss';

/** 이번 달 목표 우표 수 */
const MONTHLY_GOAL = 30;

/** 오늘(또는 어제)부터 하루도 빠지지 않고 이어진 날수 */
function streakDays(dates: Set<string>): number {
  const cursor = new Date();
  if (!dates.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dates.has(dayKey(cursor))) return 0;
  }
  let count = 0;
  while (dates.has(dayKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

/** 프로필 */
function ProfilePage() {
  const navigate = useNavigate();
  const { profile, ready } = useAuth();
  const { stamps } = useStamps();
  const { albums } = useAlbums();

  const [showEdit, setShowEdit] = useState(false);
  const [shareNotice, setShareNotice] = useState('');

  const recentStamps = useMemo(
    () => [...stamps].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3),
    [stamps],
  );

  const streak = useMemo(
    () => streakDays(new Set(stamps.map((s) => s.createdAt.slice(0, 10)))),
    [stamps],
  );

  const monthPrefix = dayKey(new Date()).slice(0, 7);
  const monthCount = stamps.filter((s) => s.createdAt.slice(0, 7) === monthPrefix).length;
  const monthRatio = Math.min(1, monthCount / MONTHLY_GOAL);
  const remaining = Math.max(0, MONTHLY_GOAL - monthCount);

  const badges = [
    { tint: 'pink', label: '첫 우표', Icon: Award, earned: stamps.length >= 1 },
    { tint: 'sky', label: '100장 돌파', Icon: Medal, earned: stamps.length >= 100 },
    { tint: 'yellow', label: '30일 연속', Icon: Flame, earned: streak >= 30 },
  ] as const;

  const handleShare = async () => {
    if (!profile) return;
    const ok = await shareText(
      '포토포',
      `${profile.name}님의 포토포\n@${profile.handle} · 모은 우표 ${stamps.length}장`,
    );
    setShareNotice(ok ? '' : '공유를 지원하지 않는 환경이라 내용을 복사했어요.');
    if (!ok) window.setTimeout(() => setShareNotice(''), 2400);
  };

  // 로그인하지 않았다면 프로필을 보여줄 수 없다
  if (ready && !profile) {
    return (
      <div className="profile-page">
        <StatusBar />
        <div className="profile-page__signed-out">
          <span className="profile-page__signed-out-icon">
            <UserRound size={28} />
          </span>
          <p className="profile-page__signed-out-title">로그인이 필요해요</p>
          <p className="profile-page__signed-out-sub">
            포토포 계정으로 로그인하면 프로필을 볼 수 있어요
          </p>
          <button
            type="button"
            className="profile-page__signed-out-button"
            onClick={() => navigate('/login')}
          >
            로그인하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-page__scroll">
        <StatusBar />
        <div className="profile-page__content">
          <div className="profile-page__header">
            <h1 className="profile-page__title">프로필</h1>
            <button
              type="button"
              className="profile-page__settings"
              aria-label="설정"
              onClick={() => navigate('/settings')}
            >
              <Settings size={19} />
            </button>
          </div>

          <div className="profile-page__panel">
            <div className="profile-page__identity">
              {profile?.avatarUrl ? (
                <img
                  className="profile-page__avatar"
                  src={profile.avatarUrl}
                  alt="프로필 사진"
                />
              ) : (
                <span className="profile-page__avatar profile-page__avatar--empty">
                  <UserRound size={26} />
                </span>
              )}
              <div className="profile-page__identity-text">
                <span className="profile-page__name">{profile?.name}</span>
                <span className="profile-page__handle">@{profile?.handle}</span>
                <span className="profile-page__bio">
                  {profile?.bio || '소개를 적어 나를 표현해 보세요'}
                </span>
              </div>
            </div>
            <div className="profile-page__panel-actions">
              <button
                type="button"
                className="profile-page__edit"
                onClick={() => setShowEdit(true)}
              >
                <Pencil size={15} />
                <span>프로필 편집</span>
              </button>
              <button
                type="button"
                className="profile-page__share"
                aria-label="프로필 공유"
                onClick={handleShare}
              >
                <Share2 size={17} />
              </button>
            </div>
            {shareNotice && <p className="profile-page__notice">{shareNotice}</p>}
          </div>

          <div className="profile-page__stats">
            <div className="profile-page__stat">
              <span className="profile-page__stat-value profile-page__stat-value--pink">
                {stamps.length}
              </span>
              <span className="profile-page__stat-label">모은 우표</span>
            </div>
            <div className="profile-page__stat">
              <span className="profile-page__stat-value profile-page__stat-value--sky">
                {albums.length}
              </span>
              <span className="profile-page__stat-label">앨범</span>
            </div>
            <div className="profile-page__stat">
              <span className="profile-page__stat-value profile-page__stat-value--yellow">
                {streak}일
              </span>
              <span className="profile-page__stat-label">연속 기록</span>
            </div>
          </div>

          <div className="profile-page__progress">
            <div className="profile-page__progress-header">
              <span className="profile-page__progress-title">이달의 우표 수집</span>
              <span className="profile-page__progress-count">
                {monthCount} / {MONTHLY_GOAL}
              </span>
            </div>
            <div className="profile-page__track">
              <span
                className="profile-page__track-fill"
                style={{ width: `${monthRatio * 100}%` }}
              />
            </div>
            <p className="profile-page__progress-caption">
              {remaining > 0
                ? `${remaining}장 더 모으면 이달의 수집가 배지를 받아요`
                : '이달의 수집가 배지를 받았어요'}
            </p>
          </div>

          <div className="profile-page__recent">
            <div className="profile-page__recent-header">
              <span className="profile-page__recent-title">최근 모은 우표</span>
              <button
                type="button"
                className="profile-page__see-all"
                onClick={() => navigate('/gallery')}
              >
                전체 보기
              </button>
            </div>
            {recentStamps.length > 0 ? (
              <div className="profile-page__recent-row">
                {recentStamps.map((stamp) => {
                  const date = new Date(stamp.createdAt);
                  const caption = `${`${date.getMonth() + 1}`.padStart(2, '0')}.${`${date.getDate()}`.padStart(2, '0')}`;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      className="profile-page__recent-stamp"
                      onClick={() =>
                        navigate(`/stamps/${stamp.id}`, { state: { from: '/profile' } })
                      }
                    >
                      <img
                        className="profile-page__recent-img"
                        src={stamp.imageUrl}
                        alt="우표"
                      />
                      <span>{caption}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="profile-page__recent-empty">
                아직 모은 우표가 없어요. 카메라로 첫 우표를 만들어 보세요.
              </p>
            )}
          </div>

          <div className="profile-page__badges">
            {badges.map(({ tint, label, Icon, earned }) => (
              <span
                key={label}
                className={`profile-page__badge profile-page__badge--${tint}${earned ? '' : ' profile-page__badge--locked'}`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {showEdit && <ProfileEditSheet onClosed={() => setShowEdit(false)} />}
    </div>
  );
}

/** 프로필 편집 바텀시트 */
function ProfileEditSheet({ onClosed }: { onClosed: () => void }) {
  const { profile, updateName, updateLocalProfile, updateAvatar } = useAuth();
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile?.name ?? '');
  const [handle, setHandle] = useState(profile?.handle ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [preview, setPreview] = useState(profile?.avatarUrl);
  const [pickedAvatar, setPickedAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pickAvatar = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      setPickedAvatar(result);
      setPreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      if (name.trim() && name.trim() !== profile?.name) await updateName(name.trim());
      await updateLocalProfile({
        handle: handle.trim().replace(/^@/, '') || profile?.handle || '',
        bio: bio.trim(),
      });
      if (pickedAvatar) await updateAvatar(pickedAvatar);
      requestClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} profile-edit__panel`}
        role="dialog"
        aria-label="프로필 편집"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
          <h2 className="profile-edit__title">프로필 편집</h2>
        </div>

        <button
          type="button"
          className="profile-edit__avatar-button"
          onClick={() => fileRef.current?.click()}
        >
          {preview ? (
            <img className="profile-edit__avatar" src={preview} alt="프로필 사진" />
          ) : (
            <span className="profile-edit__avatar profile-edit__avatar--empty">
              <UserRound size={26} />
            </span>
          )}
          <span className="profile-edit__avatar-badge">
            <Camera size={13} />
          </span>
        </button>
        <input
          ref={fileRef}
          className="profile-edit__file"
          type="file"
          accept="image/*"
          onChange={(e) => pickAvatar(e.target.files?.[0])}
        />

        <label className="profile-edit__field">
          <span className="profile-edit__label">이름</span>
          <input
            className="profile-edit__input"
            type="text"
            value={name}
            placeholder="이름"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="profile-edit__field">
          <span className="profile-edit__label">핸들</span>
          <input
            className="profile-edit__input"
            type="text"
            value={handle}
            autoCapitalize="none"
            placeholder="jiwoo.stamp"
            onChange={(e) => setHandle(e.target.value)}
          />
        </label>

        <label className="profile-edit__field">
          <span className="profile-edit__label">소개</span>
          <textarea
            className="profile-edit__textarea"
            value={bio}
            maxLength={60}
            placeholder="어떤 순간을 모으고 있나요"
            onChange={(e) => setBio(e.target.value)}
          />
        </label>

        <button
          type="button"
          className="profile-edit__save"
          disabled={busy}
          onClick={handleSave}
        >
          {busy ? '저장 중…' : '저장하기'}
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;
