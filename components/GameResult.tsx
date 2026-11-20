export function buildShareText(game: SavedGame, number: number, max: number) {
  const lines = game.guesses.map((g) => {
    const indicators = g.attributes
      ?.slice()
      .sort((a, b) => ATTR_ORDER.indexOf(a.key) - ATTR_ORDER.indexOf(b.key))
      .map((a) => {
        const attributeEmoji: Record<AttrKey, string> = {
          race: "🧬",
          personality: "🎭",
          role: "🛡️",
          attackType: "💥",
          position: "📍",
        };
        return `${attributeEmoji[a.key]} ${a.matched ? "✅" : "❌"}`;
      })
      .join(" ");
    return indicators || "";
  }).filter(Boolean).join("\n");
  const score = game.status === "won" ? `${game.guesses.length}/${max}` : `X/${max}`;
  return `Boldle #${String(number).padStart(3, "0")}${lines ? `\n\n${lines}` : ""}\n\n${score}`;
}
