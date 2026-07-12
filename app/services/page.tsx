"use client";

import { useEffect, useState } from "react";

type Service = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  isActive: boolean;
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");

  async function loadServices() {
    const res = await fetch("/api/services");
    const data = await res.json();
    setServices(data);
  }

  async function addService() {
    if (!name || !price) {
      alert("اكتب اسم الخدمة والسعر");
      return;
    }

    await fetch("/api/services", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        price,
        description,
      }),
    });

    setName("");
    setPrice("");
    setDescription("");

    loadServices();
  }

  useEffect(() => {
    loadServices();
  }, []);

  return (
    <main className="min-h-screen bg-zinc-900 text-white p-10">
      <h1 className="text-4xl font-bold mb-8">
        🛠️ إدارة الخدمات
      </h1>

      <div className="bg-zinc-800 rounded-xl p-6">
        <h2 className="text-2xl font-bold mb-6">
          إضافة خدمة جديدة
        </h2>

        <div className="grid grid-cols-3 gap-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم الخدمة"
            className="bg-zinc-700 p-3 rounded-lg"
          />

          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="السعر"
            className="bg-zinc-700 p-3 rounded-lg"
          />

          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="الوصف"
            className="bg-zinc-700 p-3 rounded-lg"
          />
        </div>

        <button
          onClick={addService}
          className="mt-6 bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-bold"
        >
          ➕ إضافة الخدمة
        </button>
      </div>

      <div className="bg-zinc-800 rounded-xl p-6 mt-8">
        <h2 className="text-2xl font-bold mb-4">
          الخدمات الموجودة
        </h2>

        {services.length === 0 ? (
          <p className="text-zinc-400">
            لا توجد خدمات حالياً.
          </p>
        ) : (
          <div className="space-y-3">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex justify-between items-center bg-zinc-700 p-4 rounded-lg"
              >
                <div>
                  <p className="font-bold">{service.name}</p>
                  <p className="text-sm text-zinc-300">
                    {service.description || "بدون وصف"}
                  </p>
                </div>

                <p className="font-bold text-green-400">
                  {Number(service.price).toFixed(3)} ر.ع
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}