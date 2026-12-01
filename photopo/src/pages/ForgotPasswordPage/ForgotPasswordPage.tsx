import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, CircleAlert, MailCheck } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import BackBar from '@/components/BackBar';
import PrimaryButton from '@/components/PrimaryButton';
import TextField from '@/components/TextField';
import { useAuth, authErrorMessage } from '@/store/AuthContext';
import './ForgotPasswordPage.scss';

/** 비밀번호 찾기 (재설정 메일 보내기) */
function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { sendReset } = useAuth();
  // 로그인 화면에서 적던 이메일을 이어받는다
  const passed = (useLocation().state ?? {}) as { email?: string };

  const [email, setEmail] = useState(passed.email ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSend = async () => {
    setError('');
    if (!emailValid) {
      setError('이메일 주소 형식이 올바르지 않아요.');
      return;
    }
    setBusy(true);
    try {
      await sendReset(email.trim());
      setSentTo(email.trim());
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="forgot-page">
      <div className="forgot-page__blob forgot-page__blob--pink" />
      <div className="forgot-page__blob forgot-page__blob--sky" />

      <StatusBar />
      <BackBar to="/login" />

      <div className="forgot-page__body">
        {sentTo ? (
          <div className="forgot-page__done">
            <span className="forgot-page__done-icon">
              <MailCheck size={30} />
            </span>
            <h2 className="forgot-page__title">메일을 보냈어요</h2>
            <p className="forgot-page__subtitle">
              <strong>{sentTo}</strong>
              <br />
              위 주소로 비밀번호를 새로 정하는 링크를 보냈어요.
              <br />
              메일이 보이지 않으면 스팸함도 확인해 주세요.
            </p>
            <div className="forgot-page__done-actions">
              <PrimaryButton onClick={() => navigate('/login')}>
                로그인으로 돌아가기
              </PrimaryButton>
              <button
                type="button"
                className="forgot-page__resend"
                disabled={busy}
                onClick={handleSend}
              >
                메일을 못 받았어요, 다시 보내기
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="forgot-page__header">
              <span className="forgot-page__header-icon">
                <Mail size={26} />
              </span>
              <h2 className="forgot-page__title">비밀번호를 잊으셨나요</h2>
              <p className="forgot-page__subtitle">
                가입할 때 쓴 이메일 주소를 알려주시면
                <br />
                비밀번호를 새로 정하는 링크를 보내드릴게요.
              </p>
            </div>

            <div className="forgot-page__form">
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSend();
                }}
              />

              {error && (
                <p className="forgot-page__error">
                  <CircleAlert size={14} />
                  <span>{error}</span>
                </p>
              )}
            </div>

            <PrimaryButton disabled={!emailValid || busy} onClick={handleSend}>
              {busy ? '보내는 중…' : '재설정 메일 보내기'}
            </PrimaryButton>

            <p className="forgot-page__hint">
              계정 보안을 위해 비밀번호는 본인 확인을 거친 뒤에만 바꿀 수 있어요.
              로그인 상태라면 설정에서 바로 바꿀 수 있습니다.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
