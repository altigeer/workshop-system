import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { NextResponse } from "next/server";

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

export async function GET() {
  try {
    const defaultServices = [
      {
        name: "سرفس مكينة",
        category: "مكينة",
        defaultPrice: 14,
        estimatedMinutes: 30,
        isPackage: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        name: "سرفس جير CVT",
        category: "جير",
        defaultPrice: 55,
        estimatedMinutes: 60,
        isPackage: true,
        isActive: true,
        sortOrder: 2,
      },
      {
        name: "ميجر سيرفس 2013-2018",
        category: "ميجر سيرفس",
        defaultPrice: 170,
        estimatedMinutes: 180,
        isPackage: true,
        isActive: true,
        sortOrder: 3,
      },
      {
        name: "ميجر سيرفس 2019-2026",
        category: "ميجر سيرفس",
        defaultPrice: 180,
        estimatedMinutes: 210,
        isPackage: true,
        isActive: true,
        sortOrder: 4,
      },
      {
        name: "تنظيف كامل",
        category: "تنظيف",
        defaultPrice: 15,
        estimatedMinutes: 45,
        isPackage: true,
        isActive: true,
        sortOrder: 5,
      },
      {
        name: "برمجة العيب المصنعي",
        category: "برمجة",
        defaultPrice: 20,
        estimatedMinutes: 20,
        isPackage: false,
        isActive: true,
        sortOrder: 6,
      },
      {
        name: "بلكات مع التبديل",
        category: "مكينة",
        defaultPrice: 18,
        estimatedMinutes: 30,
        isPackage: false,
        isActive: true,
        sortOrder: 7,
      },
      {
        name: "كولر جير مع التركيب",
        category: "جير",
        defaultPrice: 47.5,
        estimatedMinutes: 60,
        isPackage: false,
        isActive: true,
        sortOrder: 8,
      },
    ];

    const oldServiceNames = [
      "سيرفس الجير CVT",
      "سيرفس المحرك",
      "تنظيف الثروتل",
      "تنظيف EGR",
      "برمجة الثروتل",
    ];

    await prisma.$transaction(async (tx) => {
      // تعطيل الخدمات القديمة، مع بقائها محفوظة للفواتير السابقة
      await tx.serviceCatalog.updateMany({
        where: {
          name: {
            in: oldServiceNames,
          },
        },
        data: {
          isActive: false,
        },
      });

      for (const service of defaultServices) {
        const existingServices =
          await tx.serviceCatalog.findMany({
            where: {
              name: service.name,
            },
            orderBy: {
              id: "asc",
            },
          });

        if (existingServices.length === 0) {
          await tx.serviceCatalog.create({
            data: service,
          });

          continue;
        }

        // الاحتفاظ بأول سجل وتحديثه
        const mainService = existingServices[0];

        await tx.serviceCatalog.update({
          where: {
            id: mainService.id,
          },
          data: service,
        });

        // تعطيل أي نسخة مكررة من نفس الخدمة
        const duplicateIds = existingServices
          .slice(1)
          .map((item) => item.id);

        if (duplicateIds.length > 0) {
          await tx.serviceCatalog.updateMany({
            where: {
              id: {
                in: duplicateIds,
              },
            },
            data: {
              isActive: false,
            },
          });
        }
      }
    });

    const services = await prisma.serviceCatalog.findMany({
      where: {
        isActive: true,
      },
      orderBy: [
        {
          sortOrder: "asc",
        },
        {
          id: "asc",
        },
      ],
    });

    return NextResponse.json({
      services,
    });
  } catch (error) {
    console.error("SETUP_SERVICES_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء ترتيب الخدمات.",
      },
      {
        status: 500,
      }
    );
  }
}