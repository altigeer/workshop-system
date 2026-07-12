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
    const body = await request.json();

    if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
      return NextResponse.json(
        {
          message: "رقم الجوب كارد غير صحيح.",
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
      },
    });

    if (!jobCard) {
      return NextResponse.json(
        {
          message: "الجوب كارد غير موجود.",
        },
        {
          status: 404,
        }
      );
    }

    if (jobCard.status !== "open" || jobCard.invoice) {
      return NextResponse.json(
        {
          message:
            "لا يمكن تعديل الخدمات بعد إصدار الفاتورة أو إغلاق الجوب كارد.",
        },
        {
          status: 403,
        }
      );
    }

    const qty = Number(body.qty || 1);

    if (!Number.isInteger(qty) || qty <= 0) {
      return NextResponse.json(
        {
          message: "الكمية غير صحيحة.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * إضافة خدمة يدوية.
     */
    if (body.manualService === true) {
      const name = String(body.name || "").trim();
      const price = Number(body.price);
      const saveToLibrary = body.saveToLibrary === true;

      if (!name) {
        return NextResponse.json(
          {
            message: "اكتب اسم الخدمة.",
          },
          {
            status: 400,
          }
        );
      }

      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          {
            message: "اكتب سعرًا صحيحًا للخدمة.",
          },
          {
            status: 400,
          }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        /*
         * حتى الخدمة الخاصة بجوب كارد واحد تحتاج سجلًا مرتبطًا
         * في ServiceCatalog، لكن نجعلها غير فعالة حتى لا تظهر
         * في مكتبة الخدمات.
         */
        const manualCatalogService =
          await tx.serviceCatalog.create({
            data: {
              name,
              category: "خدمة إضافية",
              defaultPrice: price,
              estimatedMinutes: null,
              isPackage: false,
              isActive: saveToLibrary,
              sortOrder: 999,
            },
          });

        const item = await tx.jobCardService.create({
          data: {
            jobCardId,
            serviceId: manualCatalogService.id,
            qty,
            price,
            discount: 0,
            total: price * qty,
          },
          include: {
            service: true,
          },
        });

        await tx.activityLog.create({
          data: {
            action: "ADD_MANUAL_SERVICE",
            entityType: "JobCard",
            entityId: jobCardId,
            description: `تمت إضافة الخدمة اليدوية: ${name}`,
          },
        });

        return item;
      });

      return NextResponse.json(
        {
          success: true,
          item: result,
          savedToLibrary: saveToLibrary,
        },
        {
          status: 201,
        }
      );
    }

    /*
     * إضافة خدمة جاهزة من مكتبة الخدمات.
     */
    const serviceId = Number(body.serviceId);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json(
        {
          message: "اختر خدمة صحيحة.",
        },
        {
          status: 400,
        }
      );
    }

    const service = await prisma.serviceCatalog.findUnique({
      where: {
        id: serviceId,
      },
    });

    if (!service || !service.isActive) {
      return NextResponse.json(
        {
          message: "الخدمة غير موجودة أو غير مفعلة.",
        },
        {
          status: 404,
        }
      );
    }

    const price = Number(service.defaultPrice);

    const item = await prisma.jobCardService.create({
      data: {
        jobCardId,
        serviceId: service.id,
        qty,
        price,
        discount: 0,
        total: price * qty,
      },
      include: {
        service: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "ADD_SERVICE",
        entityType: "JobCard",
        entityId: jobCardId,
        description: `تمت إضافة الخدمة: ${service.name}`,
      },
    });

    return NextResponse.json(
      {
        success: true,
        item,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("ADD_JOB_CARD_SERVICE_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء إضافة الخدمة.",
      },
      {
        status: 500,
      }
    );
  }
}