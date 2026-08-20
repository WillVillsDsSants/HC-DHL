import "./globals.css";
import Providers from "@/components/Providers";

// Este app é 100% autenticado e depende de sessão/cookies em toda página —
// não faz sentido (e quebra o build) tentar pré-renderizar como estático.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dinâmica de Presença | Controle Operacional",
  description: "Sistema de acompanhamento de presença e faltas operacionais"
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
