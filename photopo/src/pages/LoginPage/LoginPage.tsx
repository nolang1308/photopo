import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, MessageCircle, Apple, Globe, CircleAlert } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import BackBar from '@/components/BackBar';
import StampPhoto from '@/components/StampPhoto';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { useAuth, authErrorMessage } from '@/store/AuthContext';
import './LoginPage.scss';

const HEADER_STAMP_IMAGE =
  'https://images.unsplash.com/photo-1525375238555-1b7aaf1d9add?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDcxNzh8&ixlib=rb-4.1.0&q=80&w=1080';

/** 3 · 로그인 */
function LoginPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canSubmit = emailValid && password.length >= 6 && !busy;

  const handleLogin = async () => {
    setError('');
    if (!emailValid) {
      setError('이메일 주소 형식이 올바르지 않아요.');
      return;
    }
    if (password.length < 6) {
      setError('비밀번호는 6자 이상이어야 해요.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate('/gallery', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-page__blob login-page__blob--pink" />
      <div className="login-page__blob login-page__blob--sky" />

      <StatusBar />
      <BackBar to="/onboarding" />

      <div className="login-page__body">
        <div className="login-page__header">
          <StampPhoto
            width={100}
            height={120}
            teethX={3}
            teethY={4}
            toothRadius={8.4}
            rotation={-4}
            src={HEADER_STAMP_IMAGE}
            alt="헤더 우표"
          />
          <h2 className="login-page__title">다시 만나서 반가워요</h2>
          <p className="login-page__subtitle">포토포에 모아둔 순간들이 기다리고 있어요</p>
        </div>

        <div className="login-page__form">
          <TextField
            label="이메일"
            icon={<Mail size={18} />}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            value={email}
            placeholder="이메일 주소를 입력해 주세요"
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="비밀번호"
            icon={<Lock size={18} />}
            type={showPassword ? 'text' : 'password'}
            value={password}
            placeholder="비밀번호를 입력해 주세요"
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleLogin();
            }}
            trailing={
              <button
                type="button"
                className="login-page__toggle-password"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            }
          />
          {error && (
            <p className="login-page__message login-page__message--error">
              <CircleAlert size={14} />
              <span>{error}</span>
            </p>
          )}
          <div className="login-page__forgot-row">
            <button
              type="button"
              className="login-page__forgot"
              onClick={() =>
                navigate('/forgot-password', { state: { email: email.trim() } })
              }
            >
              비밀번호를 잊으셨나요?
            </button>
          </div>
        </div>

        <PrimaryButton disabled={!canSubmit} onClick={handleLogin}>
          {busy ? '로그인 중…' : '로그인'}
        </PrimaryButton>

        <div className="login-page__divider">
          <span className="login-page__divider-line" />
          <span className="login-page__divider-text">간편 로그인</span>
          <span className="login-page__divider-line" />
        </div>

        <div className="login-page__social">
          <button type="button" className="login-page__social-button login-page__social-button--kakao">
            <MessageCircle size={19} />
            카카오
          </button>
          <button type="button" className="login-page__social-button login-page__social-button--apple">
            <Apple size={19} />
            애플
          </button>
          <button type="button" className="login-page__social-button login-page__social-button--google">
            <Globe size={19} />
            구글
          </button>
        </div>

        <div className="login-page__spacer" />

        <div className="login-page__signup-row">
          <span className="login-page__signup-guide">아직 포토포 계정이 없으신가요?</span>
          <button
            type="button"
            className="login-page__signup-link"
            onClick={() => navigate('/signup')}
          >
            회원가입
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
