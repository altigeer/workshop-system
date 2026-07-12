import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import Link from "next/link";

export const dynamic = "force-dynamic";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export default async function JobCardsListPage() {
  const jobCards = await prisma.jobCard.findMany({
  orderBy: {
    createdAt: "desc",
  },
  include: {
    vehicle: {
      include: {
        customer: true,
      },
    },
  },
});

  return (
    <main className="min-h-screen bg-zinc-900 text-white p-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold">📋 قائمة الجوب كارد</h1>
          <p className="text-zinc-400 mt-2">
            عدد الجوب كاردات: {jobCards.length}
          </p>
        </div>

        <Link
          href="/job-cards"
          className="bg-red-600 hover:bg-red-700 px-5 py-3 rounded-xl font-bold"
        >
          + فتح Job Card جديد
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-700">
        <table className="w-full text-right">
          <thead className="bg-zinc-800">
            <tr>
              <th className="p-4">رقم</th>
              <th className="p-4">اسم العميل</th>
              <th className="p-4">الهاتف</th>
              <th className="p-4">اللوحة</th>
              <th className="p-4">الموديل</th>
              <th className="p-4">الحالة</th>
              <th className="p-4">التاريخ</th>
              <th className="p-4">فتح</th>
            </tr>
          </thead>

          <tbody>
            {jobCards.map((card) => (
              <tr
                key={card.id}
                className="border-t border-zinc-700 hover:bg-zinc-800"
              >
                <td className="p-4">{card.id}</td>
                <td className="p-4">{card.vehicle.customer.name}</td>
<td className="p-4">{card.vehicle.customer.phone}</td>
<td className="p-4">{card.vehicle.plate || "-"}</td>
<td className="p-4">{card.vehicle.model || "-"}</td>
            
                <td className="p-4">
                  <span className="bg-green-700 px-3 py-1 rounded-full text-sm">
                    {card.status}
                  </span>
                </td>
                <td className="p-4">
                  {new Date(card.createdAt).toLocaleDateString("en-GB")}
                </td>
                <td className="p-4">
                  <Link
                    href={`/job-cards/${card.id}`}
                    className="bg-zinc-700 hover:bg-zinc-600 px-4 py-2 rounded-lg"
                  >
                    فتح
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {jobCards.length === 0 && (
          <div className="text-center text-zinc-400 p-8">
            لا توجد جوب كاردات محفوظة
          </div>
        )}
      </div>
    </main>
  );
}