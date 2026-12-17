import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const activities = await prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    return NextResponse.json({ activities });
  } catch (error) {
    console.error("Erro ao listar atividades:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar o histórico de atividades." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, target, detail } = body;

    if (!action || !target) {
      return NextResponse.json(
        { error: "Ação e alvo são obrigatórios." },
        { status: 400 }
      );
    }

    const activity = await prisma.activityLog.create({
      data: {
        action: String(action),
        target: String(target),
        detail: detail ? String(detail) : null,
      },
    });

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error) {
    console.error("Erro ao registrar atividade:", error);
    return NextResponse.json(
      { error: "Não foi possível registrar a atividade." },
      { status: 500 }
    );
  }
}
