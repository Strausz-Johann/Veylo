import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const records = await prisma.encryptedCredential.findMany({
      orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json({ credentials: records });
  } catch (error) {
    console.error("Erro ao listar credenciais:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar as credenciais." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ciphertext, iv, isFavorite, vaultScope } = body;

    if (!ciphertext || !iv) {
      return NextResponse.json(
        { error: "Payload criptografado inválido." },
        { status: 400 }
      );
    }

    const record = await prisma.encryptedCredential.create({
      data: {
        ciphertext,
        iv,
        isFavorite: Boolean(isFavorite),
        vaultScope: vaultScope === "equipe" ? "equipe" : "pessoal",
      },
    });

    return NextResponse.json({ credential: record }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar credencial:", error);
    return NextResponse.json(
      { error: "Não foi possível salvar a credencial." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Nenhum item fornecido para importação." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(
      items.map(
        (item: {
          ciphertext: string;
          iv: string;
          isFavorite?: boolean;
          vaultScope?: string;
        }) =>
          prisma.encryptedCredential.create({
            data: {
              ciphertext: item.ciphertext,
              iv: item.iv,
              isFavorite: Boolean(item.isFavorite),
              vaultScope: item.vaultScope === "equipe" ? "equipe" : "pessoal",
            },
          })
      )
    );

    return NextResponse.json({ credentials: created }, { status: 201 });
  } catch (error) {
    console.error("Erro ao importar credenciais:", error);
    return NextResponse.json(
      { error: "Não foi possível importar as credenciais." },
      { status: 500 }
    );
  }
}
