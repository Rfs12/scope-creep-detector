import "./globals.css";

export const metadata = {
  title: "Scope Creep Detector",
  description: "AI-powered project scope creep analyzer",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
