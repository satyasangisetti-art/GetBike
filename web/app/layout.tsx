import "./globals.css";
export const metadata = {
  title: "GetBike | Ride Anywhere, Anytime.",
  description: "Discover local pedal bicycles across India.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
