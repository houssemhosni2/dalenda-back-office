/**
 * AI Prompt Translation Service (prototype — replace with real API)
 *
 * Simulates an AI translation API call with a mock dictionary.
 * Replace the function body with a real call to your translation endpoint.
 *
 * Example with a real API:
 *   const res = await fetch("/api/translate", {
 *     method: "POST",
 *     body: JSON.stringify({ text, targetLang }),
 *   });
 *   return (await res.json()).translatedText;
 */

const EN_TO_FR: Record<string, string> = {
  "a": "un", "the": "le", "with": "avec", "and": "et", "on": "sur",
  "at": "à", "in": "dans", "of": "de", "for": "pour", "to": "à",
  "above": "au-dessus", "over": "au-dessus", "flying": "volant",
  "floating": "flottant", "glowing": "lumineux",
  "majestic": "majestueux", "mountain": "montagne", "landscape": "paysage",
  "sunset": "coucher de soleil", "golden": "doré", "light": "lumière",
  "reflecting": "se reflétant", "pristine": "cristallin", "lake": "lac",
  "cyberpunk": "cyberpunk", "cityscape": "paysage urbain", "neon": "néon",
  "lights": "lumières", "cars": "voitures", "futuristic": "futuriste",
  "metropolis": "métropole", "city": "ville",
  "medieval": "médiéval", "castle": "château", "misty": "brumeux",
  "dragons": "dragons", "overhead": "au-dessus",
  "steampunk": "steampunk", "airship": "dirigeable", "victorian": "victorien",
  "london": "Londres",
  "bioluminescent": "bioluminescent", "forest": "forêt", "mushrooms": "champignons",
  "fairy": "fée", "underwater": "sous-marin", "coral": "corail", "reef": "récif",
  "tropical": "tropical", "fish": "poissons", "sea": "mer", "creatures": "créatures",
  "space": "espace", "station": "station", "orbiting": "en orbite", "earth": "terre",
  "astronauts": "astronautes", "doing": "faisant", "spacewalk": "sortie spatiale",
  "image": "image", "improve": "améliorer", "brightness": "luminosité",
  "enhance": "améliorer", "remove": "supprimer", "background": "arrière-plan",
  "upscale": "agrandir", "colorize": "coloriser",
  "abstract": "abstrait", "art": "art", "nature": "nature", "scene": "scène",
  "fantasy": "fantaisie", "dragon": "dragon", "realistic": "réaliste",
  "digital": "numérique", "photographic": "photographique",
};

const FR_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(EN_TO_FR).map(([en, fr]) => [fr, en])
);

function translateWords(text: string, dict: Record<string, string>): string {
  return text
    .split(/(\s+|[,.:;!?'"()]+)/)
    .map((token) => {
      const lower = token.toLowerCase();
      if (dict[lower]) {
        // Preserve original casing of first character
        const translated = dict[lower];
        if (token[0] === token[0]?.toUpperCase() && token[0] !== token[0]?.toLowerCase()) {
          return translated.charAt(0).toUpperCase() + translated.slice(1);
        }
        return translated;
      }
      return token;
    })
    .join("");
}

export async function translatePromptAI(
  prompt: string,
  targetLang: string
): Promise<string> {
  // Simulate network latency
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 400));

  const dict = targetLang === "fr" ? EN_TO_FR : FR_TO_EN;
  return translateWords(prompt, dict);
}
