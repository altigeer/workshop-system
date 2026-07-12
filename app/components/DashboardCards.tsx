type Props = {
  openJobs: number;
  closedJobs: number;
  customers: number;
  vehicles: number;
  totalIncome: number;
};

export default function DashboardCards({
  openJobs,
  closedJobs,
  customers,
  vehicles,
  totalIncome,
}: Props) {
  const cards = [
    {
      title: "الجوب كارد المفتوحة",
      value: openJobs,
      color: "border-blue-500",
    },
    {
      title: "الجوب كارد المغلقة",
      value: closedJobs,
      color: "border-green-500",
    },
    {
      title: "العملاء",
      value: customers,
      color: "border-purple-500",
    },
    {
      title: "السيارات",
      value: vehicles,
      color: "border-yellow-500",
    },
    {
      title: "إجمالي الإيرادات",
      value: `${totalIncome.toFixed(2)} ر.ع`,
      color: "border-red-500",
    },
  ];

  return (
    <div className="grid grid-cols-5 gap-5 mt-10">
      {cards.map((card) => (
        <div
          key={card.title}
          className={`bg-zinc-900 rounded-xl p-6 border-t-4 ${card.color}`}
        >
          <p className="text-zinc-400">{card.title}</p>

          <h2 className="text-4xl font-bold mt-3">
            {card.value}
          </h2>
        </div>
      ))}
    </div>
  );
}