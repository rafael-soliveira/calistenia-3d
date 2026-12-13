export const EXERCISES = [
  {
    id: 'pushup',
    name: 'Flexão de braço',
    short: 'Flexão',
    group: 'Empurrar',
    equipment: 'Só peso corporal',
    sets: 3,
    reps: '10–20',
    repsNote: 'reps',
    rest: 90,
    level: 'Iniciante',
    summary: 'O empurrar horizontal fundamental. Base para flexão declinada e archer, e opção de regressão quando precisar.',
    muscles: ['Peito', 'Tríceps', 'Ombros', 'Core'],
    viewer: { clip: 'pushup', props: [], highlight: ['chest', 'arms', 'core'] },
    cues: [
      { t: 'Corpo em linha', d: 'Contraia glúteo e abdômen: cabeça, quadril e calcanhares alinhados.' },
      { t: 'Mãos sob os ombros', d: 'Palmas um pouco além da largura dos ombros, dedos à frente.' },
      { t: 'Desça até quase o chão', d: 'Cotovelos a ~45° do tronco; peito a dois dedos do chão.' },
      { t: 'Empurre o chão', d: 'Suba até estender os cotovelos, sem deixar o quadril cair.' }
    ],
    errors: [
      'Quadril caindo ou subindo.',
      'Cotovelos 90° para os lados.',
      'Amplitude curta, sem descer o peito.'
    ]
  },
  {
    id: 'bulgarian',
    name: 'Agachamento búlgaro',
    short: 'Búlgaro',
    group: 'Pernas',
    equipment: 'Cadeira ou sofá',
    sets: 3,
    reps: '8–12',
    repsNote: 'por perna',
    rest: 90,
    level: 'Intermediário',
    summary: 'Unilateral pesado para quadríceps e glúteo, com grande demanda de equilíbrio e estabilidade de quadril.',
    muscles: ['Quadríceps', 'Glúteo', 'Posterior', 'Core'],
    viewer: { clip: 'bulgarian', props: ['bench'], highlight: ['legs', 'glutes'] },
    cues: [
      { t: 'Pé de trás elevado', d: 'Apoie o peito do pé no assento de uma cadeira ou sofá estável, com o pé da frente à frente do quadril.' },
      { t: 'Desça vertical', d: 'Flexione o joelho da frente levando o quadril para baixo, não para a frente.' },
      { t: 'Joelho alinhado', d: 'O joelho acompanha a direção do pé; não deixe cair para dentro.' },
      { t: 'Empurre o chão', d: 'Suba empurrando o chão com o pé da frente, sem ajudar com o pé de trás.' }
    ],
    errors: [
      'Passada curta demais, sobrecarregando o joelho.',
      'Tronco muito inclinado à frente.',
      'Joelho da frente entrando para dentro.'
    ]
  },
  {
    id: 'decline-pushup',
    name: 'Flexão declinada',
    short: 'Flexão declinada',
    group: 'Empurrar',
    equipment: 'Cadeira ou sofá',
    sets: 3,
    reps: '8–15',
    repsNote: 'reps',
    rest: 90,
    level: 'Intermediário',
    summary: 'Flexão com os pés elevados: aumenta a carga nos ombros e na parte superior do peito.',
    muscles: ['Peito', 'Ombros', 'Tríceps', 'Core'],
    viewer: { clip: 'decline-pushup', props: ['bench'], highlight: ['chest', 'shoulders', 'arms'] },
    cues: [
      { t: 'Corpo em linha', d: 'Contraia glúteo e abdômen: cabeça, quadril e calcanhares alinhados.' },
      { t: 'Mãos sob os ombros', d: 'Palmas um pouco além da largura dos ombros, dedos apontando à frente.' },
      { t: 'Desça em 2 s', d: 'Cotovelos a ~45° do tronco; desça até o peito quase tocar o chão.' },
      { t: 'Empurre o chão', d: 'Suba empurrando o chão até estender os cotovelos, sem deixar o quadril cair.' }
    ],
    errors: [
      'Quadril caindo ou subindo durante a repetição.',
      'Cotovelos abertos 90° para os lados.',
      'Cabeça projetada à frente (queixo no peito).'
    ]
  },
  {
    id: 'pike-pushup',
    name: 'Flexão pike (HSPU progressivo)',
    short: 'Pike push-up',
    group: 'Empurrar',
    equipment: 'Só peso corporal',
    sets: 3,
    reps: '6–10',
    repsNote: 'reps',
    rest: 120,
    level: 'Intermediário',
    summary: 'Empurrar vertical com o peso do corpo: pré-requisito para handstand push-up e ombros fortes.',
    muscles: ['Ombros', 'Tríceps', 'Peito superior', 'Core'],
    viewer: { clip: 'pike-pushup', props: ['floor'], highlight: ['shoulders', 'arms'] },
    cues: [
      { t: 'Quadril alto', d: 'Pés e mãos no chão, quadril para cima formando um "V" invertido.' },
      { t: 'Olhe entre as mãos', d: 'Cabeça neutra, olhando para o chão entre as mãos.' },
      { t: 'Desça a cabeça', d: 'Flexione os cotovelos levando o topo da cabeça em direção ao chão.' },
      { t: 'Cotovelos a ~45°', d: 'Cotovelos apontam para trás e levemente para fora (~45° do tronco), nem colados nem abertos 90° para os lados.' }
    ],
    errors: [
      'Quadril baixo, transformando em flexão normal.',
      'Cotovelos abrindo 90° para os lados.',
      'Descer além do controle da cervical.'
    ]
  },
  {
    id: 'pistol',
    name: 'Pistol squat assistido',
    short: 'Pistol assistido',
    group: 'Pernas',
    equipment: 'Apoio firme (batente, encosto de cadeira)',
    sets: 3,
    reps: '6–10',
    repsNote: 'por perna',
    rest: 90,
    level: 'Intermediário',
    summary: 'Agachamento unilateral com apoio: constrói força de perna e equilíbrio para o pistol livre.',
    muscles: ['Quadríceps', 'Glúteo', 'Adutores', 'Core'],
    viewer: { clip: 'pistol', props: ['support'], highlight: ['legs', 'glutes'] },
    cues: [
      { t: 'Apoio leve', d: 'Use as mãos só para equilíbrio; a força deve vir da perna de apoio.' },
      { t: 'Perna livre à frente', d: 'Estenda a outra perna à frente, mantendo o pé longe do chão.' },
      { t: 'Desça com controle', d: 'Flexione o joelho de apoio levando o quadril para trás e para baixo.' },
      { t: 'Calcanhar no chão', d: 'Mantenha o calcanhar apoiado; se levantar, reduza a profundidade.' }
    ],
    errors: [
      'Sentar no apoio em vez de usar a perna.',
      'Joelho entrando para dentro.',
      'Levantar o calcanhar da perna de apoio.'
    ]
  },
  {
    id: 'archer-pushup',
    name: 'Flexão archer',
    short: 'Flexão archer',
    group: 'Empurrar',
    equipment: 'Só peso corporal',
    sets: 3,
    reps: '8–12',
    repsNote: 'total',
    rest: 90,
    level: 'Avançado',
    summary: 'Flexão unilateral assistida: prepara para a flexão com um braço e aumenta muito a carga por lado.',
    muscles: ['Peito', 'Tríceps', 'Ombros', 'Core'],
    viewer: { clip: 'archer-pushup', props: ['floor'], highlight: ['chest', 'arms'] },
    cues: [
      { t: 'Mãos bem abertas', d: 'Uma mão sob o ombro, a outra bem afastada para o lado.' },
      { t: 'Desça para um lado', d: 'Flexione o braço do lado da carga e leve o peito em direção a essa mão.' },
      { t: 'Braço reto', d: 'O braço oposto permanece quase estendido, como um arco.' },
      { t: 'Empurre de volta', d: 'Suba empurrando com o peito e o braço flexionado, sem girar o quadril.' }
    ],
    errors: [
      'Girar o tronco e transformar em flexão normal.',
      'Dobrar o braço que deveria ficar estendido.',
      'Amplitude curta no lado da carga.'
    ]
  },
  {
    id: 'glute-bridge',
    name: 'Ponte de glúteo unilateral',
    short: 'Ponte unilateral',
    group: 'Pernas',
    equipment: 'Só peso corporal',
    sets: 3,
    reps: '10–12',
    repsNote: 'por perna',
    rest: 60,
    level: 'Iniciante',
    summary: 'Extensão de quadril unilateral: glúteo e posterior, com baixa demanda de joelho.',
    muscles: ['Glúteo', 'Posterior', 'Core'],
    viewer: { clip: 'glute-bridge', props: ['floor'], highlight: ['glutes', 'legs'] },
    cues: [
      { t: 'Um pé no chão', d: 'Apoie um pé com o joelho dobrado; a outra perna fica estendida.' },
      { t: 'Empurre com o calcanhar', d: 'Suba o quadril empurrando o chão com o calcanhar do pé apoiado.' },
      { t: 'Contraia o glúteo', d: 'No topo, contraia o glúteo por 2 s, sem arquear a lombar.' },
      { t: 'Desça controlado', d: 'Desça sem deixar o quadril tocar o chão de uma vez.' }
    ],
    errors: [
      'Arquear a lombar em vez de estender o quadril.',
      'Empurrar com a ponta dos pés.',
      'Deixar o quadril cair para um lado.'
    ]
  },
  {
    id: 'hollow-hold',
    name: 'Hollow hold',
    short: 'Hollow hold',
    group: 'Core',
    equipment: 'Só peso corporal',
    sets: 3,
    reps: '30–40 s',
    repsNote: 'segundos',
    rest: 60,
    level: 'Intermediário',
    summary: 'Isometria de core que ensina a manter o corpo rígido em pranchas, handstand e barras.',
    muscles: ['Abdômen', 'Oblíquos', 'Flexores de quadril'],
    viewer: { clip: 'hollow', props: ['floor'], highlight: ['core'] },
    cues: [
      { t: 'Lombar no chão', d: 'Aperte o abdômen e pressione a lombar contra o chão.' },
      { t: 'Costelas para baixo', d: 'Puxe as costelas em direção ao quadril (bracing).' },
      { t: 'Braços e pernas longe', d: 'Estenda braços e pernas, mantendo a lombar colada no chão.' },
      { t: 'Respire curto', d: 'Respire de forma curta e constante, sem soltar o abdômen.' }
    ],
    errors: [
      'Lombar arqueada (espaço embaixo).',
      'Prender a respiração.',
      'Levantar braços e pernas além do que consegue controlar.'
    ]
  },
  {
    id: 'arm-circles',
    name: 'Círculos de ombro',
    short: 'Círculos de ombro',
    group: 'Aquecimento',
    equipment: 'Nenhum',
    sets: 2,
    reps: '10',
    repsNote: 'por direção',
    rest: 30,
    level: 'Iniciante',
    summary: 'Mobilidade de ombro para aquecer a articulação antes de empurrar e puxar.',
    muscles: ['Ombros', 'Manguito rotador'],
    viewer: { clip: 'arm-circles', props: [], highlight: ['shoulders'] },
    cues: [
      { t: 'Braços abertos', d: 'Estenda os braços na altura dos ombros.' },
      { t: 'Círculos pequenos', d: 'Comece com círculos pequenos e vá aumentando a amplitude.' },
      { t: 'Sem dor', d: 'Se sentir dor no ombro, reduza o círculo ou pare.' },
      { t: 'Tronco firme', d: 'Não balance o tronco para acompanhar os braços.' }
    ],
    errors: [
      'Círculos grandes demais e rápidos no início.',
      'Encolher os ombros.',
      'Forçar amplitude com dor.'
    ]
  }
];

export const EXERCISE_MAP = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export function getExercise(id) {
  return EXERCISE_MAP[id] || null;
}

export const WARMUP = [
  { id: 'arm-circles', label: '2 × 10 círculos de ombro' },
  { id: 'wrist', label: '1 min mobilidade de punho' }
];

/** Rough session length: 8 min warm-up + (40 s of work + rest) per set, rounded to 5 min. */
export function estimateMinutes(ids) {
  const sec = ids.map(getExercise).filter(Boolean).reduce((a, e) => a + e.sets * (40 + e.rest), 0);
  const min = Math.round((sec / 60 + 8) / 5) * 5;
  return `${min - 5}–${min + 5} min`;
}
