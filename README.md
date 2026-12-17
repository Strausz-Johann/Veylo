# Veylo · Cofre Inteligente

Cofre de senhas moderno, fluido e **Zero-Knowledge**, criado como produto-irmão do **Kairo**.

## Recursos do MVP

- **Criptografia Real no Cliente (Zero-Knowledge)**: Web Crypto API nativa com `PBKDF2` (HMAC-SHA256, 310.000 iterações + salt aleatório) e `AES-256-GCM` com IV aleatório por credencial. O servidor nunca vê a Senha Mestra nem as senhas em texto puro.
- **Autenticação 2FA (TOTP) integrada**: geração real de códigos RFC 6238 de 6 dígitos com contagem regressiva de 30 segundos.
- **Dashboard Bento Grid**: Saúde do Cofre (medidor circular dinâmico), Gerador Rápido (com cálculo de entropia em bits), Acesso Rápido e Atividade Recente.
- **Busca Global (`Ctrl+K`)**, **CRUD Completo** de credenciais, **Monitor de Segurança** local e **bloqueio automático** por inatividade + limpeza da área de transferência após 30s.

## Como rodar localmente

```bash
npm install
npx prisma db push
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000), crie sua Senha Mestra (com opção de carregar 8 credenciais de demonstração já criptografadas) e explore o cofre.
