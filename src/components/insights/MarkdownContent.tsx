import React from "react";

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-[#000000]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function MarkdownContent({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushLists = (keyPrefix: number) => {
    if (listItems.length > 0) {
      elements.push(
        <ul
          key={`ul-${keyPrefix}`}
          className="my-5 pl-6 space-y-2 list-disc text-base sm:text-lg leading-relaxed text-[#252525]/85"
        >
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      elements.push(
        <ol
          key={`ol-${keyPrefix}`}
          className="my-5 pl-6 space-y-2.5 list-decimal text-base sm:text-lg leading-relaxed text-[#252525]/85"
        >
          {orderedItems.map((item, i) => (
            <li key={i}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushLists(index);
      return;
    }

    if (line.startsWith("### ")) {
      flushLists(index);
      elements.push(
        <h3
          key={index}
          className="mt-8 mb-3 font-display text-xl sm:text-2xl font-bold text-[#000000]"
        >
          {line.slice(4)}
        </h3>
      );
      return;
    }

    if (line.startsWith("## ")) {
      flushLists(index);
      elements.push(
        <h2
          key={index}
          className="mt-10 mb-4 font-display text-2xl sm:text-3xl font-bold text-[#000000]"
        >
          {line.slice(3)}
        </h2>
      );
      return;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      if (orderedItems.length > 0) flushLists(index);
      listItems.push(line.slice(2));
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listItems.length > 0) flushLists(index);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    flushLists(index);
    elements.push(
      <p
        key={index}
        className="my-4 text-base sm:text-lg leading-[1.75] text-[#252525]/85"
      >
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushLists(lines.length + 1);

  return <div className="max-w-none">{elements}</div>;
}
