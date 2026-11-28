// Every kind of treasure on the map, in the order the filter shows them
export const KINDS = {
  fountain: { label: 'Fountains', plural: 'fountains', one: 'fountain', emoji: '⛲', mark: '✕', uncharted: '✕ Uncharted fountain ✕' },
  landmark: { label: 'Sculptures & monuments', plural: 'monuments', one: 'monument', emoji: '🗿', mark: '▲', uncharted: '▲ Uncharted monument ▲' },
  marker: { label: 'Historical markers', plural: 'markers', one: 'historical marker', emoji: '📜', mark: '📜', uncharted: '📜 Unread marker 📜' },
  sign: { label: 'Ghost signs', plural: 'ghost signs', one: 'ghost sign', emoji: '👻', mark: '👻', uncharted: '👻 Ghost sign 👻' },
  lookout: { label: 'Lookouts', plural: 'lookouts', one: 'lookout', emoji: '🔭', mark: '🔭', uncharted: '🔭 Lookout 🔭' },
  library: { label: 'Little Free Libraries', plural: 'little libraries', one: 'little library', emoji: '📚', mark: '📚', uncharted: '📚 Little library 📚' },
  riddle: { label: 'Riddles', plural: 'riddles', one: 'riddle', emoji: '🧩', mark: '🧩', uncharted: '🧩 Riddle answer 🧩' },
};

// Kinds you can filter the map by (riddle answers only show once solved or revealed)
export const FILTER_KINDS = ['fountain', 'landmark', 'marker', 'sign', 'lookout', 'library'];

// Riddle answers are base64-wrapped JSON so they aren't sitting in plain sight
export function decodeSecret(s) {
  const bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
