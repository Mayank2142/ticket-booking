import { useEffect, useState } from "react";
import { OfferCountdown, useOfferSeconds } from "../components/OfferCountdown";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import "./CustomerPages.css";
import "./WaitlistDemo.css";

const offerWindowMs = 15_000;

type DemoState =
  | { phase: "sold-out" | "claimed" | "released" }
  | { phase: "offered"; customer: "first" | "second"; deadline: number };

export function WaitlistDemoPage() {
  const [state, setState] = useState<DemoState>({ phase: "sold-out" });
  const seconds = useOfferSeconds(state.phase === "offered" ? state.deadline : null);

  useEffect(() => {
    if (state.phase !== "offered") return;
    const timer = window.setTimeout(() => {
      setState(state.customer === "first"
        ? { phase: "offered", customer: "second", deadline: Date.now() + offerWindowMs }
        : { phase: "released" });
    }, Math.max(0, state.deadline - Date.now()));
    return () => window.clearTimeout(timer);
  }, [state]);

  const firstHasOffer = state.phase === "offered" && state.customer === "first";
  const secondHasOffer = state.phase === "offered" && state.customer === "second";
  const message = state.phase === "sold-out" ? "Seat A1 is booked. Two customers are in line."
    : firstHasOffer ? "A booking was canceled. A1 is reserved for Asha until her offer expires."
    : secondHasOffer ? "Asha’s offer expired. The same seat is now reserved for Kabir."
    : state.phase === "claimed" ? "Kabir claimed seat A1."
    : "Both offers expired. Seat A1 is available again.";

  return <section className="customer-space waitlist-demo">
    <header className="customer-heading">
      <div>
        <h1>Sold-out waitlist demo</h1>
        <p>Watch one canceled seat move through the queue. This simulation uses 15-second offers and does not change real bookings.</p>
      </div>
      <ButtonLink to="/waitlist" variant="secondary">My waitlists</ButtonLink>
    </header>
    <Card as="section" className="waitlist-demo-show">
      <div>
        <h2>Midnight Matinee</h2>
        <p>Standard · Seat A1</p>
        <Badge tone={state.phase === "offered" ? "warning" : state.phase === "released" ? "success" : "neutral"}>
          {state.phase === "offered" ? "Reserved for an offer" : state.phase === "released" ? "Available" : "Sold out"}
        </Badge>
      </div>
      <p role="status">{message}</p>
      {state.phase === "sold-out" && <Button onClick={() => setState({ phase: "offered", customer: "first", deadline: Date.now() + offerWindowMs })}>Cancel demo booking</Button>}
    </Card>
    <section aria-labelledby="demo-queue-title" className="customer-section">
      <h2 id="demo-queue-title">Customer queue</h2>
      <div className="waitlist-demo-queue">
        <Card as="article" className="waitlist-demo-customer">
          <h3>Asha</h3>
          <p>{state.phase === "sold-out" ? "Queue position #1" : firstHasOffer ? "Seat A1 offered" : "Offer expired"}</p>
          {firstHasOffer && <OfferCountdown seconds={seconds} />}
        </Card>
        <Card as="article" className="waitlist-demo-customer">
          <h3>Kabir</h3>
          <p>{state.phase === "sold-out" ? "Queue position #2"
            : firstHasOffer ? "Queue position #1 · Next in line"
            : secondHasOffer ? "Seat A1 offered"
            : state.phase === "claimed" ? "Seat A1 claimed"
            : "Offer expired"}</p>
          {secondHasOffer && <>
            <OfferCountdown seconds={seconds} />
            <Button disabled={!seconds} onClick={() => {
              if (state.phase === "offered" && state.deadline > Date.now()) setState({ phase: "claimed" });
            }}>Claim seat as Kabir</Button>
          </>}
        </Card>
      </div>
    </section>
    {state.phase !== "sold-out" && <Button variant="secondary" onClick={() => setState({ phase: "sold-out" })}>Restart demo</Button>}
  </section>;
}
