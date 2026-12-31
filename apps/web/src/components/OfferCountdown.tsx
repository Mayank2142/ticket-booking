import { useEffect, useState } from "react";

export function useOfferSeconds(deadline: number | null) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  return deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function OfferCountdown({ seconds }: { seconds: number }) {
  const minutes = Math.floor(seconds / 60);
  const time = `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  return <strong role="timer">{seconds ? `Offer expires in ${time}` : "Offer window ended"}</strong>;
}
