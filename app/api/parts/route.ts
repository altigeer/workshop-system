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

// GET جميع القطع
export async function GET() {
  const parts = await prisma.part.findMany({
    orderBy: {
      id: "desc",
    },
  });

  return NextResponse.json(parts);
}

// POST إضافة قطعة
export async function POST(req: Request) {
  const body = await req.json();

  const part = await prisma.part.create({
    data: {
      name: body.name,
      partNumber: body.partNumber,
      price: body.price,
      stock: body.stock,
    },
  });

  return NextResponse.json(part);
}