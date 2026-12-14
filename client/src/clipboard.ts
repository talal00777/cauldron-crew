export interface ClipboardLike {
  writeText(text: string): Promise<void>;
}

export async function copyToClipboard(
  text: string,
  clipboard: ClipboardLike | undefined = typeof navigator !== "undefined"
    ? navigator.clipboard
    : undefined,
): Promise<boolean> {
  if (!clipboard || typeof clipboard.writeText !== "function") return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
