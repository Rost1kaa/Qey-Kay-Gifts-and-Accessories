import { Fragment } from "react";

interface StaticPageContentProps {
  title: string;
  content: string;
}

function renderBlock(block: string) {
  return block.split("\n").map((line, index) => (
    <Fragment key={`${line}-${index}`}>
      {index > 0 ? <br /> : null}
      {line}
    </Fragment>
  ));
}

export function StaticPageContent({ title, content }: StaticPageContentProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">{title}</h1>
      </div>

      <section className="space-y-4 border border-neutral-200 bg-white p-6 sm:p-8">
        {blocks.map((block, index) => (
          <p key={`${index}-${block.slice(0, 32)}`} className="text-base leading-8 text-neutral-600">
            {renderBlock(block)}
          </p>
        ))}
      </section>
    </div>
  );
}
