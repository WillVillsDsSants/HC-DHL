"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await signIn("credentials", {
      redirect: false,
      email,
      password
    });

    setLoading(false);
    if (res?.error) {
      setError("E-mail ou senha inválidos.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at 50% 0%, rgba(212,5,17,0.12), transparent 60%), var(--bg-base)"
      }}
    >
      <form onSubmit={handleSubmit} className="card" style={{ width: 380 }}>
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: "var(--accent-400)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              marginBottom: 14
            }}
          >
            DP
          </div>
          <h1 style={{ fontSize: "1.3rem", margin: 0 }}>Dinâmica de Presença</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: 6 }}>
            Controle de presença e faltas operacionais
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            E-mail
            <input
              className="input"
              style={{ width: "100%", marginTop: 6 }}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Senha
            <input
              className="input"
              style={{ width: "100%", marginTop: 6 }}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && (
            <div style={{ color: "var(--negative)", fontSize: "0.8rem" }}>{error}</div>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </div>

        <p style={{ color: "var(--text-tertiary)", fontSize: "0.72rem", marginTop: 20 }}>
          Acesso restrito. Usuários são criados por um administrador do sistema.
        </p>
      </form>
    </div>
  );
}
