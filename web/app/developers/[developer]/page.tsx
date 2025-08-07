"use client";

import { useEffect, useState } from "react";
import { ENVS } from "@/configuration";
import { DataTable } from "@/components/data-table";
import { formatCurrency, parseCurrency } from "@/lib/numbers";

const MetricItem = ({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) => (
  <div className="bg-[#151515] z-10 border-[3px] border-[#333333] rounded-xl px-4 py-2 w-40 flex flex-col items-center justify-center">
    <div className="text-2xl font-semibold">{value}</div>
    <div className="text-[#999999] text-xl font-bold">{label}</div>
  </div>
);

export default function DeveloperPage({
  params,
}: {
  params: { developer: string };
}) {
  const [tokens, setTokens] = useState<any[]>([]);
  const [orgInfo, setOrgInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [marketCap, setMarketCap] = useState(0);
  const [holders, setHolders] = useState(0);
  const [volume, setVolume] = useState(0);
  const [tvl, setTvl] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const res = await fetch(`${ENVS.API_URL}/tokens`);
      const json = await res.json();
      const list = Array.isArray(json.value) ? json.value : json;
      const filtered = list
        .map((t: any) => {
          const match = t.website?.match(/huggingface\.co\/([^/]+)/);
          const creator = match?.[1] ?? null;
          return { ...t, creator };
        })
        .filter(
          (t: any) =>
            t.creator?.toLowerCase().trim() ===
            params.developer?.toLowerCase().trim()
        );
      setTokens(filtered);
      setMarketCap(
        filtered.reduce(
          (acc: any, token: any) => acc + parseCurrency(token.MarketCap),
          0
        )
      );
      setHolders(
        filtered.reduce(
          (acc: any, token: any) => acc + Number(token.Holders),
          0
        )
      );
      setVolume(
        filtered.reduce(
          (acc: any, token: any) => acc + parseCurrency(token.volume24h),
          0
        )
      );
      setTvl(
        filtered.reduce((acc: any, token: any) => acc + Number(token.TVL), 0)
      );
      if (filtered.length > 0) {
        setOrgInfo({
          name: filtered[0].creator,
          avatar: filtered[0].imgurl,
          bio: filtered[0].description,
          huggingFaceUrl: `https://huggingface.co/${filtered[0].creator}`,
        });
      }
      setLoading(false);
    };

    fetchData();
  }, [params.developer]);

  if (loading) {
    return <div className="text-white p-8">Loading...</div>;
  }

  return (
    <div className="w-full  mx-auto px-4 mt-24">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <img
            src={orgInfo?.avatar || "/default-avatar.png"}
            alt={orgInfo?.name}
            className="w-20 h-20 rounded-full border border-white/10 bg-white"
          />
          <div>
            <h1 className="text-2xl font-bold text-white">{orgInfo?.name}</h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-white/70">
              <a
                href={orgInfo?.huggingFaceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 hover:underline"
              >
                <img
                  src="/huggingface.svg"
                  alt="Hugging Face"
                  className="w-5 h-5"
                />
                Hugging Face
              </a>
            </div>
          </div>
        </div>
        <div className={`grid grid-cols-2 md:flex md:flex-row gap-4`}>
          <MetricItem
            label="Market Cap"
            value={`$${formatCurrency(marketCap)}`}
          />
          <MetricItem label="Holders" value={holders} />
          <MetricItem label="Volume" value={`$${volume}`} />
          <MetricItem label="TVL" value={formatCurrency(tvl)} />
        </div>
      </div>
      <DataTable filterAuthor={params.developer} />
    </div>
  );
}
