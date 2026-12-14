import { Modal } from '../ui/Modal';
import { InquiryForm } from './InquiryForm';

interface InquiryModalProps {
  open: boolean;
  onClose: () => void;
  productId?: string;
  productLabel?: string;
}

export function InquiryModal({ open, onClose, productId, productLabel }: InquiryModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request a Quote"
      subtitle={productLabel ? `Product: ${productLabel}` : 'Tell us what you need and our team will get back to you.'}
      maxWidthClass="max-w-md"
    >
      <InquiryForm productId={productId} productLabel={productLabel} />
    </Modal>
  );
}
