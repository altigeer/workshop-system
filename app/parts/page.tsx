"use client";

import { useEffect, useState } from "react";

type Part = {
  id: number;
  name: string;
  partNumber: string | null;
  price: string;
  stock: number;
};

export default function PartsPage() {
  const [parts, setParts] = useState<Part[]>([]);
  const [name, setName] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  async function loadParts() {
    const res = await fetch("/api/parts");
    const data = await res.json();
    setParts(data);
  }

  useEffect(() => {
    loadParts();
  }, []);

  async function addPart() {
    if (!name || !price) {
      alert("اكتب اسم القطعة والسعر");
      return;
    }

    await fetch("/api/parts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        partNumber,
        price,
        stock: Number(stock || 0),
      }),
    });

    setName("");
    setPartNumber("");
    setPrice("");
    setStock("");

    loadParts();
  }

  return (
    <main className="min-h-screen bg-zinc-900 text-white p-10">
      <h1 className="text-4xl font-bold mb-8">📦 إدارة قطع الغيار</h1>

      <div className="bg-zinc-800 rounded-xl p-6">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <input
            className="bg-zinc-700 p-3 rounded"
            placeholder="اسم القطعة"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            className="bg-zinc-700 p-3 rounded"
            placeholder="رقم القطعة"
            value={partNumber}
            onChange={(e) => setPartNumber(e.target.value)}
          />

          <input
            className="bg-zinc-700 p-3 rounded"
            placeholder="السعر"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <input
            className="bg-zinc-700 p-3 rounded"
            placeholder="الكمية"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </div>

        <button
          onClick={addPart}
          className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-bold"
        >
          ➕ إضافة قطعة
        </button>
      </div>

      <div className="mt-10 bg-zinc-800 rounded-xl p-6">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-700 text-left">
              <th className="py-3">القطعة</th>
              <th>رقم القطعة</th>
              <th>السعر</th>
              <th>المخزون</th>
            </tr>
          </thead>

          <tbody>
            {parts.map((part) => (
              <tr key={part.id}>
                <td className="py-4">{part.name}</td>
                <td>{part.partNumber || "-"}</td>
                <td>{part.price} ر.ع</td>
                <td>{part.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}