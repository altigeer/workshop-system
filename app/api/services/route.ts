import { NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export async function GET() {
  const services = await prisma.service.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(services);
}

export async function POST(request: Request) {
  const body = await request.json();

  const service = await prisma.service.create({
    data: {
      name: body.name,
      description: body.description || "",
      price: body.price,
      isActive: true,
    },
  });

  return NextResponse.json(service);
}