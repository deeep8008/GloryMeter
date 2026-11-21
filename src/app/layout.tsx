import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GloryMeter — YouTube Playlist Tracker",
  description: "Track your YouTube playlist progress. Set goals, log completions, achieve glory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-background">
        {children}
      </body>
    </html>
  );
}
