import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import './DeleteStampDialog.scss';

interface DeleteStampDialogProps {
  /** 삭제 대상 미니 우표 (46×55) */
  thumbnail: ReactNode;
  title: string;
  dateText: string;
  onDelete: () => void;
  onCancel: () => void;
}

/** 삭제 확인 다이얼로그 (Pencil "4 · 삭제 확인") */
function DeleteStampDialog({ thumbnail, title, dateText, onDelete, onCancel }: DeleteStampDialogProps) {
  return (
    <div className="delete-dialog">
      <div className="delete-dialog__dim" onClick={onCancel} />

      <div className="delete-dialog__panel" role="alertdialog" aria-label="우표 삭제 확인">
        <span className="delete-dialog__icon-circle">
          <Trash2 size={27} />
        </span>

        <div className="delete-dialog__copy">
          <h2 className="delete-dialog__title">이 우표를 지울까요?</h2>
          <p className="delete-dialog__description">
            지운 우표는 30일 동안 휴지통에 보관돼요. 그 뒤에는 포토포에서 완전히 사라져요.
          </p>
        </div>

        <div className="delete-dialog__target">
          <span className="delete-dialog__thumb">{thumbnail}</span>
          <span className="delete-dialog__target-text">
            <span className="delete-dialog__target-title">{title}</span>
            <span className="delete-dialog__target-date">{dateText}</span>
          </span>
        </div>

        <div className="delete-dialog__buttons">
          <button type="button" className="delete-dialog__confirm" onClick={onDelete}>
            삭제하기
          </button>
          <button type="button" className="delete-dialog__cancel" onClick={onCancel}>
            그대로 둘래요
          </button>
        </div>
      </div>

      <span className="delete-dialog__home-indicator" />
    </div>
  );
}

export default DeleteStampDialog;
