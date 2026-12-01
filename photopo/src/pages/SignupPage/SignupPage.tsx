import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  UserRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Info,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { useAuth, authErrorMessage } from '@/store/AuthContext';
import './SignupPage.scss';

type AgreementKey = 'terms' | 'privacy';

const AGREEMENTS: { key: AgreementKey; label: string; to: string }[] = [
  { key: 'terms', label: '(필수) 서비스 이용약관', to: '/terms' },
  { key: 'privacy', label: '(필수) 개인정보 처리방침', to: '/privacy' },
];

/** 한 번에 하나씩 묻는 회원가입 단계 */
const STEPS = ['nickname', 'email', 'password', 'confirm', 'agreements'] as const;
type Step = (typeof STEPS)[number];

interface SignupDraft {
  step?: number;
  nickname?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: boolean;
  privacy?: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 영문과 숫자를 섞어 8자 이상
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/** 4 · 회원가입 */
function SignupPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();

  // 약관 페이지에 다녀와도 적어둔 내용과 단계가 그대로 남는다
  const restored = (useLocation().state ?? {}) as SignupDraft;

  const [step, setStep] = useState(restored.step ?? 0);
  const [direction, setDirection] = useState<'next' | 'back'>('next');
  const [nickname, setNickname] = useState(restored.nickname ?? '');
  const [email, setEmail] = useState(restored.email ?? '');
  const [password, setPassword] = useState(restored.password ?? '');
  const [confirm, setConfirm] = useState(restored.confirm ?? '');
  const [agreements, setAgreements] = useState<Record<AgreementKey, boolean>>({
    terms: restored.terms ?? false,
    privacy: restored.privacy ?? false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const current: Step = STEPS[step];

  // 단계가 바뀌면 그 단계의 입력칸으로 바로 이어서 적을 수 있게 한다
  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 280);
    return () => window.clearTimeout(timer);
  }, [step]);

  const allAgreed = agreements.terms && agreements.privacy;

  /** 지금 단계를 넘어갈 수 있는지 */
  const stepValid = (() => {
    switch (current) {
      case 'nickname':
        return nickname.trim().length >= 2;
      case 'email':
        return EMAIL_RE.test(email.trim());
      case 'password':
        return PASSWORD_RE.test(password);
      case 'confirm':
        return confirm.length > 0 && confirm === password;
      case 'agreements':
        return allAgreed;
    }
  })();

  /** 넘어갈 수 없을 때 알려줄 말 */
  const stepError = (() => {
    switch (current) {
      case 'nickname':
        return '닉네임은 두 글자 이상으로 지어주세요.';
      case 'email':
        return '이메일 주소 형식이 올바르지 않아요.';
      case 'password':
        return '영문과 숫자를 섞어 8자 이상으로 만들어 주세요.';
      case 'confirm':
        return '비밀번호가 서로 달라요.';
      case 'agreements':
        return '필수 약관에 동의해 주세요.';
    }
  })();

  const goBack = () => {
    setError('');
    if (step === 0) {
      navigate('/login');
      return;
    }
    setDirection('back');
    setStep((v) => v - 1);
  };

  const goNext = async () => {
    if (!stepValid) {
      setError(stepError);
      return;
    }
    setError('');
    if (step < STEPS.length - 1) {
      setDirection('next');
      setStep((v) => v + 1);
      return;
    }

    setBusy(true);
    try {
      await signUp({ name: nickname.trim(), email: email.trim(), password });
      navigate('/gallery', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      // 이미 쓰이는 이메일이면 이메일 단계로 되돌린다
      if ((e as { code?: string })?.code === 'auth/email-already-in-use') {
        setDirection('back');
        setStep(1);
      }
    } finally {
      setBusy(false);
    }
  };

  const openAgreement = (to: string) => {
    navigate(to, {
      state: { step, nickname, email, password, confirm, ...agreements },
    });
  };

  const toggleAll = () => {
    const next = !allAgreed;
    setAgreements({ terms: next, privacy: next });
  };

  const eyeButton = (
    <button
      type="button"
      className="signup-page__toggle-password"
      aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
      onClick={() => setShowPassword((v) => !v)}
    >
      {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
    </button>
  );

  const onEnter = (e: { key: string }) => {
    if (e.key === 'Enter') goNext();
  };

  return (
    <div className="signup-page">
      <div className="signup-page__blob signup-page__blob--yellow" />
      <div className="signup-page__blob signup-page__blob--pink" />

      <StatusBar />

      <div className="signup-page__top">
        <button
          type="button"
          className="signup-page__back"
          aria-label="뒤로 가기"
          onClick={goBack}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="signup-page__progress">
          <span
            className="signup-page__progress-fill"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <span className="signup-page__progress-count">
          {step + 1}/{STEPS.length}
        </span>
      </div>

      <div className="signup-page__body">
        <div key={step} className={`signup-page__step signup-page__step--${direction}`}>
          {current === 'nickname' && (
            <>
              <div className="signup-page__header">
                <h2 className="signup-page__title">어떻게 불러드릴까요?</h2>
                <p className="signup-page__subtitle">
                  포토포에서 쓸 닉네임을 알려주세요. 나중에 바꿀 수 있어요.
                </p>
              </div>
              <TextField
                ref={inputRef}
                label="닉네임"
                icon={<UserRound size={18} />}
                type="text"
                value={nickname}
                placeholder="두 글자 이상"
                onChange={(e) => setNickname(e.target.value)}
                onKeyDown={onEnter}
              />
            </>
          )}

          {current === 'email' && (
            <>
              <div className="signup-page__header">
                <h2 className="signup-page__title">
                  {nickname.trim()}님,
                  <br />
                  이메일 주소를 알려주세요
                </h2>
                <p className="signup-page__subtitle">
                  로그인할 때 쓰고, 비밀번호를 잊었을 때 찾는 데 써요.
                </p>
              </div>
              <TextField
                ref={inputRef}
                label="이메일"
                icon={<Mail size={18} />}
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                value={email}
                placeholder="이메일 주소를 입력해 주세요"
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={onEnter}
              />
            </>
          )}

          {current === 'password' && (
            <>
              <div className="signup-page__header">
                <h2 className="signup-page__title">
                  비밀번호를
                  <br />
                  만들어 주세요
                </h2>
                <p className="signup-page__subtitle">나만 아는 비밀번호로 계정을 지켜요.</p>
              </div>
              <TextField
                ref={inputRef}
                label="비밀번호"
                icon={<Lock size={18} />}
                type={showPassword ? 'text' : 'password'}
                value={password}
                placeholder="8자 이상 입력해 주세요"
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={onEnter}
                trailing={eyeButton}
              />
              <div
                className={`signup-page__password-hint${password && !PASSWORD_RE.test(password) ? ' signup-page__password-hint--warn' : ''}`}
              >
                <Info size={14} />
                <span>영문과 숫자를 섞어 8자 이상으로 만들어 주세요</span>
              </div>
            </>
          )}

          {current === 'confirm' && (
            <>
              <div className="signup-page__header">
                <h2 className="signup-page__title">
                  한 번 더
                  <br />
                  입력해 주세요
                </h2>
                <p className="signup-page__subtitle">잘못 눌린 곳이 없는지 확인하려고요.</p>
              </div>
              <TextField
                ref={inputRef}
                label="비밀번호 확인"
                icon={<Lock size={18} />}
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                placeholder="비밀번호를 다시 입력해 주세요"
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={onEnter}
                trailing={eyeButton}
              />
              {confirm.length > 0 && confirm === password && (
                <p className="signup-page__match">
                  <Check size={14} />
                  <span>비밀번호가 일치해요</span>
                </p>
              )}
            </>
          )}

          {current === 'agreements' && (
            <>
              <div className="signup-page__header">
                <h2 className="signup-page__title">
                  마지막으로
                  <br />
                  약관에 동의해 주세요
                </h2>
                <p className="signup-page__subtitle">
                  두 가지 모두 동의해야 포토포를 시작할 수 있어요.
                </p>
              </div>

              <div className="signup-page__agreements">
                <button
                  type="button"
                  className="signup-page__agreement-row"
                  onClick={toggleAll}
                >
                  <span
                    className={`signup-page__check${allAgreed ? ' signup-page__check--on' : ''}`}
                  >
                    <Check size={13} />
                  </span>
                  <span className="signup-page__agreement-label signup-page__agreement-label--all">
                    약관에 모두 동의합니다
                  </span>
                </button>

                <div className="signup-page__agreement-divider" />

                {AGREEMENTS.map(({ key, label, to }) => (
                  <div key={key} className="signup-page__agreement-row">
                    <button
                      type="button"
                      className={`signup-page__check${agreements[key] ? ' signup-page__check--on' : ''}`}
                      aria-label={`${label} ${agreements[key] ? '동의 해제' : '동의'}`}
                      onClick={() =>
                        setAgreements((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                    >
                      <Check size={13} />
                    </button>
                    <span className="signup-page__agreement-label">{label}</span>
                    <button
                      type="button"
                      className="signup-page__agreement-view"
                      aria-label={`${label} 보기`}
                      onClick={() => openAgreement(to)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {error && (
            <p className="signup-page__error">
              <CircleAlert size={14} />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>

      <div className="signup-page__footer">
        <PrimaryButton disabled={!stepValid || busy} onClick={goNext}>
          {busy ? '만드는 중…' : current === 'agreements' ? '포토포 시작하기' : '다음'}
        </PrimaryButton>

        {step === 0 && (
          <div className="signup-page__login-row">
            <span className="signup-page__login-guide">이미 계정이 있으신가요?</span>
            <button
              type="button"
              className="signup-page__login-link"
              onClick={() => navigate('/login')}
            >
              로그인
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default SignupPage;
