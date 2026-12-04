import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Flame,
  FolderArchive,
  GitBranch,
  ImageOff,
  LayoutGrid,
  Maximize2,
  Terminal,
  X,
} from 'lucide-react';
import { FIREBASE_PROJECT_INFO } from '../lib/firebase';
import type { SiteConfig } from '../types';

interface FirebaseGuideViewProps {
  config: SiteConfig | null;
}

interface VisualStep {
  id: number;
  number: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  instructions: string[];
  command?: string;
  commandLabel?: string;
  note: string;
}

const VISUAL_STEPS: VisualStep[] = [
  {
    id: 1,
    number: '01',
    title: 'Extrair o arquivo .ZIP do GitHub e abrir a pasta',
    subtitle: 'Prepare a pasta do seu site no computador antes de enviar para o Firebase',
    imageSrc: '/src/assets/images/firebase_step_zip_1796391754703.jpg',
    imageAlt: 'Explorador de arquivos extraindo projeto ZIP do GitHub e terminal aberto na pasta',
    instructions: [
      'Clique com o botão direito no arquivo .zip que você baixou do GitHub e escolha "Extrair tudo".',
      'Abra a pasta extraída: verifique se dentro dela existe um arquivo package.json (projeto React/Vite) ou apenas index.html (site HTML puro).',
      'Abra o terminal (Prompt de Comando, PowerShell ou Terminal) dentro dessa pasta.',
    ],
    command: 'cd C:\\Downloads\\seu-projeto-github\nnpm install\nnpm run build',
    commandLabel: 'Se o projeto tiver package.json (React/Vite), rode primeiro:',
    note: 'O comando npm run build cria a pasta dist/ com os arquivos prontos do seu site. Se o seu ZIP já for só index.html + CSS + JS sem package.json, você não precisa rodar npm run build.',
  },
  {
    id: 2,
    number: '02',
    title: 'Criar o projeto no painel do Firebase (Console)',
    subtitle: 'Acesse console.firebase.google.com com sua conta Google',
    imageSrc: '/src/assets/images/firebase_step_console_1796391754290.jpg',
    imageAlt: 'Tela de criação de projeto no console do Firebase selecionando Web Hosting',
    instructions: [
      'Entre em https://console.firebase.google.com e clique em "Adicionar projeto" (Create a project).',
      'Digite o nome do seu projeto (exemplo: meu-site-br), avance e conclua a criação.',
      'No menu lateral esquerdo do painel criado, clique em Criação (Build) → Hosting e depois em "Vamos começar".',
    ],
    note: 'O plano gratuito Spark do Firebase já inclui 10 GB de armazenamento e certificado SSL (cadeado HTTPS) automático para o seu site.',
  },
  {
    id: 3,
    number: '03',
    title: 'Instalar a CLI e configurar a pasta no terminal (firebase init)',
    subtitle: 'Diga ao Firebase qual pasta contém os arquivos do seu site',
    imageSrc: '/src/assets/images/firebase_step_cli_1796391755129.jpg',
    imageAlt: 'Terminal executando npm run build e firebase init selecionando a pasta dist',
    instructions: [
      'Instale a ferramenta oficial do Firebase no seu computador (só precisa fazer uma vez).',
      'Faça login na sua conta Google pelo terminal com firebase login.',
      'Execute firebase init hosting na pasta do projeto e escolha o projeto que você criou no Passo 02.',
      'Quando perguntar "What do you want to use as your public directory?", digite dist (se usou React/Vite) ou . (se o index.html já estiver na raiz).',
      'Quando perguntar "Configure as a single-page app?", responda y (Sim) para React/Vite ou n (Não) para HTML comum.',
    ],
    command: 'npm install -g firebase-tools\nfirebase login\nfirebase init hosting',
    commandLabel: 'Comandos no terminal dentro da pasta do projeto:',
    note: 'Atenção: se o terminal perguntar "File dist/index.html already exists. Overwrite?", responda N (Não), senão ele apaga o seu site!',
  },
  {
    id: 4,
    number: '04',
    title: 'Publicar o site no ar com firebase deploy',
    subtitle: 'Em segundos o Firebase envia sua pasta e gera o link funcionando',
    imageSrc: '/src/assets/images/firebase_step_deploy_1796391755202.jpg',
    imageAlt: 'Pipeline de publicação enviando a pasta dist para o Firebase Hosting com link web.app ativo',
    instructions: [
      'Rode o comando firebase deploy --only hosting no mesmo terminal.',
      'Aguarde o envio dos arquivos da pasta dist/ para os servidores CDN do Google.',
      'No final aparecerá a mensagem "Deploy complete!" e o endereço Hosting URL (ex: https://meu-site-br.web.app).',
      'Clique ou abra esse link no navegador para ver seu site funcionando online.',
    ],
    command: 'firebase deploy --only hosting',
    commandLabel: 'Comando para publicar ou atualizar o site:',
    note: 'Sempre que alterar o código depois, basta rodar npm run build e depois firebase deploy --only hosting para atualizar o site.',
  },
  {
    id: 5,
    number: '05',
    title: 'Conectar seu domínio .com.br do Registro.br no Firebase',
    subtitle: 'Troque o link .web.app pelo seu domínio próprio com HTTPS',
    imageSrc: '/src/assets/images/firebase_step_domain_1796391756400.jpg',
    imageAlt: 'Painel de zona DNS do Registro.br conectado ao Custom Domain do Firebase Hosting com SSL ativo',
    instructions: [
      'No painel do Firebase Hosting, clique em "Adicionar domínio personalizado" e digite seu domínio (ex: seudominio.com.br).',
      'O Firebase vai mostrar um registro TXT de verificação e os registros A (ou CNAME para www).',
      'Entre no Registro.br → Meus Domínios → DNS → Modo Avançado (Editar Zona) e cole exatamente os registros que o Firebase pediu.',
      'Aguarde a propagação (15 minutos a 2 horas) até o Firebase ativar o cadeado SSL verde automaticamente.',
    ],
    note: 'Lembrando: o Firebase Hosting hospeda a parte visual do site (pasta dist/). Se o seu projeto tiver banco de dados, no Firebase você usa o Cloud Firestore em vez do arquivo SQLite.',
  },
];

const GITHUB_STEPS: VisualStep[] = [
  {
    id: 101,
    number: '01',
    title: 'Criar repositório no GitHub e enviar os arquivos pelo navegador',
    subtitle: 'Você faz tudo pelo navegador do celular Android sem precisar digitar comandos',
    imageSrc: '/src/assets/images/github_fb_step_repo_1796401309642.jpg',
    imageAlt: 'Tela do GitHub Add file Upload files mostrando pasta .github/workflows, src, package.json, firebase.json e .firebaserc',
    instructions: [
      'Acesse github.com pelo navegador do celular (ou app GitHub) e toque em "+" → New repository (Novo repositório).',
      'Dê um nome (exemplo: meu-site-firebase) e crie o repositório.',
      'Toque em "uploading an existing file" (ou Add file → Upload files) e envie os arquivos deste projeto, garantindo que a pasta .github/workflows/firebase-hosting.yml, firebase.json e .firebaserc estejam juntos.',
      'No final da página, toque no botão verde "Commit changes" para salvar.',
    ],
    note: 'Este projeto já vem com o arquivo .github/workflows/firebase-hosting.yml, firebase.json e .firebaserc configurados para você.',
  },
  {
    id: 102,
    number: '02',
    title: 'Gerar a chave JSON no Console do Firebase (Contas de Serviço)',
    subtitle: 'Essa chave autoriza o GitHub a publicar o site no seu Firebase Hosting',
    imageSrc: '/src/assets/images/github_fb_step_key_1796401309684.jpg',
    imageAlt: 'Tela Configurações do Projeto no Firebase em Contas de serviço clicando em Gerar nova chave privada JSON',
    instructions: [
      `Abra console.firebase.google.com no celular e entre no projeto ${FIREBASE_PROJECT_INFO.projectId}.`,
      'Toque no ícone de engrenagem (ao lado de Visão geral do projeto) → Configurações do projeto.',
      'Abra a aba "Contas de serviço" (Service Accounts).',
      'Toque no botão "Gerar nova chave privada" (Generate new private key) e confirme para baixar o arquivo .json no seu celular.',
    ],
    note: 'Nunca envie esse arquivo .json como arquivo público no repositório; ele vai apenas na área secreta (Secrets) no próximo passo.',
  },
  {
    id: 103,
    number: '03',
    title: 'Colar a chave nos Secrets do seu repositório no GitHub',
    subtitle: 'Guarde a chave com segurança para o robô do GitHub usar no deploy',
    imageSrc: '/src/assets/images/github_fb_step_secret_1796401310569.jpg',
    imageAlt: 'Configurações do repositório GitHub em Secrets and variables Actions adicionando FIREBASE_SERVICE_ACCOUNT',
    instructions: [
      'Abra o arquivo .json que você baixou no Passo 02, selecione todo o texto de dentro dele e copie.',
      'No seu repositório do GitHub, toque em Settings (Configurações) → Secrets and variables → Actions.',
      'Toque em "New repository secret".',
      'No campo Name digite exatamente: FIREBASE_SERVICE_ACCOUNT',
      'No campo Secret cole todo o conteúdo JSON copiado e toque em "Add secret".',
    ],
    command: 'FIREBASE_SERVICE_ACCOUNT',
    commandLabel: 'Nome exato do Secret que você deve criar no GitHub:',
    note: 'Confira se o nome ficou exatamente FIREBASE_SERVICE_ACCOUNT em maiúsculas para o workflow encontrar sua chave.',
  },
  {
    id: 104,
    number: '04',
    title: 'Acompanhar o robô do GitHub publicar e abrir o site na web',
    subtitle: 'O GitHub faz o npm run build sozinho e libera o seu site no Firebase Hosting',
    imageSrc: '/src/assets/images/github_fb_step_action_1796401310449.jpg',
    imageAlt: 'Pipeline do GitHub Actions com todos os passos verdes publicando no link web.app do Firebase Hosting',
    instructions: [
      'No seu repositório do GitHub, toque na aba "Actions" no menu superior.',
      'Se o workflow ainda não tiver rodado, clique em "Deploy para Firebase Hosting" → "Run workflow" (ou faça qualquer edição no repositório).',
      'Em cerca de 1 minuto todos os passos ficam verdes (Checkout → Install → Build dist → Deploy to Firebase Hosting).',
      `Pronto! Abra ${FIREBASE_PROJECT_INFO.hostingUrl} no navegador do celular e seu site já estará no ar com banco Firestore funcionando.`,
    ],
    note: 'Daqui para frente, toda vez que você atualizar qualquer arquivo no GitHub, ele recompila e publica a nova versão automaticamente no Firebase Hosting.',
  },
];

const GITHUB_EXISTING_STEPS: VisualStep[] = [
  {
    id: 201,
    number: '01',
    title: 'Não precisa criar outro repositório: só adicionar 3 arquivos nele',
    subtitle: 'Seu código que já está no GitHub continua igual; você só acrescenta a ponte com o Firebase',
    imageSrc: '/src/assets/images/github_existing_firebase_files_1796401941802.jpg',
    imageAlt: 'Repositório já existente no GitHub recebendo apenas os 3 arquivos firebase.json, .firebaserc e .github/workflows/firebase-hosting.yml',
    instructions: [
      'Abra o repositório onde o seu site já está salvo no GitHub.',
      'Você NÃO precisa apagar nem criar um novo repositório.',
      'Você vai adicionar apenas 3 arquivos nele: firebase.json, .firebaserc e .github/workflows/firebase-hosting.yml (os 3 textos prontos para copiar estão logo abaixo no final desta página).',
    ],
    note: 'Se o seu projeto existente for HTML/CSS/JS puro (sem package.json), basta trocar "dist" por "." no firebase.json e remover as linhas npm install / npm run build do workflow.',
  },
  {
    id: 202,
    number: '02',
    title: 'Criar os 3 arquivos direto pelo navegador do GitHub (Create new file)',
    subtitle: 'Toque em Add file → Create new file dentro do seu repositório existente',
    imageSrc: '/src/assets/images/github_existing_create_file_1796401941355.jpg',
    imageAlt: 'Tela Create new file no repositório existente do GitHub digitando .github/workflows/firebase-hosting.yml e clicando em Commit changes',
    instructions: [
      'Dentro da tela inicial do seu repositório no GitHub, toque em "Add file" → "Create new file".',
      'No campo "Name your file...", digite exatamente: .github/workflows/firebase-hosting.yml (quando você digita a barra "/", o GitHub cria as pastas .github e workflows automaticamente!).',
      'Cole o conteúdo do workflow, toque em "Commit changes" e confirme na branch main.',
      'Repita o processo clicando em "Add file" → "Create new file" para criar o arquivo firebase.json e depois o arquivo .firebaserc.',
    ],
    command: '.github/workflows/firebase-hosting.yml',
    commandLabel: 'Digite exatamente esse nome ao criar o arquivo no GitHub:',
    note: 'O processo dos próximos passos (chave JSON do Firebase e Secret no GitHub) é exatamente o mesmo.',
  },
  {
    id: 203,
    number: '03',
    title: 'Gerar a chave JSON no Console do Firebase (Contas de Serviço)',
    subtitle: 'Mesmo procedimento: autorizar seu repositório a publicar no Firebase',
    imageSrc: '/src/assets/images/github_fb_step_key_1796401309684.jpg',
    imageAlt: 'Tela Configurações do Projeto no Firebase em Contas de serviço clicando em Gerar nova chave privada JSON',
    instructions: [
      `Entre em console.firebase.google.com no celular e abra o projeto ${FIREBASE_PROJECT_INFO.projectId}.`,
      'Toque na engrenagem → Configurações do projeto → aba "Contas de serviço".',
      'Toque em "Gerar nova chave privada" e salve o arquivo .json no celular.',
    ],
    note: 'Guarde essa chave apenas para colar no Secret do GitHub no passo seguinte.',
  },
  {
    id: 204,
    number: '04',
    title: 'Colar a chave nos Secrets do repositório que já existe',
    subtitle: 'Settings → Secrets and variables → Actions → New repository secret',
    imageSrc: '/src/assets/images/github_fb_step_secret_1796401310569.jpg',
    imageAlt: 'Configurações do repositório GitHub adicionando o secret FIREBASE_SERVICE_ACCOUNT',
    instructions: [
      'No seu repositório existente no GitHub, entre em Settings → Secrets and variables → Actions.',
      'Toque em "New repository secret".',
      'Em Name coloque FIREBASE_SERVICE_ACCOUNT e em Secret cole todo o texto do arquivo .json baixado.',
      'Toque em "Add secret".',
    ],
    command: 'FIREBASE_SERVICE_ACCOUNT',
    commandLabel: 'Nome exato do Secret:',
    note: 'Esse Secret fica criptografado e invisível para qualquer visitante do seu GitHub.',
  },
  {
    id: 205,
    number: '05',
    title: 'Rodar na aba Actions e abrir seu site no Firebase Hosting',
    subtitle: 'O GitHub lê os 3 arquivos que você adicionou e coloca o site no ar',
    imageSrc: '/src/assets/images/github_fb_step_action_1796401310449.jpg',
    imageAlt: 'Pipeline do GitHub Actions com todos os passos verdes publicando no link web.app do Firebase Hosting',
    instructions: [
      'Abra a aba "Actions" do seu repositório existente no GitHub.',
      'Veja o workflow "Deploy para Firebase Hosting" executar e ficar todo verde.',
      `Abra ${FIREBASE_PROJECT_INFO.hostingUrl} no navegador do celular para ver o site publicado.`,
    ],
    note: 'Qualquer mudança futura que você fizer nesse repositório dispara um novo deploy automático.',
  },
];

export const FirebaseGuideView: React.FC<FirebaseGuideViewProps> = ({ config }) => {
  const [guideMode, setGuideMode] = useState<'github-existing' | 'github-new' | 'terminal'>(
    'github-existing'
  );
  const [viewMode, setViewMode] = useState<'wizard' | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadedId, setDownloadedId] = useState<number | null>(null);
  const [zoomedStep, setZoomedStep] = useState<VisualStep | null>(null);

  const domain = config?.domain || 'meudominio.com.br';
  const activeSteps =
    guideMode === 'github-existing'
      ? GITHUB_EXISTING_STEPS
      : guideMode === 'github-new'
        ? GITHUB_STEPS
        : VISUAL_STEPS;

  const githubWorkflowYaml = `name: Deploy para Firebase Hosting

on:
  push:
    branches:
      - main

jobs:
  build_and_deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm install --ignore-scripts
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '\${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '\${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
          projectId: ${FIREBASE_PROJECT_INFO.projectId}`;

  const firebaseJsonExample = `{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}`;

  const firebasercExample = `{
  "projects": {
    "default": "${FIREBASE_PROJECT_INFO.projectId}"
  }
}`;

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const getImageFileName = (step: VisualStep): string => {
    const prefix =
      guideMode === 'github-existing'
        ? 'repositorio-existente-firebase'
        : guideMode === 'github-new'
          ? 'github-firebase'
          : 'terminal-firebase';
    return `passo-${step.number}-${prefix}.jpg`;
  };

  const downloadSingleImage = async (step: VisualStep) => {
    const filename = getImageFileName(step);
    try {
      const response = await fetch(step.imageSrc);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      const link = document.createElement('a');
      link.href = step.imageSrc;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setDownloadedId(step.id);
    setTimeout(() => setDownloadedId((prev) => (prev === step.id ? null : prev)), 1800);
  };

  const downloadAllImages = async () => {
    setDownloadingAll(true);
    try {
      for (const step of activeSteps) {
        await downloadSingleImage(step);
        await new Promise((r) => setTimeout(r, 300));
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  const renderStepCard = (step: VisualStep) => {
    const imgBroken = failedImages[step.id];

    return (
      <article
        key={step.id}
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono font-semibold text-amber-700 tabular-nums">
              Passo {step.number} de 0{activeSteps.length}
            </div>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">{step.title}</h3>
            <p className="mt-0.5 text-sm text-slate-600">{step.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZoomedStep(step)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Ampliar
            </button>
            <button
              type="button"
              onClick={() => downloadSingleImage(step)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {downloadedId === step.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {downloadedId === step.id ? 'Baixada!' : 'Baixar Imagem'}
            </button>
          </div>
        </div>

        <div className="bg-slate-100 border-b border-slate-200">
          {imgBroken ? (
            <div className="aspect-video w-full flex flex-col items-center justify-center p-8 text-center bg-slate-50">
              <ImageOff className="w-8 h-8 text-slate-400 mb-2" />
              <div className="text-sm font-medium text-slate-700">{step.title}</div>
              <div className="text-xs text-slate-500 mt-1 max-w-md">{step.imageAlt}</div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setZoomedStep(step)}
              className="w-full block text-left cursor-zoom-in"
              title="Toque para ampliar a imagem"
            >
              <img
                src={step.imageSrc}
                alt={step.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((prev) => ({ ...prev, [step.id]: true }))}
                className="w-full aspect-video object-cover block"
              />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          <ol className="space-y-2.5 text-sm text-slate-700">
            {step.instructions.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums mt-0.5">
                  {i + 1}.
                </span>
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ol>

          {step.command && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">{step.commandLabel}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(step.command!, `cmd-${step.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === `cmd-${step.id}` ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === `cmd-${step.id}` ? 'Copiado' : 'Copiar comandos'}
                </button>
              </div>
              <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
                <code>{step.command}</code>
              </pre>
            </div>
          )}

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Importante:</strong> {step.note}
          </div>
        </div>
      </article>
    );
  };

  const currentStep = activeSteps[Math.min(activeIndex, activeSteps.length - 1)];

  const deployReadyCommands = `npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting`;

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Projeto já preparado para Firebase Hosting + Banco Firestore
            </div>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              Pronto para Publicar no Projeto {FIREBASE_PROJECT_INFO.projectId}
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-3xl">
              Já criei os arquivos <span className="font-mono text-slate-900">firebase.json</span>, <span className="font-mono text-slate-900">.firebaserc</span>, <span className="font-mono text-slate-900">firestore.rules</span> e conectei o banco Firestore + Login Google neste site. Para publicar na web, baixe o projeto e rode os 4 comandos abaixo no seu computador.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(deployReadyCommands, 'deploy-now')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedId === 'deploy-now' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId === 'deploy-now' ? 'Comandos Copiados' : 'Copiar Comandos de Deploy'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="font-semibold text-slate-700">ID do Projeto Firebase</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {FIREBASE_PROJECT_INFO.projectId}
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="font-semibold text-slate-700">Link onde o site vai abrir</div>
            <div className="mt-1 font-mono text-sm font-semibold text-blue-700 break-all">
              {FIREBASE_PROJECT_INFO.hostingUrl}
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="font-semibold text-slate-700">Pasta publicada no deploy</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
              dist/ (gerada pelo npm run build)
            </div>
          </div>
        </div>

        <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
          <code>{deployReadyCommands}</code>
        </pre>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 shrink-0">
              {guideMode === 'terminal' ? (
                <Flame className="w-5 h-5" />
              ) : (
                <GitBranch className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                {guideMode === 'github-existing'
                  ? 'Seu Projeto Já Está no GitHub? Veja os 5 Passos com Imagens'
                  : guideMode === 'github-new'
                    ? 'Subir Projeto Novo no GitHub e Publicar no Firebase'
                    : 'Como Hospedar seu Site (.ZIP do GitHub) no Firebase via Terminal'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-3xl">
                {guideMode === 'github-existing'
                  ? `Você não precisa criar outro repositório: basta adicionar os 3 arquivos abaixo no repositório que já existe e salvar a chave nos Secrets para publicar em ${FIREBASE_PROJECT_INFO.hostingUrl}.`
                  : guideMode === 'github-new'
                    ? `Siga os 4 passos ilustrados abaixo para criar o repositório no navegador do celular e conectar ao Firebase Hosting (${FIREBASE_PROJECT_INFO.hostingUrl}).`
                    : `Siga os 5 passos visuais abaixo para pegar o arquivo .zip do GitHub, gerar a pasta pronta e publicar no Firebase Hosting com seu domínio ${domain}.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={downloadingAll}
              onClick={downloadAllImages}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingAll
                ? 'Baixando imagens...'
                : `Baixar Todas as Imagens (${activeSteps.length})`}
            </button>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setGuideMode('github-existing');
                  setActiveIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  guideMode === 'github-existing'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                Já Está no GitHub
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuideMode('github-new');
                  setActiveIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  guideMode === 'github-new'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                Subir ZIP Novo
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuideMode('terminal');
                  setActiveIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  guideMode === 'terminal'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                Via Terminal / PC
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Ver Todos ({activeSteps.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('wizard')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'wizard'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Um por Vez
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'wizard' && (
          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeSteps.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    idx === activeIndex
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {step.number}. {step.title.split(' ').slice(0, 2).join(' ')}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <button
                type="button"
                disabled={activeIndex === activeSteps.length - 1}
                onClick={() => setActiveIndex((i) => Math.min(activeSteps.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Próximo
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {viewMode === 'wizard' ? (
        renderStepCard(currentStep)
      ) : (
        <div className="space-y-6">{activeSteps.map((step) => renderStepCard(step))}</div>
      )}

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="p-2 bg-slate-100 rounded-lg text-slate-700 shrink-0">
            <FolderArchive className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {guideMode === 'terminal'
                ? 'Arquivo firebase.json gerado na raiz do seu projeto'
                : 'Os 3 arquivos para copiar e colar no seu repositório do GitHub'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {guideMode === 'terminal'
                ? 'É este arquivo que diz ao Firebase para publicar a pasta dist quando você rodar firebase deploy.'
                : 'No seu repositório do GitHub, toque em Add file → Create new file para cada um dos 3 arquivos abaixo.'}
            </p>
          </div>
        </div>

        {guideMode !== 'terminal' ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-slate-900">
                  1) .github/workflows/firebase-hosting.yml
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(githubWorkflowYaml, 'copy-yml')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {copiedId === 'copy-yml' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'copy-yml' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
                <code>{githubWorkflowYaml}</code>
              </pre>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-900">
                    2) firebase.json
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(firebaseJsonExample, 'copy-fbjson')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'copy-fbjson' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === 'copy-fbjson' ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
                  <code>{firebaseJsonExample}</code>
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-900">
                    3) .firebaserc
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(firebasercExample, 'copy-fbrc')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'copy-fbrc' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === 'copy-fbrc' ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
                  <code>{firebasercExample}</code>
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleCopy(firebaseJsonExample, 'bottom-cfg')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedId === 'bottom-cfg' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'bottom-cfg' ? 'Copiado' : 'Copiar firebase.json'}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
              <code>{firebaseJsonExample}</code>
            </pre>
          </div>
        )}
      </section>

      {zoomedStep && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setZoomedStep(null)}
        >
          <div
            className="max-w-5xl w-full bg-white rounded-xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-mono font-semibold text-amber-700">
                  Passo {zoomedStep.number}
                </div>
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {zoomedStep.title}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadSingleImage(zoomedStep)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar Imagem
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedStep(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                  aria-label="Fechar visualização"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <img
              src={zoomedStep.imageSrc}
              alt={zoomedStep.imageAlt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain bg-slate-100 block"
            />
          </div>
        </div>
      )}
    </div>
  );
};
