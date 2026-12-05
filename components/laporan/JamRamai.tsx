"use client";

import BarChart, { type BarSeriesItem } from "@/components/laporan/BarChart";
import { ringkasJamRamai } from "@/lib/laporan";

type JamRamaiProps = {
  counts: number[];
};

function formatJamTitik(jam: number): string {
  return `${String(jam).padStart(2, "0")}.00`;
}

function formatRentangJam(jam: number): string {
  return `${formatJamTitik(jam)}-${formatJamTitik(jam + 1)}`;
}

export default function JamRamai({ counts }: JamRamaiProps) {
  const ringkas = ringkasJamRamai(counts);

  if (ringkas.total === 0 || ringkas.jamAwal === null || ringkas.jamAkhir === null) {
    return <p className="py-2 text-xs text-[var(--walnut-soft)]">Belum ada data.</p>;
  }

  const puncakUtama = ringkas.puncak[0];
  const jamLain = ringkas.puncak.slice(1);
  let teksSeri = "";
  if (jamLain.length > 0) {
    const disebut = jamLain.slice(0, 3).map(formatJamTitik);
    teksSeri =
      jamLain.length > 3
        ? `Sama ramainya dengan ${jamLain.length} jam lain: ${disebut.join(", ")}, dan lainnya.`
        : `Sama ramainya dengan ${jamLain.length} jam lain: ${disebut.join(", ")}.`;
  }

  const items: BarSeriesItem[] = [];
  for (let jam = ringkas.jamAwal; jam <= ringkas.jamAkhir; jam++) {
    const count = counts[jam] ?? 0;
    items.push({
      label: String(jam).padStart(2, "0"),
      values: [count],
      tooltip: `Pukul ${formatRentangJam(jam)} WITA - ${count} pesanan`,
    });
  }

  const highlightIndex = puncakUtama - ringkas.jamAwal;

  return (
    <div className="space-y-3">
      <p className="font-sans tabular-nums text-sm text-[var(--walnut)]">
        Paling ramai pukul{" "}
        <span className="font-bold text-[var(--forest)]">
          {`${formatRentangJam(puncakUtama)} WITA`}
        </span>{" "}
        (
        <span className="font-bold text-[var(--walnut)]">
          {ringkas.jumlahPuncak}
        </span>{" "}
        pesanan).
        {teksSeri ? ` ${teksSeri}` : ""}
      </p>

      {ringkas.total < 10 && (
        <div className="rounded-xl border border-[var(--amber)] bg-[var(--amber-tint)] px-3 py-2 font-sans tabular-nums text-xs text-[var(--amber)]">
          {`Baru ${ringkas.total} pesanan tercatat, jadi jam ramai ini belum bisa diandalkan.`}
        </div>
      )}

      <BarChart
        ariaLabel={`Grafik jam ramai WITA, paling ramai pukul ${formatRentangJam(puncakUtama)} (${ringkas.jumlahPuncak} pesanan)`}
        series={[{ name: "Pesanan", color: "var(--forest)" }]}
        highlightIndex={highlightIndex}
        highlightColor="var(--rust)"
        integerTicks
        showValueLabels
        formatValue={(v) => `${v} pesanan`}
        items={items}
      />

      <p className="font-sans tabular-nums text-xs text-[var(--walnut-soft)]">
        Setiap batang = pesanan lunas yang dibuat pada jam itu (WITA). Jam 14 berarti 14.00-14.59.
      </p>
    </div>
  );
}
