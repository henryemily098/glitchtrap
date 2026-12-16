import { Montserrat } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
    >
      <body
        className={`${montserrat.variable} antialiased`}
      >
        <NextTopLoader 
          color="#a855f7" // Warna ungu neon khas Glitchtrap (Tailwind purple-500)
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false} // Matikan spinner bundar biar persis YouTube yang cuma garis
          easing="ease"
          speed={200}
          shadow="0 0 10px #a855f7,0 0 5px #a855f7" // Efek glow neon
        />
        {children}
      </body>
    </html>
  );
}