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
  const { id } = await params;
  const body = await request.json();
  console.log("ADD PART API RUNNING", body);
  const quantity = Number(body.quantity || 1);
  const partId = Number(body.partId);

  const part = await prisma.part.findUnique({
    where: { id: partId },
  });

  if (!part) {
    return NextResponse.json({ error: "Part not found" }, { status: 404 });
  }

  if (part.stock < quantity) {
    return NextResponse.json(
      { error: "Not enough stock" },
      { status: 400 }
    );
  }

  const item = await prisma.$transaction(async (tx) => {
    const jobCardPart = await tx.jobCardPart.create({
      data: {
        jobCardId: Number(id),
        partId: part.id,
        quantity,
        price: part.price,
      },
    });

    await tx.part.update({
      where: { id: part.id },
      data: {
        stock: part.stock - quantity,
      },
    });

    return jobCardPart;
  });

  return NextResponse.json(item);
}