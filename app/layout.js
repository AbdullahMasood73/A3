import "./globals.css";

export const metadata = {
  title: "Property Dealer CRM",
  description: "Real Estate Lead Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
