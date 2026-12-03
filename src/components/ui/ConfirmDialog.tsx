"use client";

import { Button } from "./Button";
import { Dialog } from "./Dialog";

/** Подтверждение опасного действия (архивация, удаление, отмена) */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Подтвердить",
  cancelLabel = "Отмена",
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      busy={loading}
    >
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} type="button">
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading} type="button">
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
