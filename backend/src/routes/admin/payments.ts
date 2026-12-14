import { Router } from 'express';
import { PaymentStatus } from '@prisma/client';
import prisma from '../../lib/prisma';
import { AppError } from '../../middleware/error';

const router = Router();

router.delete('/:paymentId', async (req, res, next) => {
  try {
    const paymentId = req.params.paymentId as string;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: { invoice: true },
      });
      if (!payment) {
        throw new AppError(404, 'Payment not found');
      }

      await tx.payment.delete({ where: { id: payment.id } });

      const agg = await tx.payment.aggregate({
        where: { invoiceId: payment.invoiceId },
        _sum: { amount: true },
      });
      const amountPaid = agg._sum.amount ?? 0;
      const paymentStatus: PaymentStatus =
        amountPaid <= 0
          ? 'UNPAID'
          : amountPaid >= payment.invoice.grandTotal
            ? 'PAID'
            : 'PARTIAL';

      const updatedInvoice = await tx.invoice.update({
        where: { id: payment.invoiceId },
        data: { amountPaid, paymentStatus },
      });

      return { deleted: true, id: payment.id, invoice: updatedInvoice };
    });

    res.json({ data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
