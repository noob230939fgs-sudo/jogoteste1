export const DEFAULT_QUESTIONS = [
  { id: 'q-001', text: 'Qual é seu maior sonho?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-002', text: 'Se pudesse jantar com qualquer pessoa, viva ou morta, quem seria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-003', text: 'Qual superpoder você escolheria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-004', text: 'Qual foi o melhor conselho que já recebeu?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-005', text: 'Se ganhasse na loteria, qual a primeira coisa que faria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-006', text: 'Qual lugar do mundo você mais gostaria de conhecer?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-007', text: 'Qual livro ou filme mudou sua forma de pensar?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-008', text: 'Se pudesse voltar no tempo, qual conselho daria para seu eu mais novo?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-009', text: 'Qual sua maior conquista até hoje?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-010', text: 'O que te faz sorrir mesmo nos piores dias?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-011', text: 'Se pudesse dominar qualquer habilidade instantaneamente, qual seria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-012', text: 'Qual memória da infância você mais valoriza?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() }
];

export function getDefaultQuestions() {
  return DEFAULT_QUESTIONS.map(q => ({ ...q }));
}
