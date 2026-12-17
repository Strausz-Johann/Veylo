import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const config = await prisma.vaultConfig.findUnique({
      where: { id: "default" },
    });

    if (!config) {
      return NextResponse.json({ initialized: false });
    }

    return NextResponse.json({
      initialized: true,
      config: {
        salt: config.salt,
        iterations: config.iterations,
        verifierCiphertext: config.verifierCiphertext,
        verifierIv: config.verifierIv,
        ownerName: config.ownerName,
        ownerEmail: config.ownerEmail,
        autoLockMinutes: config.autoLockMinutes,
      },
    });
  } catch (error) {
    console.error("Erro ao consultar cofre:", error);
    return NextResponse.json(
      { error: "Não foi possível consultar o estado do cofre." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      salt,
      iterations,
      verifierCiphertext,
      verifierIv,
      ownerName,
      ownerEmail,
      autoLockMinutes,
    } = body;

    if (!salt || !verifierCiphertext || !verifierIv) {
      return NextResponse.json(
        { error: "Dados criptográficos obrigatórios ausentes." },
        { status: 400 }
      );
    }

    const existing = await prisma.vaultConfig.findUnique({
      where: { id: "default" },
    });

    if (existing) {
      return NextResponse.json(
        { error: "O cofre já foi inicializado." },
        { status: 409 }
      );
    }

    const config = await prisma.vaultConfig.create({
      data: {
        id: "default",
        salt,
        iterations: typeof iterations === "number" ? iterations : 310000,
        verifierCiphertext,
        verifierIv,
        ownerName: ownerName?.trim() || "Lucas Andrade",
        ownerEmail: ownerEmail?.trim() || "lucas@kairo.tech",
        autoLockMinutes:
          typeof autoLockMinutes === "number" ? autoLockMinutes : 10,
      },
    });

    await prisma.activityLog.create({
      data: {
        action: "Cofre criado",
        target: "Veylo Cofre Inteligente",
        detail: "Criptografia zero-knowledge AES-256-GCM inicializada",
      },
    });

    return NextResponse.json({ initialized: true, config }, { status: 201 });
  } catch (error) {
    console.error("Erro ao inicializar cofre:", error);
    return NextResponse.json(
      { error: "Não foi possível inicializar o cofre." },
      { status: 500 }
    );
  }
}
