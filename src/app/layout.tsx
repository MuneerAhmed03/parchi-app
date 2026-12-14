import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SessionProvider } from "@/context/SessionProvider";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const pencilFont = localFont({
  src: [
    { path: "./fonts/Kalam-Regular.ttf", weight: "400" },
    { path: "./fonts/Kalam-Bold.ttf", weight: "700" },
  ],
  variable: "--font-pencil",
  style: "normal",
});

export const metadata: Metadata = {
  title: "Parchi! · Last Bench",
  description: "Play a four-player card matching game with friends.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        className={`
          ${pencilFont.variable} ${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}
      >
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
