import { NextResponse } from "next/server";
import { cookies } from "next/headers";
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

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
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
          message: "ليس لديك صلاحية لتعديل المستخدمين.",
        },
        {
          status: 403,
        }
      );
    }

    const { id } = await context.params;
    const userId = Number(id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        {
          message: "رقم المستخدم غير صحيح.",
        },
        {
          status: 400,
        }
      );
    }

    const body = await request.json();

    if (typeof body.isActive !== "boolean") {
      return NextResponse.json(
        {
          message: "حالة المستخدم غير صحيحة.",
        },
        {
          status: 400,
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          message: "المستخدم غير موجود.",
        },
        {
          status: 404,
        }
      );
    }

    if (user.role === "ADMIN") {
      return NextResponse.json(
        {
          message: "لا يمكن تعطيل حساب المدير من هذه الصفحة.",
        },
        {
          status: 403,
        }
      );
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        isActive: body.isActive,
      },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    if (!updatedUser.isActive) {
      await prisma.userSession.deleteMany({
        where: {
          userId: updatedUser.id,
        },
      });
    }

    await prisma.activityLog.create({
      data: {
        action: updatedUser.isActive
          ? "ACTIVATE_USER"
          : "DEACTIVATE_USER",
        entityType: "User",
        entityId: updatedUser.id,
        description: updatedUser.isActive
          ? `تم تفعيل حساب الموظف ${updatedUser.name}`
          : `تم تعطيل حساب الموظف ${updatedUser.name}`,
        userName: currentUser.name,
      },
    });

    return NextResponse.json({
      message: updatedUser.isActive
        ? "تم تفعيل حساب الموظف."
        : "تم تعطيل حساب الموظف.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("USER_PATCH_ERROR:", error);

    return NextResponse.json(
      {
        message: "حدث خطأ أثناء تعديل حالة المستخدم.",
      },
      {
        status: 500,
      }
    );
  }
}