/**
 * Wraps each word in a clipped inline-block so the words can slide up into
 * view one by one (GSAP in section headings, CSS in the hero, staggered by
 * `--w`). The space between words lives *outside* the clipped box (an
 * inline-block would swallow a trailing space). Server-safe.
 */
export default function SplitWords({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className="tepx-word">
            <span style={{ "--w": i } as React.CSSProperties}>{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}
