import { Fragment, type ReactNode } from "react";

interface StaticPageContentProps {
  title: string;
  content: string;
}

interface StaticPageRichTextProps {
  content: string;
}

function renderInline(text: string): ReactNode[] {
  const matches = text.split(/(\*\*.+?\*\*)/g).filter(Boolean);

  return matches.map((part, index) => {
    const boldMatch = /^\*\*(.+)\*\*$/.exec(part);

    if (boldMatch) {
      return (
        <strong key={`${part}-${index}`} className="font-semibold text-black">
          {boldMatch[1]}
        </strong>
      );
    }

    return <Fragment key={`${part}-${index}`}>{part}</Fragment>;
  });
}

function renderParagraph(text: string, key: string) {
  return (
    <p key={key} className="text-base leading-8 text-neutral-600">
      {text.split("\n").map((line, index) => (
        <Fragment key={`${key}-${index}`}>
          {index > 0 ? <br /> : null}
          {renderInline(line)}
        </Fragment>
      ))}
    </p>
  );
}

function renderBlock(block: string, index: number) {
  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    return null;
  }

  const headingLine = lines[0];
  const isMarkdownHeading = headingLine.startsWith("## ");
  const isNumberHeading = /^\d+\.\s+/.test(headingLine) && headingLine.length <= 140;

  if (isMarkdownHeading || isNumberHeading) {
    const headingText = isMarkdownHeading ? headingLine.replace(/^##\s+/, "") : headingLine;
    const rest = lines.slice(1).join("\n");

    return (
      <div key={`block-${index}`} className="space-y-3">
        <h2 className="font-editorial text-3xl text-black">{headingText}</h2>
        {rest ? renderParagraph(rest, `paragraph-${index}`) : null}
      </div>
    );
  }

  return renderParagraph(lines.join("\n"), `block-${index}`);
}

export function StaticPageRichText({ content }: StaticPageRichTextProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return <div className="space-y-6">{blocks.map((block, index) => renderBlock(block, index))}</div>;
}

export function StaticPageContent({ title, content }: StaticPageContentProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">{title}</h1>
      </div>

      <section className="border border-neutral-200 bg-white p-6 sm:p-8">
        <StaticPageRichText content={content} />
      </section>
    </div>
  );
}
