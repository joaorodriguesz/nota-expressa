import { AppText } from './AppText';
import { Button } from './Button';
import type { IconName } from './Icon';
import { Sheet } from './Sheet';

interface ConfirmSheetProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  confirmIcon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmSheet(props: ConfirmSheetProps) {
  return (
    <Sheet title={props.title} onClose={props.onCancel}>
      <AppText>{props.message}</AppText>
      <Button label={props.confirmLabel} icon={props.confirmIcon} onPress={props.onConfirm} />
      <Button label={props.cancelLabel} variant="secondary" onPress={props.onCancel} />
    </Sheet>
  );
}
