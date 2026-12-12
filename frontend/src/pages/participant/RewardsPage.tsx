import React, { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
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

  return (
    <div className="civic-container civic-workspace">
      <header className="page-heading"><h1>EventCoins and rewards</h1></header>
      {loading && <p role="status">Loading rewards…</p>}
      {!loading && !data && <div className="civic-status">
        Rewards are unavailable. <button type="button" className="civic-button" onClick={() => { setLoading(true); void fetchRewards(); }}>Try again</button>
      </div>}
      {data && <>
        <dl className="stat-list">
          <div><dt>Available balance</dt><dd>{data.balance ?? 0}</dd></div>
          <div><dt>Coins earned</dt><dd>{data.totalEarned ?? 0}</dd></div>
          <div><dt>Level</dt><dd>{data.level}</dd></div>
        </dl>
        {claimBanner && <p role="status" className="civic-status">{claimBanner}</p>}
        <section className="workspace-section">
          <h2>Redeem coins</h2>
          <p className="text-[color:var(--muted)]">Earn 10 EventCoins for each verified check-in. Rewards unlock at 100 coins.</p>
          <p className="text-sm">{data.canClaimGoodies ? 'You can claim a reward.' : `${Math.max(0, 100 - (data.balance ?? 0))} coins to unlock rewards`}</p>
          <ul className="credential-list">
            {data.goodiesCatalog?.map((item: any) => (
              <li key={item.id}>
                <div><h3>{item.name}</h3><p>{item.description}</p><p>{item.coinsCost} coins</p></div>
                <div className="civic-actions items-end">
                  {item.requiresSize && (
                    <label className="civic-field"><span>Size</span>
                      <select aria-label={`Size for ${item.name}`} value={sizeMap[item.id] || 'M'} onChange={(event) => setSizeMap({ ...sizeMap, [item.id]: event.target.value })}>
                        {['S', 'M', 'L', 'XL'].map((size) => <option key={size}>{size}</option>)}
                      </select>
                    </label>
                  )}
                  <button type="button" className="civic-button" disabled={!data.canClaimGoodies || claimingId === item.id} onClick={() => handleClaimGoodie(item.id)}>
                    {claimingId === item.id ? 'Claiming…' : 'Claim reward'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
        {data.goodieClaims?.length > 0 && <section className="workspace-section">
          <h2>Claimed rewards</h2>
          <ul className="credential-list">
            {data.goodieClaims.map((claim: any) => <li key={claim._id}>
              <div><h3>{claim.goodieName}</h3><p>{claim.status}{claim.shippingSize && claim.shippingSize !== 'N/A' ? ` · Size ${claim.shippingSize}` : ''}</p></div>
              <code>{claim.claimCode}</code>
            </li>)}
          </ul>
        </section>}
        <section className="workspace-section">
          <h2>Badges</h2>
          <ul className="credential-list">
            {data.achievements?.map((badge: any) => <li key={badge._id}>
              <div><h3>{badge.title}</h3><p>{badge.tier} · {badge.description}</p></div>
              <span>{badge.isUnlocked ? 'Earned' : `${badge.currentMetric} / ${badge.threshold}`}</span>
            </li>)}
          </ul>
        </section>
        <section className="workspace-section">
          <h2>Activity</h2>
          {data.transactions?.length ? <ul className="credential-list">
            {data.transactions.map((entry: any) => <li key={entry._id}>
              <div><h3>{entry.reason}</h3><p><time dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleString()}</time></p></div>
              <div className="tabular-nums"><strong>{entry.amount > 0 ? '+' : ''}{entry.amount} coins</strong><p>Balance {entry.balanceAfter}</p></div>
            </li>)}
          </ul> : <p className="civic-status">No coin activity yet.</p>}
        </section>
      </>}
    </div>
  );
};
