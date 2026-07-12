import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobCardId = Number(id);
    const body = await request.json();

    const amount = Number(body.amount);
    const method = String(body.method || "");

    if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
      return NextResponse.json(
        { error: "رقم الجوب كارد غير صحيح" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "المبلغ غير صحيح" },
        { status: 400 }
      );
    }

    if (!method) {
      return NextResponse.json(
        { error: "اختر طريقة الدفع" },
        { status: 400 }
      );
    }

    const jobCard = await prisma.jobCard.findUnique({
      where: {
        id: jobCardId,
      },
      include: {
        invoice: true,
        payments: true,
      },
    });

    if (!jobCard) {
      return NextResponse.json(
        { error: "الجوب كارد غير موجود" },
        { status: 404 }
      );
    }

    if (!jobCard.invoice) {
      return NextResponse.json(
        { error: "يجب إصدار الفاتورة أولًا" },
        { status: 400 }
      );
    }

    const previousPaid = jobCard.payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const invoiceTotal = Number(jobCard.invoice.total);

    const remainingBeforePayment = Math.max(
      invoiceTotal - previousPaid,
      0
    );

    // إذا كانت الفاتورة مدفوعة مسبقًا، صحّح الحالات وامنع دفعة جديدة
    if (remainingBeforePayment <= 0) {
      await prisma.$transaction([
        prisma.invoice.update({
          where: {
            id: jobCard.invoice.id,
          },
          data: {
            paidAmount: previousPaid,
            remainingAmount: 0,
            status: "PAID",
          },
        }),

        prisma.jobCard.update({
          where: {
            id: jobCardId,
          },
          data: {
            paidAmount: previousPaid,
            remainingAmount: 0,
            status: "closed",
            closedAt: jobCard.closedAt ?? new Date(),
          },
        }),
      ]);

      return NextResponse.json(
        {
          error: "الفاتورة مدفوعة بالكامل ولا يمكن إضافة دفعة جديدة",
        },
        { status: 400 }
      );
    }

    // منع دفع مبلغ أكبر من المتبقي
    if (amount > remainingBeforePayment) {
      return NextResponse.json(
        {
          error: `المبلغ أكبر من المتبقي. المتبقي هو ${remainingBeforePayment.toFixed(
            2
          )} ريال`,
        },
        { status: 400 }
      );
    }

    const newPaidAmount = previousPaid + amount;

    const newRemainingAmount = Math.max(
      invoiceTotal - newPaidAmount,
      0
    );

    const isFullyPaid = newRemainingAmount === 0;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          jobCardId,
          invoiceId: jobCard.invoice!.id,
          method,
          amount,
          reference: body.reference || null,
          notes: body.notes || null,
        },
      });

      const invoice = await tx.invoice.update({
        where: {
          id: jobCard.invoice!.id,
        },
        data: {
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: isFullyPaid ? "PAID" : "PARTIALLY_PAID",
        },
      });

      const updatedJobCard = await tx.jobCard.update({
        where: {
          id: jobCardId,
        },
        data: {
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: isFullyPaid ? "closed" : "awaiting_payment",
          closedAt: isFullyPaid ? new Date() : null,
        },
      });

      await tx.activityLog.create({
        data: {
          action: "PAYMENT",
          entityType: "Payment",
          entityId: payment.id,
          description: `تم تسجيل دفعة بقيمة ${amount.toFixed(
            2
          )} ريال عن طريق ${method}`,
          userName: "System",
        },
      });

      if (isFullyPaid) {
        await tx.activityLog.create({
          data: {
            action: "CLOSE",
            entityType: "JobCard",
            entityId: jobCardId,
            description: `تم إغلاق الجوب كارد ${
              jobCard.jobCardNumber ?? jobCardId
            } بعد اكتمال السداد`,
            userName: "System",
          },
        });
      }

      return {
        invoice,
        jobCard: updatedJobCard,
      };
    });

    return NextResponse.json({
      success: true,
      paidAmount: Number(result.invoice.paidAmount),
      remainingAmount: Number(result.invoice.remainingAmount),
      invoiceStatus: result.invoice.status,
      jobCardStatus: result.jobCard.status,
    });
  } catch (error) {
    console.error("PAYMENT ERROR:", error);

    return NextResponse.json(
      { error: "حدث خطأ أثناء حفظ الدفعة" },
      { status: 500 }
    );
  }
}