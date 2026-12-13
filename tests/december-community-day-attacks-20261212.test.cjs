const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'spidey-app/app.js'), 'utf8');
const catalog = JSON.parse(
  fs.readFileSync(path.join(root, 'spidey-app/data/events.json'), 'utf8'),
).events;

const byId = new Map(catalog.map((event) => [event.id, event]));
const saturday = byId.get('2026-12-12-community-day-save-date');
const sunday = byId.get('2026-12-13-community-day-sunday');
const extended = byId.get('2026-12-12-community-day-extended-bonuses');
const news = byId.get('official-news-auto-3ecb87a52d86');

const attacks = new Map([
  ['Ninetales', 'Bola de Energia'],
  ['Ninetales de Alola', 'Água Gelada'],
  ['Empoleon', 'Hidrocanhão'],
  ['Garchomp', 'Poder da Terra'],
  ['Zoroark', 'Soco Enganador'],
  ['Hydreigon', 'Balanço Violento'],
  ['Rillaboom', 'Planta Mortal'],
  ['Cinderace', 'Queimadura Explosiva'],
  ['Inteleon', 'Hidrocanhão'],
  ['Thievul', 'Vento Congelante'],
  ['Oinkologne', 'Tapa de Lama'],
  ['Tinkaton', 'Martelo Gigatônico'],
  ['Kingambit', 'Humilhação Dividida'],
  ['Baxcalibur', 'Fúria de Glaive'],
]);

test('mantém uma única história e as três janelas oficiais existentes', () => {
  assert.ok(saturday && sunday && extended && news);
  assert.deepEqual(news.related_event_ids, [
    saturday.id,
    sunday.id,
    extended.id,
  ]);
  assert.equal(news.calendar.mode, 'hidden');
  assert.equal(news.notifications.enabled, false);
  assert.equal(saturday.source.url, 'https://pokemongo.com/pt-BR/news/community-day-december-2026');
});

test('mostra os 14 ataques oficiais em Novidades e nos detalhes operacionais', () => {
  const newsText = news.notes.join(' ');
  const publicDetails = news.news.details.join(' ');
  const detailText = [saturday, sunday, extended]
    .flatMap((event) => event.notes)
    .join(' ');

  for (const [pokemon, attack] of attacks) {
    assert.match(newsText, new RegExp(`${pokemon}[^;]+— ${attack}`));
    assert.match(publicDetails, new RegExp(`${pokemon}[^;]+— ${attack}`));
    assert.match(detailText, new RegExp(`${pokemon}[^;]+— ${attack}`));
  }

  assert.match(newsText, /12\/12 às 9h a 13\/12 às 21h locais/);
  assert.match(extended.summary, /aparições adicionais ocorrem das 9h às 21h de cada dia/);
});

test('explica o check-in oficial sem inventar tarefas comunitárias', () => {
  const officialText = [...news.news.details, ...news.notes, ...saturday.notes, ...sunday.notes].join(' ');
  assert.match(officialText, /Embaixadores da Comunidade/);
  assert.match(officialText, /Fundo Especial/);
  assert.match(officialText, /[Tt]arefas individuais não (?:foram divulgadas|foram publicadas)/);
  assert.doesNotMatch(officialText, /50 Ultra Bolas|15 Doces Raros GG|Caminhe 1 km em grupo/);
  assert.match(saturday.bonuses.join(' '), /não vale para o Incenso de Aventura Diário/);
});

test('separa as Pesquisas de Campo comunitárias da Pesquisa Temporária oficial', () => {
  const communityText = news.news.community_details.join(' ');
  assert.match(communityText, /Capture 3 Pokémon/);
  assert.match(communityText, /Capture 5 Pokémon em grupo/);
  assert.match(communityText, /Capture 50 Pokémon/);
  assert.match(communityText, /14 Pokémon/);
  assert.match(communityText, /Capture 5 Pokémon em grupo ou Capture 50 Pokémon[^.]+Fundo Especial garantido/);
  assert.match(communityText, /Capture 3 Pokémon[^.]+apenas uma possibilidade/);
  assert.doesNotMatch(communityText, /50 Ultra Bolas|15 Doces Raros GG|Passe de Batalha Premium/);
  assert.equal(news.audit.community_field_research_observed, true);
  assert.equal(news.audit.community_special_background_guarantee_verified, true);
  assert.ok(news.verification_sources.some((source) => source.classification === 'reliable_community_live_research'));
});

test('inclui as quatro etapas observadas da Pesquisa Especial paga sem promover relato isolado de Embaixadores', () => {
  const communityText = news.news.community_details.join(' ');
  assert.match(communityText, /PESQUISA ESPECIAL PAGA • ETAPA 1/);
  assert.match(communityText, /PESQUISA ESPECIAL PAGA • ETAPA 2/);
  assert.match(communityText, /PESQUISA ESPECIAL PAGA • ETAPA 3/);
  assert.match(communityText, /PESQUISA ESPECIAL PAGA • ETAPA 4/);
  assert.match(communityText, /2\.026 Poeiras Estelares/);
  assert.match(communityText, /2\.026 PE/);
  assert.match(communityText, /MT Elite de Ataque Carregado/);
  assert.match(communityText, /MT Elite de Ataque Ágil/);
  assert.match(communityText, /Fundo Especial/);
  assert.match(communityText, /Embaixadores continuam sem confirmação comunitária independente suficiente/);
  assert.doesNotMatch(communityText, /Caminhe 1 km em grupo|50 Ultra Bolas|15 Doces Raros GG/);
  assert.equal(news.audit.community_paid_special_research_observed, true);
  assert.equal(news.audit.ambassador_timed_research_individual_tasks_withheld, true);
  assert.ok(news.verification_sources.some((source) => source.classification === 'reliable_community_live_special_research'));
});

test('renderiza somente os detalhes editoriais públicos no modal de Novidades', () => {
  assert.match(appSource, /event\.news\?\.details/);
  assert.match(appSource, /news-public-details/);
  assert.match(appSource, /news-community-details/);
  assert.match(appSource, /Detalhes confirmados/);
  assert.match(appSource, /Pesquisas observadas pela comunidade/);
  assert.match(news.news.summary, /aparições adicionais ocorrem das 9h às 21h de cada dia/);
  assert.doesNotMatch(news.news.details.join(' '), /50 Ultra Bolas|15 Doces Raros GG|Caminhe 1 km em grupo/);
});
