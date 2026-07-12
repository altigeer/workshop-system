import { NextResponse } from "next/server";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

function makeNumber(prefix: string, id: number) {
  return `${prefix}${String(id).padStart(5, "0")}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const existingCustomer = await prisma.customer.findUnique({
      where: {
        phone: String(body.phone),
      },
    });

    let customer;

    if (existingCustomer) {
      customer = await prisma.customer.update({
        where: {
          id: existingCustomer.id,
        },
        data: {
          name: String(body.customerName),
        },
      });
    } else {
      const newCustomer = await prisma.customer.create({
        data: {
          name: String(body.customerName),
          phone: String(body.phone),
        },
      });

      customer = await prisma.customer.update({
        where: {
          id: newCustomer.id,
        },
        data: {
          customerNumber: makeNumber("C", newCustomer.id),
        },
      });
    }

    let vehicle;

    if (body.existingVehicleId) {
      vehicle = await prisma.vehicle.update({
        where: {
          id: Number(body.existingVehicleId),
        },
        data: {
          mileage: body.mileage ? String(body.mileage) : undefined,
          notes: body.vehicleNotes || undefined,
        },
      });
    } else {
      const newVehicle = await prisma.vehicle.create({
        data: {
          customerId: customer.id,
          plate: body.plate || "",
          vin: body.vin || null,
          make: "Nissan",
          model: body.model || "Altima",
          year: body.year ? String(body.year) : "",
          color: body.color || "",
          engineType: body.engineType || "",
          transmission: body.transmission || "",
          mileage: body.mileage ? String(body.mileage) : "",
        },
      });

      vehicle = await prisma.vehicle.update({
        where: {
          id: newVehicle.id,
        },
        data: {
          vehicleNumber: makeNumber("V", newVehicle.id),
        },
      });
    }

    const newJobCard = await prisma.jobCard.create({
      data: {
        vehicleId: vehicle.id,
        customerNotes: body.notes || null,
        status: "open",
      },
    });

    const jobCard = await prisma.jobCard.update({
      where: {
        id: newJobCard.id,
      },
      data: {
        jobCardNumber: makeNumber("JC", newJobCard.id),
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "CREATE",
        entityType: "JobCard",
        entityId: jobCard.id,
        description: `تم فتح جوب كارد رقم ${jobCard.jobCardNumber}`,
        userName: "System",
      },
    });

    return NextResponse.json({
      success: true,
      jobCardId: jobCard.id,
      jobCardNumber: jobCard.jobCardNumber,
      customerNumber: customer.customerNumber,
      vehicleNumber: vehicle.vehicleNumber,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء حفظ الجوب كارد",
      },
      {
        status: 500,
      }
    );
  }
}