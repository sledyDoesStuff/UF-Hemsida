import * as React from "react";

/**
 * Turns "Read the <villkor>terms</villkor>" into text with elements: each tag name maps to a
 * function that wraps its inner text. Keeps links inside one translatable sentence.
 */
export function richText(text: string, tags: Record<string, (chunk: string) => React.ReactNode>): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const pattern = /<(\w+)>(.*?)<\/\1>/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, tag, inner] = match;
    out.push(text.slice(last, match.index));
    const render = tags[tag];
    out.push(<React.Fragment key={match.index}>{render ? render(inner) : inner}</React.Fragment>);
    last = match.index + whole.length;
  }
  out.push(text.slice(last));
  return out;
}
