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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobCardId = Number(id);

    if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
      return NextResponse.json(
        {
          error: "رقم الجوب كارد غير صحيح",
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

        payments: {
          orderBy: {
            paidAt: "desc",
          },
        },

        invoice: {
          include: {
            items: {
              orderBy: {
                createdAt: "asc",
              },
            },
            payments: {
              orderBy: {
                paidAt: "desc",
              },
            },
          },
        },

        attachments: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!jobCard) {
      return NextResponse.json(
        {
          error: "الجوب كارد غير موجود",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json(jobCard);
  } catch (error) {
    console.error("GET_JOB_CARD_ERROR:", error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء جلب تفاصيل الجوب كارد",
      },
      {
        status: 500,
      }
    );
  }
}