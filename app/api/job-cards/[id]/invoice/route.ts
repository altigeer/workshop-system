import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

function makeInvoiceNumber(id: number) {
  return `INV${String(id).padStart(5, "0")}`;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobCardId = Number(id);

    const jobCard = await prisma.jobCard.findUnique({
      where: {
        id: jobCardId,
      },
      include: {
        services: {
          include: {
            service: true,
          },
        },
        parts: {
          include: {
            part: true,
          },
        },
        invoice: true,
      },
    });

    if (!jobCard) {
      return NextResponse.json(
        {
          success: false,
          message: "الجوب كارد غير موجود",
        },
        {
          status: 404,
        }
      );
    }

    if (jobCard.invoice) {
      return NextResponse.json({
        success: true,
        invoiceId: jobCard.invoice.id,
        invoiceNumber: jobCard.invoice.invoiceNumber,
        alreadyExists: true,
      });
    }

    const serviceItems = jobCard.services.map((item) => ({
      itemType: "SERVICE",
      sourceId: item.serviceId,
      description: item.service.name,
      quantity: item.qty,
      unitPrice: item.price,
      discount: item.discount,
      total: item.total,
    }));

    const partItems = jobCard.parts.map((item) => ({
      itemType: "PART",
      sourceId: item.partId,
      description: item.part.name,
      quantity: item.quantity,
      unitPrice: item.price,
      discount: 0,
      total: item.total,
    }));

    const subtotal =
      serviceItems.reduce((sum, item) => sum + Number(item.total), 0) +
      partItems.reduce((sum, item) => sum + Number(item.total), 0);

    const discount = Number(jobCard.discount || 0);
    const taxAmount = 0;
    const total = subtotal - discount + taxAmount;

    const newInvoice = await prisma.invoice.create({
      data: {
        jobCardId,
        status: "ISSUED",
        subtotal,
        discount,
        taxAmount,
        total,
        paidAmount: 0,
        remainingAmount: total,
        issuedAt: new Date(),
        items: {
          create: [...serviceItems, ...partItems],
        },
      },
    });

    const invoice = await prisma.invoice.update({
      where: {
        id: newInvoice.id,
      },
      data: {
        invoiceNumber: makeInvoiceNumber(newInvoice.id),
      },
    });

    await prisma.jobCard.update({
      where: {
        id: jobCardId,
      },
      data: {
        subtotal,
        total,
        paidAmount: 0,
        remainingAmount: total,
        status: "awaiting_payment",
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "ISSUE_INVOICE",
        entityType: "Invoice",
        entityId: invoice.id,
        description: `تم إصدار فاتورة رقم ${invoice.invoiceNumber}`,
        userName: "System",
      },
    });

    return NextResponse.json({
      success: true,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      total: Number(invoice.total),
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء إصدار الفاتورة",
      },
      {
        status: 500,
      }
    );
  }
}