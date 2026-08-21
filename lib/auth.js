import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getUserByEmail } from "./googleSheets";

export const authOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credenciais",
      credentials: {
        email: { label: "E-mail", type: "text" },
        password: { label: "Senha", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        let user;
        try {
          user = await getUserByEmail(credentials.email);
        } catch (err) {
          // Erro de conexão com o Apps Script (URL errada, API_KEY errada,
          // implantação não publicada, etc.) — loga no servidor (Vercel
          // Runtime Logs) para facilitar o diagnóstico.
          console.error("[auth] Falha ao consultar usuário no Apps Script:", err.message);
          return null;
        }

        if (!user || !user.ativo) return null;

        const senhaHash = String(user.senhaHash || "");

        // Senhas criadas pelo site (tela Usuários) sempre vêm com hash bcrypt
        // (começam com $2). Isso permite também o bootstrap do primeiríssimo
        // admin digitando a senha em texto puro direto na planilha, sem
        // precisar rodar nada no computador — recomendamos trocar essa senha
        // pela tela Usuários assim que conseguir logar pela primeira vez.
        const isBcryptHash = /^\$2[aby]\$/.test(senhaHash);
        const valid = isBcryptHash
          ? await bcrypt.compare(credentials.password, senhaHash)
          : credentials.password === senhaHash;

        if (!valid) return null;

        return {
          id: String(user.rowNumber),
          email: user.email,
          name: user.nome,
          role: user.role
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET
};
