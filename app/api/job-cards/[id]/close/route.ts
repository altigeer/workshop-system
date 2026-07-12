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

    const jobCard = await prisma.jobCard.update({
      where: {
        id: jobCardId,
      },
      data: {
        status: "closed",
        closedAt: new Date(),
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "CLOSE",
        entityType: "JobCard",
        entityId: jobCard.id,
        description: `تم إغلاق جوب كارد رقم ${
          jobCard.jobCardNumber || jobCard.id
        }`,
        userName: "System",
      },
    });

    return NextResponse.json(jobCard);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء إغلاق الجوب كارد",
      },
      {
        status: 500,
      }
    );
  }
}