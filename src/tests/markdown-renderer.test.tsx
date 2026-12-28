import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { safeHttpsUrl } from "@/shared/lib/safe-url";
import { MarkdownRenderer } from "@/shared/ui/markdown-renderer";

afterEach(() => vi.unstubAllGlobals());

test.each([
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "data:text/html,test",
  "vbscript:bad",
  "file:///tmp/test",
  "http://example.com",
  "//example.com",
  "/relative",
  "#fragment",
  " https://example.com",
  "https://user:pass@example.com",
  "https://example.com\n",
  "https:\\example.com",
  "https://",
  "mailto:test@example.com",
])("rejects unapproved content URL %s", (url) => {
  expect(safeHttpsUrl(url)).toBeUndefined();
});

test("HTTPS references are external and unsafe Markdown links retain text without anchors", () => {
  render(
    <MarkdownRenderer>
      {
        "[Docs](https://example.com/docs?q=1#test)\n\n[Script](javascript:alert%281%29)\n\n[Entity](jav&#x61;script:alert%281%29)\n\n[Data](data:text/html,unsafe)\n\n[Relative](/relative)\n\n[Protocol relative](//example.com)\n\n[Mail](mailto:test@example.com)"
      }
    </MarkdownRenderer>,
  );
  const link = screen.getByRole("link", { name: /Docs/ });
  expect(link).toHaveAttribute("href", "https://example.com/docs?q=1#test");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByText("Entity")).toBeInTheDocument();
});

test("raw HTML, MDX-like content, SVG, iframe and all images cannot create executable elements", () => {
  const { container } = render(
    <MarkdownRenderer>
      {
        '<script>globalThis.markdownExecuted = true</script>\n\n<iframe src="https://example.com"></iframe>\n\n<svg onload="alert(1)"></svg>\n\n<img src=x onerror="alert(1)">\n\n<Component onClick={alert(1)} />\n\n![Remote](https://example.com/tracker.png)\n\n![Data](data:image/svg+xml,test)\n\n{globalThis.markdownExecuted = true}'
      }
    </MarkdownRenderer>,
  );
  expect(
    container.querySelector(
      "script, iframe, svg, img, object, embed, [onclick], [onerror]",
    ),
  ).toBeNull();
  expect(
    screen.getByText("[Изображение отключено: Remote]"),
  ).toBeInTheDocument();
  expect(container).toHaveTextContent("{globalThis.markdownExecuted = true}");
  expect(Reflect.has(globalThis, "markdownExecuted")).toBe(false);
});

test("GFM remains readable, Markdown headings do not replace the page h1, inline code has no copy control", () => {
  render(
    <MarkdownRenderer>
      {
        "# Heading\n\n~~removed~~ and `inline`\n\n- [x] done\n- [ ] pending\n\n| A | B |\n| --- | --- |\n| 1 | 2 |"
      }
    </MarkdownRenderer>,
  );
  expect(
    screen.getByRole("heading", { name: "Heading", level: 3 }),
  ).toBeInTheDocument();
  expect(screen.getByRole("table")).toBeInTheDocument();
  expect(
    screen
      .getAllByRole("checkbox")
      .every((item) => item.hasAttribute("disabled")),
  ).toBe(true);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("highlighted code is escaped, copy preserves raw code and is disabled during the clipboard request", async () => {
  let finish!: () => void;
  const writeText = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const code =
    'const example = "<script>alert(1)</script>";\nconsole.log(example);';
  const { container } = render(
    <MarkdownRenderer>{`\`\`\`js\n${code}\n\`\`\``}</MarkdownRenderer>,
  );
  const block = screen.getByRole("region", { name: "Блок кода: javascript" });
  expect(block.textContent).toBe(code);
  expect(block.querySelector("span[style]")).not.toBeNull();
  expect(container.querySelector("script")).toBeNull();
  const copy = screen.getByRole("button", {
    name: "Копировать код (javascript)",
  });
  fireEvent.click(copy);
  fireEvent.click(copy);
  expect(copy).toBeDisabled();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
  await act(async () => finish());
  expect(copy).toBeEnabled();
  expect(screen.getByRole("status")).toHaveTextContent("Код скопирован.");
});

test.each(["unknown-language", "", "../../arbitrary-package"])(
  "unsupported fence %s falls back to copyable plain text",
  (lang) => {
    render(
      <MarkdownRenderer>{`\`\`\`${lang}\n<script>unsafe()</script>\n\`\`\``}</MarkdownRenderer>,
    );
    expect(
      screen.getByRole("region", { name: "Блок кода: text" }),
    ).toHaveTextContent("<script>unsafe()</script>");
    expect(document.querySelector("script")).toBeNull();
  },
);

test("clipboard failure offers retry without losing the code or claiming success", async () => {
  const writeText = vi
    .fn()
    .mockRejectedValueOnce(new Error("permission denied"))
    .mockResolvedValueOnce(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  render(<MarkdownRenderer>{"```\nraw text\n```"}</MarkdownRenderer>);
  const copy = screen.getByRole("button", { name: "Копировать код (text)" });
  await act(async () => fireEvent.click(copy));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Не удалось скопировать",
  );
  expect(
    screen.getByRole("region", { name: "Блок кода: text" }),
  ).toHaveTextContent("raw text");
  await act(async () => fireEvent.click(copy));
  expect(screen.getByRole("status")).toHaveTextContent("Код скопирован.");
});
