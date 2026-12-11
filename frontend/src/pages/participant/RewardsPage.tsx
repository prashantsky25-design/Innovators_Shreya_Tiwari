import React, { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import {
  Coins,
  Award,
  Trophy,
  Sparkles,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  TrendingUp,
  Gift,
} from 'lucide-react';

export const RewardsPage: React.FC = () => {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [sizeMap, setSizeMap] = useState<Record<string, string>>({});
  const [claimBanner, setClaimBanner] = useState('');

  const fetchRewards = async () => {
    try {
      const res = await api.getRewardsDashboard();
      if (res.success) {
        setData(res);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  const handleClaimGoodie = async (goodieId: string) => {
    setClaimingId(goodieId);
    setClaimBanner('');
    try {
      const res = await api.claimGoodie({
        goodieId,
        shippingSize: sizeMap[goodieId] || 'M',
      });
      if (res.success) {
        setClaimBanner(res.message);
        await fetchRewards();
      }
    } catch (err: any) {
      alert(err.message || 'Could not claim goodie');
    } finally {
      setClaimingId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6 animate-pulse">
        <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Wallet Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-100 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              EventCoins Virtual Economy Wallet
            </div>
            <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
              <span className="text-3xl sm:text-5xl font-black">{data?.balance || 0}</span>
              <span className="text-sm sm:text-lg font-bold text-amber-100">EventCoins Available</span>
            </div>
          </div>

          {/* Level Badge */}
          <div className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-white/20 backdrop-blur-md border border-white/20 text-left sm:text-right">
            <div className="text-[10px] text-amber-100 uppercase font-semibold">Current Tier</div>
            <div className="text-base font-extrabold flex items-center gap-1.5 justify-center sm:justify-end">
              <span>{data?.levelBadge}</span>
              <span>{data?.level}</span>
            </div>
          </div>
        </div>

        {/* 100-Coin Centurion Milestone Progress Bar */}
        <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-2">
          <div className="flex justify-between items-center text-xs font-semibold">
            <span>Progress toward 100-Coin Centurion Milestone</span>
            <span>{data?.totalEarned || 0} / 100 Coins ({data?.centurionProgress || 0}%)</span>
          </div>
          <div className="w-full h-3 rounded-full bg-black/20 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-700"
              style={{ width: `${data?.centurionProgress || 0}%` }}
            />
          </div>
          <div className="text-[11px] text-amber-100">
            Earn +10 EventCoins for each verified event attendance. Reach 100 Coins to claim official NexusGate Goodies!
          </div>
        </div>
      </div>

      {claimBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Gift className="w-4 h-4 shrink-0" />
          <span>{claimBanner}</span>
        </div>
      )}

      {/* 100-Coin Goodies Vault */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#11468C] dark:text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#0798F2]" />
              100-Coin Goodies Vault
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Once you earn 100 EventCoins, redeem any official NexusGate swag below!
            </p>
          </div>
          <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#FDF7F4] dark:bg-slate-800 border border-[#F2BC79]/60 text-[#11468C] dark:text-[#F2BC79] self-start">
            {data?.canClaimGoodies
              ? '🎉 Unlocked! Ready to Claim'
              : `${Math.max(0, 100 - (data?.balance || 0))} more Coins to unlock`}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data?.goodiesCatalog?.map((g: any) => (
            <div
              key={g.id}
              className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{g.badge}</span>
                  <span className="px-2.5 py-1 rounded-full bg-[#F2BC79]/25 text-[#11468C] dark:text-[#F2BC79] text-[11px] font-extrabold">
                    {g.coinsCost} Coins
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">{g.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {g.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                {g.requiresSize && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">Size</span>
                    <select
                      value={sizeMap[g.id] || 'M'}
                      onChange={(e) => setSizeMap({ ...sizeMap, [g.id]: e.target.value })}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
                    >
                      <option value="S">S</option>
                      <option value="M">M</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!data?.canClaimGoodies || claimingId === g.id}
                  onClick={() => handleClaimGoodie(g.id)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0F528C] hover:from-[#0F528C] hover:to-[#0798F2] disabled:opacity-45 text-white text-xs font-bold shadow-sm transition-all"
                >
                  {claimingId === g.id
                    ? 'Claiming...'
                    : data?.canClaimGoodies
                    ? 'Claim Goodie (100 Coins)'
                    : 'Locked (Need 100 Coins)'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Claimed Goodies Vouchers */}
        {Array.isArray(data?.goodieClaims) && data.goodieClaims.length > 0 && (
          <div className="p-5 rounded-3xl bg-[#FDF7F4] dark:bg-slate-900 border border-[#F2C4B3]/70 dark:border-slate-800 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#11468C] dark:text-[#F2BC79]">
              My Claimed Goodie Vouchers
            </div>
            <div className="space-y-2">
              {data.goodieClaims.map((c: any) => (
                <div
                  key={c._id}
                  className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{c.goodieName}</span>
                    {c.shippingSize && c.shippingSize !== 'N/A' && (
                      <span className="text-slate-500 ml-2">(Size: {c.shippingSize})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold px-2.5 py-1 rounded-lg bg-[#0798F2]/15 text-[#11468C] dark:text-[#0798F2]">
                      {c.claimCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">
                      {c.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Milestone Achievements Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Community Milestone Badges
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unlock badges automatically by attending verified hyperlocal events
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data?.achievements?.map((ach: any) => (
            <div
              key={ach._id}
              className={`p-5 rounded-2xl border transition-all ${
                ach.isUnlocked
                  ? 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 shadow-sm'
                  : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`p-3 rounded-xl ${
                    ach.isUnlocked
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {ach.isUnlocked ? <Trophy className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    ach.isUnlocked
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {ach.tier}
                </span>
              </div>

              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{ach.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {ach.description}
              </p>

              {/* Progress bar inside card */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Progress</span>
                  <span className="font-semibold">{ach.currentMetric} / {ach.threshold}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${ach.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Coin Transaction Ledger */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Coin Transaction Ledger
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable audit trail of credited EventCoins and reasons
          </p>
        </div>

        {data?.transactions?.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            No coin transactions recorded yet.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {data?.transactions?.map((tx: any) => (
              <div key={tx._id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-500">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      {tx.reason}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {new Date(tx.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                    +{tx.amount} Coins
                  </div>
                  <div className="text-[10px] text-slate-400">Balance: {tx.balanceAfter}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
