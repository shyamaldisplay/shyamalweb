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
      title="WhatsApp Enquiry"
      subtitle={
        productLabel
          ? `Product: ${productLabel}`
          : 'Fill in your details — your inquiry is saved and sent directly to our WhatsApp.'
      }
      maxWidthClass="max-w-md"
    >
      <InquiryForm productId={productId} productLabel={productLabel} />
    </Modal>
  );
}
