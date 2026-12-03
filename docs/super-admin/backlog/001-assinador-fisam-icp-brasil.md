# Pendência 001 — Assinador FISAM com e-CNPJ A1 (ICP-Brasil, PAdES)

**Status:** pendente, não iniciado
**Registrado em:** 2026-11-30
**Escopo do produto:** assinador próprio dentro do super-admin, de uso exclusivo da Fisantech por enquanto.

## Contexto

A seção de assinatura atual (`src/lib/super-admin/signing/`) confirma a presença do administrador com TOTP (`mfa-stepup.ts`), acrescenta uma página "Assinado eletronicamente" com QR (`stamp-pdf.ts`), gera um PDF de evidência (`certificate.ts`) e guarda checksum SHA-256 e código de autenticidade em `signed_documents`.

Não há assinatura criptográfica dentro do PDF: o segredo TOTP fica no servidor e a integridade só é verificável consultando o nosso banco. Pela Lei 14.063/2020 isso é **assinatura eletrônica simples**. Serve para propostas e NDAs, não para documentos que exigem assinatura qualificada ICP-Brasil.

## Objetivo

1. Enviar e guardar com segurança o certificado **e-CNPJ A1** da Fisantech no FISAM-Tech.
2. Assinar PDFs diretamente no FISAM-Tech com esse certificado, com a assinatura **embutida e salva no PDF** (PAdES).
3. Entregar um assinador completo: preparar, assinar, armazenar, baixar e validar.

## Requisitos

### 1. Cofre do certificado A1

- Upload do `.pfx`/`.p12` e senha só por `SUPER_ADMIN`, com MFA step-up no ato.
- Na entrada, validar: cadeia até a raiz ICP-Brasil, tipo e-CNPJ, CNPJ igual ao da Fisantech (`CONTACT.cnpj`), validade e situação de revogação.
- A chave privada nunca volta ao navegador nem aparece em log, resposta de API ou backup em claro.
- Armazenamento: decidir entre (a) KMS/HSM em nuvem que importa o PFX e assina sem exportar a chave, ou (b) cifragem envelope AES-256-GCM com chave mestra fora do banco. Preferência por (a). Registrar a escolha em ADR.
- Um certificado ativo por vez; histórico dos anteriores (só metadados) para validar documentos antigos.
- Alerta de vencimento (A1 vale 1 ano) a 60, 30 e 7 dias; fluxo de substituição e de revogação imediata.
- Trilha (`writeAudit`): upload, ativação, substituição, revogação e cada uso.

### 2. Assinatura PAdES embutida

- Ordem obrigatória: preparar o PDF (página visual, QR, código de autenticidade) **antes** de assinar. Qualquer alteração depois invalida a assinatura; o fluxo atual carimba por último e precisa mudar.
- Assinatura CMS no PDF (ETSI EN 319 142), seguindo a política de assinatura ICP-Brasil: mínimo **AD-RB**; meta **AD-RT** com carimbo de tempo de ACT credenciada.
- Atributo signing-certificate-v2 e OID da política no CMS; algoritmo SHA-256 com RSA.
- Segunda assinatura no mesmo PDF por atualização incremental, sem quebrar a primeira.
- MFA step-up continua como controle de acesso: registra **quem na Fisantech** disparou a assinatura com o e-CNPJ.
- Opções de implementação: biblioteca própria (`@signpdf/signpdf` com placeholder + `pkijs` para o CMS) ou SDK/serviço especializado (ex.: Lacuna, BRy). Decidir em ADR.

### 3. Validação

- A página pública de validação passa a ler a assinatura embutida: integridade, cadeia ICP-Brasil, LCR/OCSP, política e carimbo de tempo.
- Mostrar titular (razão social e CNPJ), emissor, data e nível da assinatura, além do código e QR atuais.
- Indicar o verificador oficial: https://validar.iti.gov.br.

### 4. Produto "Assinador FISAM"

- Tela no super-admin: enviar PDF, escolher nível (simples com MFA ou qualificada com e-CNPJ), pré-visualizar, assinar, baixar e listar documentos.
- Nomear os níveis com clareza e nunca chamar a assinatura simples de ICP-Brasil.
- Exclusivo Fisantech: sem multi-inquilino e sem certificados de clientes nesta fase.

## Limite importante

O e-CNPJ assina **em nome da empresa**. O Atestado Técnico e Termo de Responsabilidade do REP-P (FISAM Time, Portaria 671, art. 89) exige assinatura qualificada de **pessoa física** (responsável técnico e responsável legal, e-CPF). Este assinador com e-CNPJ **não cobre o Atestado**. Ele cobre propostas, contratos e documentos da empresa, e serve de base para comprovantes e AFD do REP-P. O suporte a e-CPF (token A3 ou certificado em nuvem de PSC) fica para uma fase seguinte.

## Critérios de aceite

- [ ] PDF assinado aprovado em https://validar.iti.gov.br como assinatura qualificada ICP-Brasil, com a política indicada.
- [ ] Adobe Acrobat Reader mostra a assinatura válida e a cadeia confiável (com raízes ICP-Brasil instaladas).
- [ ] Alterar um byte do PDF assinado faz a validação falhar.
- [ ] A chave privada não é recuperável pelo banco, pelos logs ou pela API.
- [ ] Certificado vencido ou revogado bloqueia novas assinaturas com mensagem clara.
- [ ] Toda assinatura e toda operação no certificado aparecem na trilha com operador e horário.
- [ ] Testes automatizados de assinatura, adulteração e validação (`vitest`), com certificado de teste, nunca o real.

## Fora de escopo agora

- Uso por clientes ou venda do assinador.
- Assinatura por pessoa física (e-CPF), necessária para o Atestado do REP-P.
- Assinatura em lote automatizada para comprovantes e AFD do FISAM Time (projeto próprio).

## Segurança

O `.pfx`, a senha e qualquer chave derivada nunca entram no Git, em `.env` versionado, em fixtures ou em testes.
