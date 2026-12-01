import type { Exercise } from "./types";

// Animações em public/animacoes/<id>/ (0.jpg início, 1.jpg fim), tiradas do
// Free Exercise DB (domínio público). Quadros conferidos um a um em 26/10/2026.
export const exercises: Exercise[] = [
  // Plano antigo, A: Empurrar (alguns seguem nos treinos do personal)
  {
    id: "supino-reto-halteres",
    nome: "Supino reto com halteres",
    grupos: ["peito", "triceps", "ombro"],
    tipo: "composto",
    animacao: { origem: "Dumbbell_Bench_Press" },
    dicas: [
      "Escápulas encaixadas para trás e para baixo, peito alto.",
      "Desça os halteres até a linha do peito, cotovelos a cerca de 45° do tronco.",
      "Pés firmes no chão e glúteo no banco o tempo todo.",
    ],
    erroComum: "Abrir os cotovelos a 90° do corpo, o que sobrecarrega o ombro.",
    alternativaId: "supino-inclinado-maquina",
  },
  {
    id: "supino-inclinado-maquina",
    nome: "Supino inclinado na máquina",
    grupos: ["peito", "ombro", "triceps"],
    tipo: "composto",
    animacao: { origem: "Leverage_Incline_Chest_Press" },
    dicas: [
      "Ajuste o banco para a pegada ficar na altura do meio do peito.",
      "Empurre sem travar totalmente os cotovelos no topo.",
      "Volte devagar, em cerca de 2 segundos.",
    ],
    erroComum: "Tirar as costas do encosto para empurrar mais peso.",
    alternativaId: "supino-inclinado-halteres",
  },
  {
    id: "desenvolvimento-halteres",
    nome: "Desenvolvimento com halteres sentado",
    grupos: ["ombro", "triceps"],
    tipo: "composto",
    animacao: { origem: "Dumbbell_Shoulder_Press" },
    dicas: [
      "Banco quase reto (80 a 90°), lombar apoiada.",
      "Comece com os halteres na altura das orelhas.",
      "Suba até quase estender os braços, sem bater os halteres.",
    ],
    erroComum: "Arquear muito a lombar para conseguir subir a carga.",
  },
  {
    id: "elevacao-lateral",
    nome: "Elevação lateral com halteres",
    grupos: ["ombro"],
    tipo: "isolado",
    animacao: { origem: "Side_Lateral_Raise" },
    dicas: [
      "Cotovelos levemente flexionados durante todo o movimento.",
      "Suba até a altura dos ombros, não mais.",
      "Carga leve e controle na descida; aqui o peso é pequeno mesmo.",
    ],
    erroComum: "Balançar o corpo e usar o trapézio para jogar o peso.",
  },
  {
    id: "crucifixo-maquina",
    nome: "Crucifixo na máquina (voador)",
    grupos: ["peito"],
    tipo: "isolado",
    animacao: { origem: "Butterfly" },
    dicas: [
      "Ajuste o banco para as pegadas ficarem na altura do peito.",
      "Feche os braços como se abraçasse uma árvore.",
      "Abra só até sentir o peito alongar, sem forçar o ombro.",
    ],
    erroComum: "Abrir demais os braços e jogar o ombro para frente.",
  },
  {
    id: "triceps-corda",
    nome: "Tríceps na polia com corda",
    grupos: ["triceps"],
    tipo: "isolado",
    animacao: { origem: "Triceps_Pushdown_-_Rope_Attachment" },
    dicas: [
      "Cotovelos colados ao corpo e parados.",
      "No final, afaste as pontas da corda para os lados.",
      "Volte até o antebraço passar um pouco da horizontal.",
    ],
    erroComum: "Mexer os cotovelos e usar o peso do corpo para descer a corda.",
    alternativaId: "triceps-testa-barra-w",
  },

  // Plano antigo, B: Puxar
  {
    id: "puxada-frontal",
    nome: "Puxada frontal na polia",
    grupos: ["costas", "biceps"],
    tipo: "composto",
    animacao: { origem: "Wide-Grip_Lat_Pulldown" },
    dicas: [
      "Pegada um pouco mais aberta que os ombros.",
      "Puxe a barra até a parte de cima do peito, peito em direção à barra.",
      "Pense em levar os cotovelos para baixo e para trás.",
    ],
    erroComum: "Jogar o tronco muito para trás e puxar com o embalo.",
    alternativaId: "remada-maquina-neutra",
  },
  {
    id: "remada-baixa",
    nome: "Remada baixa sentada (triângulo)",
    grupos: ["costas", "biceps"],
    tipo: "composto",
    animacao: { origem: "Seated_Cable_Rows" },
    dicas: [
      "Coluna neutra e tronco quase parado.",
      "Puxe o triângulo até a altura do umbigo.",
      "Junte as escápulas no final e segure 1 segundo.",
    ],
    erroComum: "Balançar o tronco para frente e para trás a cada repetição.",
    alternativaId: "remada-maquina-neutra",
  },
  {
    id: "remada-unilateral",
    nome: "Remada unilateral com halter (serrote)",
    grupos: ["costas", "biceps"],
    tipo: "composto",
    animacao: { origem: "One-Arm_Dumbbell_Row" },
    dicas: [
      "Mão e joelho do mesmo lado apoiados no banco, costas retas.",
      "Puxe o halter em direção ao quadril, não ao peito.",
      "Desça até alongar bem as costas.",
    ],
    erroComum: "Girar o tronco para subir o halter.",
  },
  {
    id: "face-pull",
    nome: "Face pull na polia",
    grupos: ["ombro", "costas"],
    tipo: "isolado",
    animacao: { origem: "Face_Pull" },
    dicas: [
      "Polia na altura do rosto, corda com pegada por cima.",
      "Puxe em direção ao rosto abrindo as mãos para os lados.",
      "Cotovelos altos, na linha dos ombros.",
    ],
    erroComum: "Usar carga demais e puxar com a lombar.",
  },
  {
    id: "rosca-direta-halteres",
    nome: "Rosca direta com halteres",
    grupos: ["biceps"],
    tipo: "isolado",
    animacao: { origem: "Dumbbell_Bicep_Curl" },
    dicas: [
      "Cotovelos parados ao lado do corpo.",
      "Suba girando a palma para cima.",
      "Desça até estender quase todo o braço.",
    ],
    erroComum: "Balançar o tronco para ajudar a subir.",
    alternativaId: "rosca-polia-baixa",
  },
  {
    id: "rosca-martelo",
    nome: "Rosca martelo",
    grupos: ["biceps"],
    tipo: "isolado",
    animacao: { origem: "Hammer_Curls" },
    dicas: [
      "Palmas viradas uma para a outra o tempo todo.",
      "Cotovelos colados ao corpo.",
      "Pode alternar os braços se a carga estiver pesada.",
    ],
    erroComum: "Levar o cotovelo para frente no final da subida.",
  },

  // Plano antigo, C: Perna
  {
    id: "leg-press",
    nome: "Leg press 45°",
    grupos: ["quadriceps", "gluteo"],
    tipo: "composto",
    animacao: { origem: "Leg_Press" },
    dicas: [
      "Pés na largura dos ombros, no meio da plataforma.",
      "Desça até onde a lombar continua encostada no banco.",
      "Não trave os joelhos no topo.",
    ],
    erroComum: "Descer demais e tirar o quadril do banco.",
    alternativaId: "agachamento-goblet",
  },
  {
    id: "agachamento-goblet",
    nome: "Agachamento goblet com halter",
    grupos: ["quadriceps", "gluteo", "core"],
    tipo: "composto",
    animacao: { origem: "Goblet_Squat" },
    dicas: [
      "Segure o halter colado ao peito, cotovelos para baixo.",
      "Desça empurrando o quadril para trás e os joelhos para fora.",
      "Tronco alto e calcanhares no chão.",
    ],
    erroComum: "Deixar os joelhos caírem para dentro na subida.",
  },
  {
    id: "stiff-halteres",
    nome: "Stiff com halteres",
    grupos: ["posterior", "gluteo"],
    tipo: "composto",
    animacao: { origem: "Stiff-Legged_Dumbbell_Deadlift" },
    dicas: [
      "Joelhos levemente flexionados e parados.",
      "Leve o quadril para trás, halteres raspando nas coxas.",
      "Desça até sentir a parte de trás da coxa alongar, coluna reta.",
    ],
    erroComum: "Arredondar as costas para descer mais.",
    alternativaId: "mesa-flexora",
  },
  {
    id: "cadeira-extensora",
    nome: "Cadeira extensora",
    grupos: ["quadriceps"],
    tipo: "isolado",
    animacao: { origem: "Leg_Extensions" },
    dicas: [
      "Joelho alinhado com o eixo da máquina.",
      "Estenda a perna e segure 1 segundo em cima.",
      "Desça devagar, sem deixar o peso bater.",
    ],
    erroComum: "Chutar o peso e perder o controle na descida.",
  },
  {
    id: "mesa-flexora",
    nome: "Mesa flexora",
    grupos: ["posterior"],
    tipo: "isolado",
    animacao: { origem: "Lying_Leg_Curls" },
    dicas: [
      "Joelho logo depois da borda do banco.",
      "Quadril colado no banco durante todo o movimento.",
      "Suba até perto do glúteo e desça controlando.",
    ],
    erroComum: "Levantar o quadril para ajudar a subir o peso.",
  },
  {
    id: "panturrilha-em-pe",
    nome: "Panturrilha em pé na máquina",
    grupos: ["panturrilha"],
    tipo: "isolado",
    animacao: { origem: "Standing_Calf_Raises" },
    dicas: [
      "Ponta dos pés na borda, calcanhar livre.",
      "Desça até alongar bem e suba o máximo possível.",
      "Pause 1 segundo em cima.",
    ],
    erroComum: "Fazer meio movimento, rápido e quicando.",
    alternativaId: "panturrilha-leg-press",
  },
  {
    id: "panturrilha-leg-press",
    nome: "Panturrilha no leg press",
    grupos: ["panturrilha"],
    tipo: "isolado",
    animacao: { origem: "Calf_Press_On_The_Leg_Press_Machine" },
    dicas: [
      "Só a ponta dos pés na parte de baixo da plataforma.",
      "Joelhos estendidos, sem travar.",
      "Empurre com a ponta dos pés e volte alongando.",
    ],
    erroComum: "Destravar a trava de segurança sem firmeza nos pés.",
  },
  {
    id: "prancha",
    nome: "Prancha abdominal",
    grupos: ["core"],
    tipo: "isolado",
    animacao: { origem: "Plank", estatica: true },
    dicas: [
      "Cotovelos embaixo dos ombros.",
      "Corpo em linha reta da cabeça aos calcanhares.",
      "Contraia abdômen e glúteo e respire normalmente.",
    ],
    erroComum: "Deixar o quadril cair ou subir demais.",
  },

  // Plano antigo, D: Superior completo + braços (usados pelo assistente e pelos famosos)
  {
    id: "supino-inclinado-halteres",
    nome: "Supino inclinado com halteres",
    grupos: ["peito", "ombro", "triceps"],
    tipo: "composto",
    animacao: { origem: "Incline_Dumbbell_Press" },
    dicas: [
      "Banco a cerca de 30°.",
      "Desça os halteres até a parte de cima do peito.",
      "Escápulas encaixadas, como no supino reto.",
    ],
    erroComum: "Inclinar demais o banco e transformar em exercício de ombro.",
    alternativaId: "supino-inclinado-maquina",
  },
  {
    id: "remada-maquina-neutra",
    nome: "Remada na máquina (pegada neutra)",
    grupos: ["costas", "biceps"],
    tipo: "composto",
    animacao: { origem: "Leverage_Iso_Row" },
    dicas: [
      "Peito apoiado no encosto, se a máquina tiver.",
      "Puxe levando os cotovelos para trás, rente ao corpo.",
      "Volte até alongar as costas, sem soltar o peso.",
    ],
    erroComum: "Tirar o peito do apoio para puxar com o tronco.",
    alternativaId: "remada-baixa",
  },
  {
    id: "rosca-scott-maquina",
    nome: "Rosca Scott na máquina",
    grupos: ["biceps"],
    tipo: "isolado",
    animacao: { origem: "Machine_Preacher_Curls" },
    dicas: [
      "Axilas encaixadas no topo do apoio.",
      "Desça até quase estender, sem relaxar no final.",
      "Suba sem tirar os cotovelos do apoio.",
    ],
    erroComum: "Estender totalmente e soltar o peso embaixo, forçando o cotovelo.",
    alternativaId: "rosca-polia-baixa",
  },
  {
    id: "triceps-testa-barra-w",
    nome: "Tríceps testa com barra W",
    grupos: ["triceps"],
    tipo: "isolado",
    animacao: { origem: "EZ-Bar_Skullcrusher" },
    dicas: [
      "Braços apontando para o teto, cotovelos fechados.",
      "Dobre só os cotovelos, levando a barra até perto da testa.",
      "Carga moderada: o cotovelo agradece.",
    ],
    erroComum: "Abrir os cotovelos para os lados.",
    alternativaId: "triceps-corda",
  },
  {
    id: "rosca-polia-baixa",
    nome: "Rosca na polia baixa",
    grupos: ["biceps"],
    tipo: "isolado",
    animacao: { origem: "Standing_Biceps_Cable_Curl" },
    dicas: [
      "Fique um passo à frente da polia.",
      "Cotovelos parados ao lado do corpo.",
      "A polia mantém tensão o tempo todo: controle a descida.",
    ],
    erroComum: "Inclinar o corpo para trás para subir.",
  },
  {
    id: "triceps-frances-halter",
    nome: "Tríceps francês sentado com halter",
    grupos: ["triceps"],
    tipo: "isolado",
    animacao: { origem: "Seated_Triceps_Press" },
    dicas: [
      "Sente com a lombar apoiada.",
      "Cotovelos apontando para cima, perto da cabeça.",
      "Desça o halter atrás da cabeça e suba estendendo os braços.",
    ],
    erroComum: "Arquear a lombar e abrir os cotovelos.",
  },
  // Exercícios dos treinos do personal (dezembro/2026)
  {
    id: "flexao-de-braco",
    nome: "Flexão de braço",
    grupos: ["peito", "triceps", "ombro", "core"],
    tipo: "composto",
    animacao: { origem: "Pushups" },
    semCarga: true,
    dicas: [
      "Mãos um pouco mais abertas que os ombros, corpo reto da cabeça aos pés.",
      "Desça até o peito quase encostar no chão, cotovelos a cerca de 45° do tronco.",
      "Se não sair 10 com boa forma, apoie os joelhos ou as mãos num banco.",
    ],
    erroComum: "Deixar o quadril cair e arquear a lombar.",
    alternativaId: "supino-maquina-sentado",
  },
  {
    id: "passada",
    nome: "Passada (avanço caminhando)",
    grupos: ["quadriceps", "gluteo", "posterior"],
    tipo: "composto",
    animacao: { origem: "Bodyweight_Walking_Lunge" },
    dicas: [
      "Passo largo à frente e desça até o joelho de trás quase tocar o chão.",
      "Tronco em pé e joelho da frente apontando para a ponta do pé.",
      "Empurre com o calcanhar da frente para dar o próximo passo.",
    ],
    erroComum: "Passo curto demais, que joga o joelho da frente muito à frente do pé.",
    alternativaId: "afundo-halteres",
  },
  {
    id: "flexao-pernas-bola",
    nome: "Flexão de pernas na bola",
    grupos: ["posterior", "gluteo", "core"],
    tipo: "isolado",
    animacao: { origem: "Ball_Leg_Curl" },
    semCarga: true,
    dicas: [
      "Deitado de costas, calcanhares em cima da bola e braços abertos no chão.",
      "Suba o quadril e mantenha ele alto durante toda a série.",
      "Puxe a bola com os calcanhares em direção ao glúteo e volte devagar.",
    ],
    erroComum: "Deixar o quadril cair a cada repetição.",
    alternativaId: "mesa-flexora",
  },
  {
    id: "supino-maquina-sentado",
    nome: "Supino na máquina sentado",
    grupos: ["peito", "triceps", "ombro"],
    tipo: "composto",
    animacao: { origem: "Machine_Bench_Press" },
    dicas: [
      "Ajuste o banco para as pegadas ficarem na linha do meio do peito.",
      "Costas e cabeça apoiadas, escápulas para trás.",
      "Empurre sem travar os cotovelos e volte em cerca de 2 segundos.",
    ],
    erroComum: "Tirar as costas do encosto para empurrar mais peso.",
    alternativaId: "supino-reto-halteres",
  },
  {
    id: "salto-na-caixa",
    nome: "Salto na caixa",
    grupos: ["quadriceps", "gluteo", "panturrilha"],
    tipo: "composto",
    animacao: { origem: "Box_Jump_Multiple_Response" },
    semCarga: true,
    dicas: [
      "Caixa baixa no começo (30 a 40 cm). A altura vem com o tempo.",
      "Salte com os dois pés e aterrisse suave, joelhos flexionados.",
      "Desça da caixa andando, um pé de cada vez, e só então salte de novo.",
    ],
    erroComum: "Pular de volta para o chão de costas, o que força o tendão de Aquiles.",
    alternativaId: "agachamento-halteres",
  },
  {
    id: "crucifixo-inverso-halteres",
    nome: "Crucifixo inverso com halteres",
    grupos: ["ombro", "costas"],
    tipo: "isolado",
    animacao: { origem: "Seated_Bent-Over_Rear_Delt_Raise" },
    dicas: [
      "Tronco inclinado à frente, quase paralelo ao chão, costas retas.",
      "Cotovelos levemente flexionados; abra os braços para os lados.",
      "Suba até a linha dos ombros e desça devagar. Carga leve.",
    ],
    erroComum: "Subir o tronco junto com os braços para jogar o peso.",
    alternativaId: "face-pull",
  },
  {
    id: "cadeira-abdutora",
    nome: "Cadeira abdutora",
    grupos: ["gluteo"],
    tipo: "isolado",
    animacao: { origem: "Thigh_Abductor" },
    dicas: [
      "Com o corpo inclinado à frente (como o personal pediu), o glúteo trabalha mais.",
      "Abra as pernas até o fim do movimento e segure 1 segundo.",
      "Volte devagar, sem deixar as placas baterem.",
    ],
    erroComum: "Fazer rápido e com embalo, sem controlar a volta.",
  },
  {
    id: "agachamento-hack",
    nome: "Agachamento no hack",
    grupos: ["quadriceps", "gluteo"],
    tipo: "composto",
    animacao: { origem: "Hack_Squat" },
    dicas: [
      "Costas e cabeça apoiadas, pés na largura dos ombros no meio da plataforma.",
      "Desça até as coxas ficarem pelo menos paralelas à plataforma.",
      "Suba empurrando com o pé inteiro, sem travar os joelhos no topo.",
    ],
    erroComum: "Tirar os calcanhares da plataforma ou deixar os joelhos fecharem para dentro.",
    alternativaId: "leg-press",
  },
  {
    id: "pulldown",
    nome: "Pulldown (braços estendidos)",
    grupos: ["costas"],
    tipo: "isolado",
    animacao: { origem: "Straight-Arm_Pulldown" },
    dicas: [
      "Em pé, de frente para a polia alta, tronco levemente inclinado à frente.",
      "Braços quase estendidos: leve a barra (ou corda) até as coxas num arco.",
      "Sinta as costas puxando; volte devagar até a altura dos olhos.",
    ],
    erroComum: "Dobrar os cotovelos e transformar o movimento num tríceps.",
    alternativaId: "puxada-frontal",
  },
  {
    id: "remada-baixa-supinada",
    nome: "Remada baixa pegada supinada",
    grupos: ["costas", "biceps"],
    tipo: "composto",
    animacao: { origem: "Seated_Cable_Rows" },
    dicas: [
      "Barra reta com as palmas para cima, na largura dos ombros.",
      "Coluna neutra; puxe a barra até o umbigo levando os cotovelos para trás.",
      "Junte as escápulas no final e volte alongando as costas.",
    ],
    erroComum: "Balançar o tronco para frente e para trás a cada repetição.",
    alternativaId: "remada-baixa",
  },
  {
    id: "panturrilha-sentado",
    nome: "Panturrilha sentado",
    grupos: ["panturrilha"],
    tipo: "isolado",
    animacao: { origem: "Seated_Calf_Raise" },
    dicas: [
      "Apoio sobre o joelho e só a ponta dos pés na plataforma.",
      "Desça o calcanhar o máximo que der para alongar.",
      "Suba até a ponta dos pés e segure 1 segundo no topo.",
    ],
    erroComum: "Fazer meia repetição, quicando no meio do movimento.",
    alternativaId: "panturrilha-em-pe",
  },
  {
    id: "agachamento-halteres",
    nome: "Agachamento com halteres nos ombros",
    grupos: ["quadriceps", "gluteo"],
    tipo: "composto",
    animacao: { origem: "Dumbbell_Squat" },
    dicas: [
      "Um halter em cada ombro, cotovelos à frente e tronco em pé.",
      "Pés na largura dos ombros, pontas levemente para fora.",
      "Desça até as coxas ficarem paralelas ao chão e suba pelo calcanhar.",
    ],
    erroComum: "Deixar o tronco cair à frente e os calcanhares saírem do chão.",
    alternativaId: "agachamento-goblet",
  },
  {
    id: "tiro-esteira",
    nome: "Tiro na esteira",
    grupos: [],
    tipo: "composto",
    animacao: { origem: "Running_Treadmill" },
    cardio: true,
    dicas: [
      "Ajuste a velocidade antes de começar e corra forte por 1 minuto.",
      "Forte, mas controlado: você não consegue conversar, mas não perde a passada.",
      "Para descer, reduza a velocidade antes de pisar nas laterais.",
    ],
    erroComum: "Segurar no apoio da esteira durante o tiro.",
  },
  {
    id: "elevacao-pelvica",
    nome: "Elevação pélvica na máquina",
    grupos: ["gluteo", "posterior"],
    tipo: "composto",
    animacao: { origem: "Barbell_Hip_Thrust" },
    dicas: [
      "Parte de cima das costas no apoio e pés firmes, joelhos a 90° no topo.",
      "Suba o quadril até o corpo ficar reto do ombro ao joelho e aperte o glúteo.",
      "Queixo levemente para dentro; não arqueie a lombar para subir mais.",
    ],
    erroComum: "Empurrar com a lombar em vez do glúteo.",
    alternativaId: "stiff-halteres",
  },
  {
    id: "triceps-pulley",
    nome: "Tríceps pulley (barra)",
    grupos: ["triceps"],
    tipo: "isolado",
    animacao: { origem: "Triceps_Pushdown" },
    dicas: [
      "Cotovelos colados ao corpo e parados durante toda a série.",
      "Empurre a barra até estender os braços e volte até a altura do peito.",
      "Tronco levemente à frente, sem usar o peso do corpo.",
    ],
    erroComum: "Abrir os cotovelos e empurrar com o ombro.",
    alternativaId: "triceps-corda",
  },
  {
    id: "afundo-halteres",
    nome: "Afundo com halteres",
    grupos: ["quadriceps", "gluteo", "posterior"],
    tipo: "composto",
    animacao: { origem: "Dumbbell_Lunges" },
    dicas: [
      "Halteres ao lado do corpo e tronco em pé.",
      "Dê um passo à frente e desça até o joelho de trás quase tocar o chão.",
      "Volte empurrando com o calcanhar da frente e troque de perna.",
    ],
    erroComum: "Joelho da frente fechando para dentro na descida.",
    alternativaId: "passada",
  },
];

export const exercisesById: Record<string, Exercise> = Object.fromEntries(
  exercises.map((e) => [e.id, e]),
);

export function getExercise(id: string): Exercise | undefined {
  return exercisesById[id];
}

// --- Exercício livre (plano do usuário com exercício fora do catálogo) ---

/** Itens do plano com exercício que não está no app usam "livre:<nome>". */
export const PREFIXO_LIVRE = "livre:";

export const ehLivre = (id: string) => id.startsWith(PREFIXO_LIVRE);

export const idLivre = (nome: string) => `${PREFIXO_LIVRE}${nome.trim().slice(0, 60)}`;

/** Exercício do catálogo ou, se for livre, um exercício só com o nome (sem animação nem dicas). */
export function exercicioOuLivre(id: string): Exercise | undefined {
  const ex = getExercise(id);
  if (ex || !ehLivre(id)) return ex;
  return {
    id,
    nome: id.slice(PREFIXO_LIVRE.length) || "Exercício",
    grupos: [],
    tipo: "composto",
    animacao: { origem: "" },
    dicas: [],
    erroComum: "",
  };
}

/** Nome para mostrar em qualquer tela (catálogo, livre ou id cru). */
export function nomeDoExercicio(id: string): string {
  return exercicioOuLivre(id)?.nome ?? id;
}
