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

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get("altigear_session")?.value;

    if (token) {
      await prisma.userSession.deleteMany({
        where: {
          token,
        },
      });
    }

    const response = NextResponse.json({
      success: true,
      message: "تم تسجيل الخروج بنجاح.",
    });

    response.cookies.set("altigear_session", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      expires: new Date(0),
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("LOGOUT_ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "تعذر تسجيل الخروج.",
      },
      {
        status: 500,
      }
    );
  }
}