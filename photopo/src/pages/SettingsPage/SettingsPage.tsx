import { Fragment, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  UserRound,
  Mail,
  Lock,
  Stamp as StampIcon,
  Scissors,
  LogOut,
  Archive,
  Upload,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import Toggle from '@/components/Toggle';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useAuth, authErrorMessage } from '@/store/AuthContext';
import {
  exportBackup,
  lastBackupAt,
  readBackup,
  restoreBackup,
  type BackupSummary,
} from '@/utils/backup';
import { formatKoreanDate } from '@/utils/formatDate';
import './SettingsPage.scss';

type RowConfig =
  | { kind: 'link'; key: string; label: string; tint: string; Icon: LucideIcon; value?: string; to?: string }
  // 누를 수 없는 정보 표시 전용 행 (화살표 없음)
  | { kind: 'info'; key: string; label: string; tint: string; Icon: LucideIcon }
  | { kind: 'toggle'; key: string; label: string; tint: string; Icon: LucideIcon; initial: boolean };

const GROUPS: { title: string; rows: RowConfig[] }[] = [
  {
    title: '계정',
    rows: [
      { kind: 'link', key: 'account', label: '계정 정보', tint: 'pink', Icon: UserRound, to: '/settings/account' },
      { kind: 'info', key: 'email', label: '이메일', tint: 'sky', Icon: Mail },
      { kind: 'link', key: 'password', label: '비밀번호 변경', tint: 'yellow', Icon: Lock },
    ],
  },
  {
    title: '우표 만들기',
    rows: [
      { kind: 'link', key: 'shape', label: '기본 우표 모양', tint: 'pink', Icon: StampIcon, value: '세로형', to: '/settings/stamp' },
      { kind: 'toggle', key: 'autocrop', label: '촬영 후 자동으로 자르기', tint: 'sky', Icon: Scissors, initial: true },
    ],
  },
];

/** 설정 */
function SettingsPage() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [notice, setNotice] = useState('');
  const [showPasswordSheet, setShowPasswordSheet] = useState(false);

  // 백업 만들기 · 불러오기
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupAt, setBackupAt] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [pending, setPending] = useState<{
    backup: Awaited<ReturnType<typeof readBackup>>;
    summary: BackupSummary;
  } | null>(null);

  useEffect(() => {
    lastBackupAt().then(setBackupAt);
  }, []);

  const handleExport = async () => {
    setNotice('');
    setBackupBusy(true);
    try {
      const summary = await exportBackup();
      setBackupAt(summary.createdAt);
      setNotice(`우표 ${summary.stamps}장, 앨범 ${summary.albums}개, 일기 ${summary.diaries}편을 담았어요.`);
    } catch {
      setNotice('백업 파일을 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handlePickBackup = async (file: File | undefined) => {
    if (!file) return;
    setNotice('');
    try {
      const backup = await readBackup(file);
      setPending({
        backup,
        summary: {
          stamps: backup.manifest.stamps.length,
          albums: backup.manifest.albums?.length ?? 0,
          diaries: backup.manifest.diaries?.length ?? 0,
          createdAt: backup.manifest.createdAt,
        },
      });
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '백업 파일을 열지 못했어요.');
    }
  };

  const handleRestore = async (mode: 'merge' | 'replace') => {
    if (!pending) return;
    setBackupBusy(true);
    try {
      await restoreBackup(pending.backup, mode);
      // 되살린 내용을 화면에 반영하려면 앱을 다시 읽어야 한다
      window.location.reload();
    } catch {
      setNotice('되살리지 못했어요. 파일을 다시 확인해 주세요.');
      setBackupBusy(false);
      setPending(null);
    }
  };
  const [toggles, setToggles] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of GROUPS) {
      for (const row of group.rows) {
        if (row.kind === 'toggle') initial[row.key] = row.initial;
      }
    }
    return initial;
  });

  const rowValue = (key: string, fallback?: string) => {
    if (key === 'account') return profile?.name;
    if (key === 'email') return profile?.email;
    return fallback;
  };

  const handleRow = (key: string, to?: string) => {
    if (to) {
      navigate(to);
      return;
    }
    if (key === 'password') {
      if (!profile?.email) {
        setNotice('로그인 후에 비밀번호를 바꿀 수 있어요.');
        return;
      }
      setNotice('');
      setShowPasswordSheet(true);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="settings-page">
      <StatusBar />

      <div className="settings-page__top-bar">
        <button
          type="button"
          className="settings-page__back"
          aria-label="뒤로 가기"
          onClick={() => navigate('/profile')}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="settings-page__title">설정</h1>
      </div>

      <div className="settings-page__content">
        {GROUPS.map(({ title, rows }) => (
          <section key={title} className="settings-page__group">
            <span className="settings-page__group-title">{title}</span>
            <div className="settings-page__card">
              {rows.map((row, i) => (
                <Fragment key={row.key}>
                  {i > 0 && (
                    <div className="settings-page__divider-wrap">
                      <span className="settings-page__divider" />
                    </div>
                  )}
                  {row.kind === 'link' ? (
                    <button
                      type="button"
                      className="settings-page__row"
                      onClick={() => handleRow(row.key, row.to)}
                    >
                      <span className={`settings-page__icon-chip settings-page__icon-chip--${row.tint}`}>
                        <row.Icon size={16} />
                      </span>
                      <span className="settings-page__row-label">{row.label}</span>
                      {rowValue(row.key, row.value) && (
                        <span className="settings-page__row-value">
                          {rowValue(row.key, row.value)}
                        </span>
                      )}
                      <ChevronRight size={17} className="settings-page__chevron" />
                    </button>
                  ) : row.kind === 'info' ? (
                    <div className="settings-page__row">
                      <span className={`settings-page__icon-chip settings-page__icon-chip--${row.tint}`}>
                        <row.Icon size={16} />
                      </span>
                      <span className="settings-page__row-label">{row.label}</span>
                      {rowValue(row.key) && (
                        <span className="settings-page__row-value">{rowValue(row.key)}</span>
                      )}
                    </div>
                  ) : (
                    <div className="settings-page__row">
                      <span className={`settings-page__icon-chip settings-page__icon-chip--${row.tint}`}>
                        <row.Icon size={16} />
                      </span>
                      <span className="settings-page__row-label">{row.label}</span>
                      <Toggle
                        on={toggles[row.key]}
                        onChange={(next) => setToggles((prev) => ({ ...prev, [row.key]: next }))}
                        label={row.label}
                      />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
          </section>
        ))}

        <section className="settings-page__group">
          <span className="settings-page__group-title">백업</span>
          <div className="settings-page__card">
            <button
              type="button"
              className="settings-page__row"
              disabled={backupBusy}
              onClick={handleExport}
            >
              <span className="settings-page__icon-chip settings-page__icon-chip--pink">
                <Archive size={16} />
              </span>
              <span className="settings-page__row-label">백업 파일 만들기</span>
              <span className="settings-page__row-value">
                {backupAt ? `${formatKoreanDate(new Date(backupAt))}` : '아직 없음'}
              </span>
              <ChevronRight size={17} className="settings-page__chevron" />
            </button>

            <div className="settings-page__divider-wrap">
              <span className="settings-page__divider" />
            </div>

            <button
              type="button"
              className="settings-page__row"
              disabled={backupBusy}
              onClick={() => fileRef.current?.click()}
            >
              <span className="settings-page__icon-chip settings-page__icon-chip--sky">
                <Upload size={16} />
              </span>
              <span className="settings-page__row-label">백업 파일 불러오기</span>
              <ChevronRight size={17} className="settings-page__chevron" />
            </button>
          </div>
          <p className="settings-page__group-help">
            우표와 일기는 이 기기에만 있어요. 앱을 지우면 함께 사라지니 가끔 백업 파일을
            만들어 사진 앱이나 파일 앱에 보관해 주세요.
          </p>
        </section>

        <input
          ref={fileRef}
          className="settings-page__file"
          type="file"
          accept=".zip,application/zip"
          onChange={(e) => {
            handlePickBackup(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {notice && <p className="settings-page__notice">{notice}</p>}

        <button type="button" className="settings-page__logout" onClick={handleLogout}>
          <LogOut size={16} />
          <span>로그아웃</span>
        </button>

        <div className="settings-page__legal">
          <button type="button" onClick={() => navigate('/terms')}>
            서비스 이용약관
          </button>
          <span className="settings-page__footer-dot">·</span>
          <button type="button" onClick={() => navigate('/privacy')}>
            개인정보처리방침
          </button>
        </div>

        <div className="settings-page__footer">
          <span className="settings-page__help">도움말과 문의</span>
          <span className="settings-page__footer-dot">·</span>
          <span className="settings-page__version">포토포 버전 1.0.2</span>
        </div>
      </div>

      {pending && (
        <div className="settings-page__dialog">
          <div className="settings-page__dialog-dim" onClick={() => setPending(null)} />
          <div className="settings-page__dialog-panel" role="dialog" aria-label="백업 되살리기">
            <span className="settings-page__dialog-icon">
              <Upload size={26} />
            </span>
            <p className="settings-page__dialog-title">이 백업을 되살릴까요?</p>
            <p className="settings-page__dialog-desc">
              {formatKoreanDate(new Date(pending.summary.createdAt))}에 만든 백업이에요.
              <br />
              우표 {pending.summary.stamps}장 · 앨범 {pending.summary.albums}개 · 일기{' '}
              {pending.summary.diaries}편
            </p>
            <div className="settings-page__dialog-buttons">
              <button
                type="button"
                className="settings-page__dialog-primary"
                disabled={backupBusy}
                onClick={() => handleRestore('merge')}
              >
                지금 것과 합치기
              </button>
              <button
                type="button"
                className="settings-page__dialog-danger"
                disabled={backupBusy}
                onClick={() => handleRestore('replace')}
              >
                <TriangleAlert size={15} />
                <span>모두 지우고 되살리기</span>
              </button>
              <button
                type="button"
                className="settings-page__dialog-cancel"
                onClick={() => setPending(null)}
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {showPasswordSheet && (
        <PasswordSheet
          onClosed={() => setShowPasswordSheet(false)}
          onDone={() => setNotice('비밀번호를 바꿨어요.')}
        />
      )}
    </div>
  );
}

/** 앱 안에서 비밀번호를 바꾸는 바텀시트 */
function PasswordSheet({
  onClosed,
  onDone,
}: {
  onClosed: () => void;
  onDone: () => void;
}) {
  const { changePassword } = useAuth();
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // 회원가입과 같은 규칙: 영문과 숫자를 섞어 8자 이상
  const nextValid = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(next);
  const canSubmit = current.length > 0 && nextValid && next === confirm && !busy;

  const handleSubmit = async () => {
    setError('');
    if (!nextValid) {
      setError('새 비밀번호는 영문과 숫자를 섞어 8자 이상으로 만들어 주세요.');
      return;
    }
    if (next !== confirm) {
      setError('새 비밀번호가 서로 달라요.');
      return;
    }
    if (next === current) {
      setError('지금 쓰는 비밀번호와 달라야 해요.');
      return;
    }
    setBusy(true);
    try {
      await changePassword(current, next);
      onDone();
      requestClose();
    } catch (e) {
      const code = (e as { code?: string })?.code ?? '';
      setError(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password'
          ? '현재 비밀번호가 맞지 않아요.'
          : authErrorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} password-sheet__panel`}
        role="dialog"
        aria-label="비밀번호 변경"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
          <h2 className="password-sheet__title">비밀번호 변경</h2>
        </div>

        <label className="password-sheet__field">
          <span className="password-sheet__label">현재 비밀번호</span>
          <input
            className="password-sheet__input"
            type="password"
            value={current}
            placeholder="지금 쓰는 비밀번호"
            onChange={(e) => setCurrent(e.target.value)}
          />
        </label>

        <label className="password-sheet__field">
          <span className="password-sheet__label">새 비밀번호</span>
          <input
            className="password-sheet__input"
            type="password"
            value={next}
            placeholder="영문과 숫자를 섞어 8자 이상"
            onChange={(e) => setNext(e.target.value)}
          />
        </label>

        <label className="password-sheet__field">
          <span className="password-sheet__label">새 비밀번호 확인</span>
          <input
            className="password-sheet__input"
            type="password"
            value={confirm}
            placeholder="한 번 더 입력해 주세요"
            onChange={(e) => setConfirm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canSubmit) handleSubmit();
            }}
          />
        </label>

        {error && <p className="password-sheet__error">{error}</p>}

        <button
          type="button"
          className="password-sheet__submit"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {busy ? '바꾸는 중…' : '비밀번호 바꾸기'}
        </button>
      </div>
    </div>
  );
}

export default SettingsPage;
