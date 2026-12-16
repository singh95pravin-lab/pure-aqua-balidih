import "./globals.css";

export const metadata = {
  title: "Pure Aqua Balidih | Saaf Paani, Sahi Daam — 20L RO Water",
  description:
    "Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam! ₹10 plant self-pickup, ₹20 home delivery, and party or function bulk orders.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Righteous&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
