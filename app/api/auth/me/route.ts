import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get("altigear_session")?.value;

    if (!token) {
      return NextResponse.json(
        {
          message: "غير مسجل الدخول.",
        },
        {
          status: 401,
        }
      );
    }

    const session = await prisma.userSession.findUnique({
      where: {
        token,
      },
      include: {
        user: true,
      },
    });

    if (
      !session ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      if (session) {
        await prisma.userSession.delete({
          where: {
            id: session.id,
          },
        });
      }

      return NextResponse.json(
        {
          message: "انتهت جلسة تسجيل الدخول.",
        },
        {
          status: 401,
        }
      );
    }

    return NextResponse.json({
      user: {
        id: session.user.id,
        name: session.user.name,
        username: session.user.username,
        role: session.user.role,
      },
    });
  } catch (error) {
    console.error("CURRENT_USER_ERROR:", error);

    return NextResponse.json(
      {
        message: "تعذر تحميل بيانات المستخدم.",
      },
      {
        status: 500,
      }
    );
  }
}