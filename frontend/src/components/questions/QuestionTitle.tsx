// A question that never breaks at a hyphen ("pèsent-elles", "dépense-t-on").
export function QuestionTitle({ text }: { text: string }) {
  return text.split(/([^\s]*-[^\s]*)/).map((part, i) => (i % 2 ? <span key={i} className="nowrap">{part}</span> : part));
}
