import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Recebe a OS do formulário público e grava no banco pelo servidor.
// Assim o navegador do dentista só conversa com o nosso próprio site: se a rede
// da clínica (antivírus, firewall, DNS) bloquear o endereço do Supabase, a OS
// chega do mesmo jeito. Antes dava "TypeError: Failed to fetch".

const texto = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const opcional = (v: unknown, max = 2000) => {
  const t = texto(v, max);
  return t ? t : null;
};
const data = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const uuid = (v: unknown) =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null;
const erro = (msg: string, status = 400) => NextResponse.json({ ok: false, erro: msg }, { status });

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const linhas: unknown[] = Array.isArray(b?.linhas) ? b.linhas : [];
  if (!linhas.length || linhas.length > 20) return erro("Pedido inválido.");

  const registros = [];
  for (const l of linhas as Record<string, unknown>[]) {
    const id = uuid(l.id);
    const os_id = uuid(l.os_id);
    const paciente_nome = texto(l.paciente_nome, 200);
    const dentista_nome = texto(l.dentista_nome, 200);
    const tipo_trabalho = texto(l.tipo_trabalho, 2000);
    const dentes = Array.isArray(l.dentes) ? l.dentes.filter((d) => typeof d === "string").map((d) => d.slice(0, 10)).slice(0, 64) : [];
    if (!id || !os_id || !paciente_nome || !dentista_nome || !tipo_trabalho) return erro("Preencha os campos obrigatórios.");
    registros.push({
      id,
      os_id,
      paciente_nome,
      dentista_nome,
      tipo_trabalho,
      dentes,
      quem_preencheu: opcional(l.quem_preencheu, 200),
      instalacao_agendada: data(l.instalacao_agendada),
      plataforma_envio: opcional(l.plataforma_envio, 100),
      observacoes: opcional(l.observacoes, 4000),
      material: opcional(l.material, 300),
      cor_restauracao: opcional(l.cor_restauracao, 100),
      prazo_desejado: data(l.prazo_desejado),
    });
  }

  // Se o dentista apertar "Enviar" de novo (ex.: a internet caiu na resposta), não duplica.
  const { data: jaExiste } = await supabaseAdmin.from("pedidos").select("id").in("id", registros.map((r) => r.id));
  const novos = registros.filter((r) => !(jaExiste ?? []).some((e) => e.id === r.id));
  if (novos.length) {
    const { error } = await supabaseAdmin.from("pedidos").insert(novos);
    if (error) {
      console.error("Falha ao gravar OS:", error);
      return erro("Não consegui gravar a OS no banco. Tente de novo em instantes.", 500);
    }
  }
  return NextResponse.json({ ok: true, ids: registros.map((r) => r.id) });
}
