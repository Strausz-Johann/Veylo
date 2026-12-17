import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const data: {
      ciphertext?: string;
      iv?: string;
      isFavorite?: boolean;
      vaultScope?: string;
    } = {};

    if (typeof body.ciphertext === "string" && typeof body.iv === "string") {
      data.ciphertext = body.ciphertext;
      data.iv = body.iv;
    }
    if (typeof body.isFavorite === "boolean") {
      data.isFavorite = body.isFavorite;
    }
    if (body.vaultScope === "pessoal" || body.vaultScope === "equipe") {
      data.vaultScope = body.vaultScope;
    }

    const updated = await prisma.encryptedCredential.update({
      where: { id },
      data,
    });

    return NextResponse.json({ credential: updated });
  } catch (error) {
    console.error("Erro ao atualizar credencial:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar a credencial." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.encryptedCredential.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Erro ao excluir credencial:", error);
    return NextResponse.json(
      { error: "Não foi possível excluir a credencial." },
      { status: 500 }
    );
  }
}
