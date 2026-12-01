import type { ButtonHTMLAttributes, ReactNode } from 'react';
import './PrimaryButton.scss';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/** 핑크 CTA 버튼 (다음 · 로그인 · 포토포 시작하기) */
function PrimaryButton({ children, className, ...rest }: PrimaryButtonProps) {
  return (
    <button
      type="button"
      className={`primary-button${className ? ` ${className}` : ''}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export default PrimaryButton;
