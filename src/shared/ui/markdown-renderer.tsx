import { Fragment } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import javascript from "shiki/langs/javascript.mjs";
import typescript from "shiki/langs/typescript.mjs";
import json from "shiki/langs/json.mjs";
import githubLight from "shiki/themes/github-light.mjs";

import { safeHttpsUrl } from "@/shared/lib/safe-url";

import { CodeBlock } from "./code-block";
import { ContentLink } from "./content-link";

// Fixed grammars on both server and browser; content cannot load packages or scripts.
const highlighter = createHighlighterCoreSync({
  themes: [githubLight],
  langs: [javascript, typescript, json],
  engine: createJavaScriptRegexEngine(),
});

const components: Components = {
  a: ({ href, children }) => <ContentLink href={href}>{children}</ContentLink>,
  // Remote images stay disabled, including HTTPS images and tracking pixels.
  img: ({ alt }) => (
    <span className="text-muted-foreground">
      [Изображение отключено{alt ? `: ${alt}` : ""}]
    </span>
  ),
  h1: ({ children }) => <h3>{children}</h3>,
  h2: ({ children }) => <h4>{children}</h4>,
  h3: ({ children }) => <h5>{children}</h5>,
  h4: ({ children }) => <h6>{children}</h6>,
  h5: ({ children }) => <h6>{children}</h6>,
  h6: ({ children }) => <h6>{children}</h6>,
  table: ({ children }) => (
    <div
      className="overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label="Таблица"
    >
      <table>{children}</table>
    </div>
  ),
  pre: ({ node }) => {
    const element = node?.children.find(
      (child) => child.type === "element" && child.tagName === "code",
    );
    if (!element || element.type !== "element") return null;
    const code = element.children
      .map((child) => (child.type === "text" ? child.value : ""))
      .join("")
      .replace(/\n$/, "");
    const classes = element.properties.className;
    const languageClass = Array.isArray(classes)
      ? classes.find(
          (name) => typeof name === "string" && name.startsWith("language-"),
        )
      : undefined;
    const requestedLanguage =
      typeof languageClass === "string"
        ? languageClass.slice(9).toLowerCase()
        : "text";
    const language =
      requestedLanguage === "js"
        ? "javascript"
        : requestedLanguage === "ts"
          ? "typescript"
          : requestedLanguage;
    const supported = ["javascript", "typescript", "json"].includes(language);
    const tokens = supported
      ? highlighter.codeToTokens(code, {
          lang: language,
          theme: "github-light",
        }).tokens
      : undefined;
    return (
      <CodeBlock code={code} language={supported ? language : "text"}>
        {tokens
          ? tokens.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? "\n" : ""}
                {line.map((token, index) => (
                  <span key={index} style={{ color: token.color }}>
                    {token.content}
                  </span>
                ))}
              </Fragment>
            ))
          : code}
      </CodeBlock>
    );
  },
};

/** Untrusted Markdown becomes React text/elements, never raw HTML. See architecture §6. */
export function MarkdownRenderer({ children }: { children: string }) {
  return (
    <div className="markdown-content min-w-0">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        urlTransform={(url, key) =>
          key === "href" ? safeHttpsUrl(url) : undefined
        }
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
