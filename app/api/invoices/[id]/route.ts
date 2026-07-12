import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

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

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    const { id } = await context.params;

    const numericId = Number(id);

    const invoice = await prisma.invoice.findFirst({
      where: Number.isInteger(numericId)
        ? {
            id: numericId,
          }
        : {
            invoiceNumber: id,
          },

      include: {
        items: {
          orderBy: {
            createdAt: "asc",
          },
        },

        payments: {
          orderBy: {
            paidAt: "asc",
          },
        },

        jobCard: {
          include: {
            vehicle: {
              include: {
                customer: true,
              },
            },

            services: {
              include: {
                service: true,
              },
              orderBy: {
                createdAt: "asc",
              },
            },

            parts: {
              include: {
                part: true,
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json(
        {
          error: "الفاتورة غير موجودة.",
        },
        {
          status: 404,
        }
      );
    }

    const customer = invoice.jobCard.vehicle.customer;
    const vehicle = invoice.jobCard.vehicle;

    const services = invoice.jobCard.services.map((item) => ({
      id: item.id,
      name: item.service.name,
      quantity: item.qty,
      unitPrice: Number(item.price),
      discount: Number(item.discount),
      total: Number(item.total),
      type: "service",
    }));

    const parts = invoice.jobCard.parts.map((item) => ({
      id: item.id,
      name: item.part.name,
      partNumber: item.part.partNumber,
      quantity: item.quantity,
      unitPrice: Number(item.price),
      total: Number(item.total),
      type: "part",
    }));

    const payments = invoice.payments.map((payment) => ({
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      method: payment.method,
      amount: Number(payment.amount),
      reference: payment.reference,
      receiptImage: payment.receiptImage,
      paidAt: payment.paidAt,
    }));

    return NextResponse.json({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      status: invoice.status,

      subtotal: Number(invoice.subtotal),
      discount: Number(invoice.discount),
      taxAmount: Number(invoice.taxAmount),
      total: Number(invoice.total),
      paidAmount: Number(invoice.paidAmount),
      remainingAmount: Number(invoice.remainingAmount),

      notes: invoice.notes,
      warrantyNotes: invoice.warrantyNotes,

      issuedAt: invoice.issuedAt,
      dueAt: invoice.dueAt,
      createdAt: invoice.createdAt,

      jobCard: {
        id: invoice.jobCard.id,
        jobCardNumber: invoice.jobCard.jobCardNumber,
        status: invoice.jobCard.status,
      },

      customer: {
        id: customer.id,
        customerNumber: customer.customerNumber,
        name: customer.name,
        phone: customer.phone,
      },

      vehicle: {
        id: vehicle.id,
        vehicleNumber: vehicle.vehicleNumber,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        plate: vehicle.plate,
        vin: vehicle.vin,
        color: vehicle.color,
        engineType: vehicle.engineType,
        transmission: vehicle.transmission,
        mileage: vehicle.mileage,
      },

      services,
      parts,
      payments,
    });
  } catch (error) {
    console.error("GET_INVOICE_ERROR:", error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء تحميل الفاتورة.",
      },
      {
        status: 500,
      }
    );
  }
}