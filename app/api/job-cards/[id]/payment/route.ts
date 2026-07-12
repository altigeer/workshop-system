import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const runtime = "nodejs";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maximumImageSize = 5 * 1024 * 1024;

function getMethodName(method: string) {
  if (method === "cash") return "كاش";
  if (method === "card") return "بطاقة";
  if (method === "bank") return "تحويل بنكي";

  return method;
}

async function saveReceiptImage(file: File) {
  if (!allowedImageTypes.includes(file.type)) {
    throw new Error(
      "نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WEBP."
    );
  }

  if (file.size > maximumImageSize) {
    throw new Error("حجم صورة الإيصال يجب ألا يتجاوز 5MB.");
  }

  const extension =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";

  const fileName = `${Date.now()}-${randomUUID()}.${extension}`;

  const uploadDirectory = path.join(
    process.cwd(),
    "public",
    "uploads",
    "payment-receipts"
  );

  await mkdir(uploadDirectory, {
    recursive: true,
  });

  const filePath = path.join(uploadDirectory, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(filePath, buffer);

  return `/uploads/payment-receipts/${fileName}`;
}

export async function POST(
  request: NextRequest,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    const { id } = await context.params;
    const jobCardId = Number(id);

    if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
      return NextResponse.json(
        {
          error: "رقم الجوب كارد غير صحيح.",
        },
        {
          status: 400,
        }
      );
    }

    const formData = await request.formData();

    const amount = Number(formData.get("amount"));
    const method = String(formData.get("method") || "");
    const reference = String(
      formData.get("reference") || ""
    ).trim();

    const receiptValue = formData.get("receiptImage");

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        {
          error: "المبلغ غير صحيح.",
        },
        {
          status: 400,
        }
      );
    }

    if (!["cash", "card", "bank"].includes(method)) {
      return NextResponse.json(
        {
          error: "اختر طريقة دفع صحيحة.",
        },
        {
          status: 400,
        }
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
        {
          error: "الجوب كارد غير موجود.",
        },
        {
          status: 404,
        }
      );
    }

    if (!jobCard.invoice) {
      return NextResponse.json(
        {
          error: "يجب إصدار الفاتورة أولًا.",
        },
        {
          status: 400,
        }
      );
    }

    if (jobCard.status === "closed") {
      return NextResponse.json(
        {
          error: "الجوب كارد مغلق ومكتمل السداد.",
        },
        {
          status: 400,
        }
      );
    }

    const previousPaid = jobCard.payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const invoiceTotal = Number(jobCard.invoice.total);
    const currentRemaining = Math.max(
      invoiceTotal - previousPaid,
      0
    );

    if (currentRemaining <= 0) {
      return NextResponse.json(
        {
          error: "الفاتورة مدفوعة بالكامل.",
        },
        {
          status: 400,
        }
      );
    }

    if (amount > currentRemaining) {
      return NextResponse.json(
        {
          error: `المبلغ أكبر من المتبقي. المتبقي ${currentRemaining.toFixed(
            3
          )} ر.ع`,
        },
        {
          status: 400,
        }
      );
    }

    let receiptImage: string | null = null;

    if (
      receiptValue instanceof File &&
      receiptValue.size > 0
    ) {
      receiptImage = await saveReceiptImage(receiptValue);
    }

    const newPaidAmount = previousPaid + amount;

    const newRemainingAmount = Math.max(
      invoiceTotal - newPaidAmount,
      0
    );

    const isFullyPaid = newRemainingAmount <= 0.0001;
    const paymentMethodName = getMethodName(method);

    const result = await prisma.$transaction(async (tx) => {
      const paymentCount = await tx.payment.count();

      const paymentNumber = `PAY${String(
        paymentCount + 1
      ).padStart(5, "0")}`;

      const payment = await tx.payment.create({
        data: {
          paymentNumber,
          amount,
          method,
          reference: reference || null,
          receiptImage,
          jobCardId,
          invoiceId: jobCard.invoice!.id,
        },
      });

      const invoice = await tx.invoice.update({
        where: {
          id: jobCard.invoice!.id,
        },
        data: {
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: isFullyPaid
            ? "PAID"
            : "PARTIALLY_PAID",
        },
      });

      const updatedJobCard = await tx.jobCard.update({
        where: {
          id: jobCardId,
        },
        data: {
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: isFullyPaid
            ? "closed"
            : "awaiting_payment",
          closedAt: isFullyPaid ? new Date() : null,
        },
      });

      await tx.activityLog.create({
        data: {
          action: "PAYMENT",
          entityType: "Payment",
          entityId: payment.id,
          description: `تم تسجيل دفعة بقيمة ${amount.toFixed(
            3
          )} ر.ع عن طريق ${paymentMethodName}`,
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
              jobCard.jobCardNumber || jobCard.id
            } بعد اكتمال السداد`,
            userName: "System",
          },
        });
      }

      return {
        payment,
        invoice,
        jobCard: updatedJobCard,
      };
    });

    return NextResponse.json({
      success: true,
      paymentNumber: result.payment.paymentNumber,
      paidAmount: Number(result.invoice.paidAmount),
      remainingAmount: Number(
        result.invoice.remainingAmount
      ),
      invoiceStatus: result.invoice.status,
      jobCardStatus: result.jobCard.status,
      isFullyPaid,
    });
  } catch (error) {
    console.error("PAYMENT_ERROR:", error);

    const message =
      error instanceof Error
        ? error.message
        : "حدث خطأ أثناء تسجيل الدفعة.";

    return NextResponse.json(
      {
        error: message,
      },
      {
        status: 500,
      }
    );
  }
}