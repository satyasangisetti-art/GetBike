import Script from "next/script";
import { Bike } from "lucide-react";
export default function Home() {
  return (
    <>
      <header />
      <main>
        <p className="flex justify-center gap-3 py-16">
          <Bike /> Loading bicycles…
        </p>
        <div className="error" role="alert" />
      </main>
      <dialog>
        <button className="close" aria-label="Close" data-act="close">
          ×
        </button>
        <section />
      </dialog>
      <footer>
        GetBike · Ride Anywhere, Anytime. · Pedal bicycles · Demo payments only
        <div>
          {["About", "FAQ", "Contact", "Terms", "Privacy", "Refunds"].map(
            (x) => (
              <button key={x} data-act="info" data-id={x}>
                {x}
              </button>
            ),
          )}
        </div>
      </footer>
      <Script src="/art.js" strategy="beforeInteractive" />
      <Script src="/app.js" />
    </>
  );
}
