import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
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

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name || "").trim();
    const username = String(body.username || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    if (!name || !username || !password) {
      return NextResponse.json(
        {
          message: "جميع البيانات مطلوبة.",
        },
        {
          status: 400,
        }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        {
          message: "اسم المستخدم يجب أن يكون 3 أحرف على الأقل.",
        },
        {
          status: 400,
        }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          message: "كلمة المرور يجب أن تكون 8 أحرف على الأقل.",
        },
        {
          status: 400,
        }
      );
    }

    const usersCount = await prisma.user.count();

    if (usersCount > 0) {
      return NextResponse.json(
        {
          message: "تم إنشاء حساب المدير مسبقًا.",
        },
        {
          status: 403,
        }
      );
    }

    const existingUsername = await prisma.user.findUnique({
      where: {
        username,
      },
    });

    if (existingUsername) {
      return NextResponse.json(
        {
          message: "اسم المستخدم مستخدم مسبقًا.",
        },
        {
          status: 409,
        }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        username,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
      },
    });

    return NextResponse.json(
      {
        message: "تم إنشاء حساب المدير بنجاح.",
        user,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("SETUP_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء إنشاء حساب المدير.",
      },
      {
        status: 500,
      }
    );
  }
}