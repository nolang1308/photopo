import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import './TextField.scss';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** 입력칸 왼쪽 아이콘 */
  icon: ReactNode;
  /** 입력칸 오른쪽 요소 (예: 비밀번호 보기) */
  trailing?: ReactNode;
  /** 입력칸 높이 (로그인 54 / 회원가입 52) */
  boxHeight?: number;
}

/** 라벨 + 아이콘 입력칸 공용 폼 필드 */
const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, icon, trailing, boxHeight = 54, ...inputProps },
  ref,
) {
  return (
    <label className="text-field">
      <span className="text-field__label">{label}</span>
      <span className="text-field__box" style={{ height: boxHeight }}>
        <span className="text-field__icon">{icon}</span>
        <input ref={ref} className="text-field__input" {...inputProps} />
        {trailing && <span className="text-field__trailing">{trailing}</span>}
      </span>
    </label>
  );
});

export default TextField;
