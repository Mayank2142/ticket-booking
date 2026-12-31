import type { WaitlistEntryDto } from "@cinebook/shared";
import { useEffect, useState } from "react";
import { PosterImage } from "../components/PosterImage";
import { OfferCountdown, useOfferSeconds } from "../components/OfferCountdown";
import { api } from "../lib/api";
import { eventPosterArtwork, formatEventDate } from "../lib/presentation";
import { Badge } from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { CustomerEmptyState, CustomerFeedback, CustomerLoading, CustomerPageHeading } from "./CustomerPageUI";

const statusLabels = {
  WAITING: "Waiting",
  OFFERED: "Seat offered",
  FULFILLED: "Claimed",
  EXPIRED: "Offer expired",
} satisfies Record<WaitlistEntryDto["status"], string>;

export function WaitlistPage() {
  const [entries, setEntries] = useState<WaitlistEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    let refreshing = false;
    async function refresh() {
      if (refreshing || document.visibilityState === "hidden") return;
      refreshing = true;
      try {
        const result = await api<{ entries: WaitlistEntryDto[] }>("/api/waitlist");
        if (!active) return;
        setEntries(result.entries);
        setMessage("");
      } catch {
        if (active) setMessage("Could not refresh your waitlists. Retrying automatically.");
      } finally {
        refreshing = false;
        if (active) setLoading(false);
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const active = entries.filter((entry) => entry.status === "WAITING" || entry.status === "OFFERED");
  const history = entries.filter((entry) => entry.status === "FULFILLED" || entry.status === "EXPIRED");

  return <section className="customer-space waitlist-page">
    <CustomerPageHeading eyebrow="Queue and offers" title="My waitlists" description="See your current place in line and claim seat offers before they expire." action={<ButtonLink to="/waitlist-demo" variant="secondary">Try the waitlist demo</ButtonLink>} />
    {message && <CustomerFeedback error>{message}</CustomerFeedback>}
    {loading ? <CustomerLoading label="Loading your waitlists…" /> : (!message || entries.length > 0) && <>
      <WaitlistSection title="Active waitlists & offers" entries={active} empty="You have no active waitlists." />
      <WaitlistSection title="Waitlist history" entries={history} empty="Completed and expired offers will appear here." />
    </>}
  </section>;
}

function WaitlistSection({ title, entries, empty }: { title: string; entries: WaitlistEntryDto[]; empty: string }) {
  return <section className="customer-section"><div className="customer-section-heading"><h2>{title}</h2><Badge>{entries.length} {entries.length === 1 ? "entry" : "entries"}</Badge></div>{entries.length === 0 ? <CustomerEmptyState title={title === "Waitlist history" ? "No waitlist history yet" : "No active waitlists"} description={empty} /> : <div className="customer-waitlist-grid">{entries.map((entry) => {
    const event = entry.event;
    if (!event) return null;
    const position = entry.queuePosition ?? entry.position;
    return <Card as="article" className="customer-waitlist-card" key={entry.id}>
      <PosterImage src={event.content?.posterUrl || eventPosterArtwork(event)} alt="" />
      <div>
        <Badge tone={entry.status === "OFFERED" ? "primary" : entry.status === "FULFILLED" ? "success" : "neutral"}>{statusLabels[entry.status]}</Badge>
        <h3>{event.title}</h3>
        <p>{formatEventDate(event.date)} · {event.time}</p>
        <p>{event.venue.name}, {event.venue.city} · {entry.category.name}</p>
        {entry.status === "WAITING" && <strong>{position === 1 ? "Queue position #1 · Next in line" : `Queue position #${position}`}</strong>}
      </div>
      {entry.status === "OFFERED" && entry.offerToken && entry.offerExpiresAt
        ? <SeatOffer eventId={event.id} token={entry.offerToken} expiresAt={entry.offerExpiresAt} />
        : <ButtonLink to={`/events/${event.id}`} variant="secondary">View event</ButtonLink>}
    </Card>;
  })}</div>}</section>;
}

function SeatOffer({ eventId, token, expiresAt }: { eventId: string; token: string; expiresAt: string }) {
  const seconds = useOfferSeconds(Date.parse(expiresAt));
  return <div className="customer-waitlist-offer">
    <OfferCountdown seconds={seconds} />
    {seconds > 0 && <ButtonLink to={`/events/${eventId}?offer=${encodeURIComponent(token)}#seats`}>Open seat offer</ButtonLink>}
  </div>;
}
