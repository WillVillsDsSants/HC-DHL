import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getUserByEmail } from "@/lib/googleSheets";

// ⚠️ Endpoint temporário só para diagnosticar o problema de login.
// Não expõe senha nem hash completos. Remova este arquivo depois que
// o login estiver funcionando (apague app/api/debug-login inteiro).
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");
    const password = searchParams.get("password");

    if (!email) {
      return NextResponse.json({ error: "Use ?email=SEU_EMAIL&password=SUA_SENHA na URL" }, { status: 400 });
    }

    const diagnostico = {
      passo1_env_configurado: {
        APPS_SCRIPT_URL_definida: Boolean(process.env.APPS_SCRIPT_URL),
        APPS_SCRIPT_URL_termina_em_exec: (process.env.APPS_SCRIPT_URL || "").endsWith("/exec"),
        APPS_SCRIPT_API_KEY_definida: Boolean(process.env.APPS_SCRIPT_API_KEY),
        APPS_SCRIPT_API_KEY_tamanho: (process.env.APPS_SCRIPT_API_KEY || "").length
      }
    };

    let user;
    try {
      user = await getUserByEmail(email);
      diagnostico.passo2_chamada_apps_script = { sucesso: true };
    } catch (err) {
      diagnostico.passo2_chamada_apps_script = { sucesso: false, erro: err.message };
      return NextResponse.json(diagnostico);
    }

    if (!user) {
      diagnostico.passo3_usuario_encontrado = false;
      diagnostico.dica = "E-mail não encontrado na aba Usuarios_Sistema (confira espaços/maiúsculas na planilha).";
      return NextResponse.json(diagnostico);
    }

    diagnostico.passo3_usuario_encontrado = true;
    const senhaHashTexto = String(user.senhaHash || "");
    diagnostico.passo4_dados_usuario = {
      email: user.email,
      nome: user.nome,
      role: user.role,
      ativo: user.ativo,
      senhaHash_tamanho: senhaHashTexto.length,
      senhaHash_inicio: senhaHashTexto.slice(0, 4),
      parece_hash_bcrypt: /^\$2[aby]\$/.test(senhaHashTexto)
    };

    if (!user.ativo) {
      diagnostico.dica = "Usuário encontrado mas está com ATIVO diferente de TRUE na planilha.";
      return NextResponse.json(diagnostico);
    }

    if (password) {
      const isBcryptHash = /^\$2[aby]\$/.test(senhaHashTexto);
      let senhaConfere = false;
      try {
        senhaConfere = isBcryptHash
          ? await bcrypt.compare(password, senhaHashTexto)
          : password === senhaHashTexto;
      } catch (err) {
        diagnostico.passo5_senha_enviada = { erro_ao_comparar: err.message };
        return NextResponse.json(diagnostico);
      }

      diagnostico.passo5_senha_enviada = {
        tamanho: password.length,
        comparado_como: isBcryptHash ? "bcrypt" : "texto puro",
        senha_confere: senhaConfere
      };

      diagnostico.dica = senhaConfere
        ? "Tudo certo! A senha confere — se o login mesmo assim falhar no site, é outra coisa (NEXTAUTH_SECRET ou NEXTAUTH_URL na Vercel)."
        : "A senha enviada NÃO confere com a que está salva na planilha (coluna SENHA_HASH). Confira espaços/maiúsculas.";
    }

    return NextResponse.json(diagnostico);
  } catch (err) {
    // Rede de segurança final: qualquer erro inesperado volta como JSON,
    // nunca como a tela genérica de erro do navegador.
    return NextResponse.json(
      { error: "Erro inesperado no diagnóstico.", detalhe: err.message, stack: (err.stack || "").split("\n").slice(0, 5) },
      { status: 200 }
    );
  }
}
