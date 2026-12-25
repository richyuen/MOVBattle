// A link or some words on their way to someone else: by whatever a phone sends things with, else onto the clipboard. Whoever asked says which of the two it was, and
// where neither would have it shows them to be copied by hand.

export async function handOn(what: { title?: string; url?: string; text?: string }, touch: boolean): Promise<"sent" | "called off" | "copied" | "by hand"> {
  if (touch && navigator.share) {
    try { await navigator.share(what); return "sent"; } catch (e) { if ((e as Error).name === "AbortError") return "called off"; }
  }
  return (await copied(what.url ?? what.text ?? "")) ? "copied" : "by hand";
}

/** What a button that hands something on is called: a phone has a sheet to send it with */
export const sends = (touch: boolean): boolean => touch && Boolean(navigator.share);

/** The button says for a moment that it is copied, no narrower than it was, or those beside it would move under the cursor */
export function saysCopied(by: HTMLButtonElement): void {
  const name = (by.dataset.name ??= by.textContent ?? "");
  by.style.minWidth = `${by.offsetWidth}px`;
  by.textContent = "Copied";
  setTimeout(() => { by.textContent = by.dataset.name ?? name; by.style.minWidth = ""; }, 2200);
}

async function copied(text: string): Promise<boolean> {
  // (a page that is not served over https has no clipboard but the old one)
  if (navigator.clipboard) try { await navigator.clipboard.writeText(text); return true; } catch { /* the old way */ }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.append(area);
  area.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { area.remove(); }
}
