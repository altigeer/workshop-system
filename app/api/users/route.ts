import { NextResponse } from "next/server";
import { cookies } from "next/headers";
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

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("altigear_session")?.value;

  if (!token) {
    return null;
  }

  const session = await prisma.userSession.findUnique({
    where: {
      token,
    },
    include: {
      user: true,
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date()) {
    await prisma.userSession.delete({
      where: {
        id: session.id,
      },
    });

    return null;
  }

  if (!session.user.isActive) {
    return null;
  }

  return session.user;
}

export async function GET() {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        {
          message: "يجب تسجيل الدخول.",
        },
        {
          status: 401,
        }
      );
    }

    if (currentUser.role !== "ADMIN") {
      return NextResponse.json(
        {
          message: "ليس لديك صلاحية لعرض المستخدمين.",
        },
        {
          status: 403,
        }
      );
    }

    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLogin: true,
      },
    });

    return NextResponse.json({
      users,
    });
  } catch (error) {
    console.error("USERS_GET_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء تحميل المستخدمين.",
      },
      {
        status: 500,
      }
    );
  }
}

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        {
          message: "يجب تسجيل الدخول.",
        },
        {
          status: 401,
        }
      );
    }

    if (currentUser.role !== "ADMIN") {
      return NextResponse.json(
        {
          message: "ليس لديك صلاحية لإنشاء مستخدم.",
        },
        {
          status: 403,
        }
      );
    }

    const body = await request.json();

    const name = String(body.name || "").trim();
    const username = String(body.username || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    if (!name || !username || !password) {
      return NextResponse.json(
        {
          message: "أدخل جميع البيانات.",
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

    const existingUser = await prisma.user.findUnique({
      where: {
        username,
      },
    });

    if (existingUser) {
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

    const employee = await prisma.user.create({
      data: {
        name,
        username,
        passwordHash,
        role: "EMPLOYEE",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLogin: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "CREATE_USER",
        entityType: "User",
        entityId: employee.id,
        description: `تم إنشاء حساب الموظف ${employee.name}`,
        userName: currentUser.name,
      },
    });

    return NextResponse.json(
      {
        message: "تم إنشاء حساب الموظف بنجاح.",
        user: employee,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("USERS_POST_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء إنشاء حساب الموظف.",
      },
      {
        status: 500,
      }
    );
  }
}