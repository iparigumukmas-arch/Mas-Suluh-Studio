import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function isPredominantlyArabic(text: string): boolean {
  const arabicMatches = text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || [];
  const latinMatches = text.match(/[A-Za-z]/g) || [];
  return arabicMatches.length >= 6 && arabicMatches.length > latinMatches.length * 0.7;
}

interface CodeBlockProps {
  children?: React.ReactNode;
  className?: string;
}

function CodeBlock({ children, className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const codeText = extractText(children).replace(/\n$/, '');
  const isInline = !className && !codeText.includes('\n');

  if (isInline) {
    return (
      <code className="font-mono text-[0.875em] bg-[#F0ECE3] text-[#143A2F] px-1.5 py-0.5 rounded">
        {children}
      </code>
    );
  }

  const language = className?.replace(/^language-/, '') || 'teks';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="my-5 rounded-lg border border-[#E4DFD5] bg-[#1C2421] text-[#F2EEE7] overflow-hidden break-inside-avoid">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 text-xs text-[#C6BFAF]">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1.5 text-[#E8E2D6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="idaps-prose text-[15.5px] leading-[1.78] text-[#24211D] space-y-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143A2F] tracking-tight pt-2 pb-3 border-b border-[#E4DFD5]">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-2xl font-semibold text-[#143A2F] pt-5 pb-2 border-b border-[#E4DFD5] mt-6 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-[#24211D] pt-3">
              {children}
            </h3>
          ),
          p: ({ children }) => {
            const plain = extractText(children).trim();
            if (isPredominantlyArabic(plain)) {
              return (
                <p
                  dir="rtl"
                  className="font-arabic text-[26px] sm:text-[29px] text-[#143A2F] text-right bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg px-6 py-5 my-5 break-inside-avoid"
                >
                  {children}
                </p>
              );
            }
            return <p className="text-[#2D2924] leading-[1.78]">{children}</p>;
          },
          ul: ({ children }) => (
            <ul className="list-disc pl-6 space-y-1.5 text-[#2D2924]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 space-y-1.5 text-[#2D2924]">{children}</ol>
          ),
          li: ({ children }) => {
            const plain = extractText(children).trim();
            if (isPredominantlyArabic(plain)) {
              return (
                <li dir="rtl" className="font-arabic text-[22px] text-[#143A2F] text-right py-1 break-inside-avoid">
                  {children}
                </li>
              );
            }
            return <li className="leading-[1.7]">{children}</li>;
          },
          blockquote: ({ children }) => (
            <blockquote className="my-5 py-4 px-6 border-y border-[#E4DFD5] bg-[#F8F6F1] text-[#3B352D] italic break-inside-avoid">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-5 overflow-x-auto border border-[#E4DFD5] rounded-lg">
              <table className="w-full text-sm text-left border-collapse min-w-[540px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#F0ECE3] text-[#143A2F] border-b border-[#E4DFD5]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-3 font-semibold text-xs tracking-wide whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => {
            const plain = extractText(children).trim();
            const arabicCell = isPredominantlyArabic(plain);
            return (
              <td
                dir={arabicCell ? 'rtl' : undefined}
                className={`px-4 py-3 border-b border-[#EBE6DC] align-top ${
                  arabicCell
                    ? 'font-arabic text-[20px] text-[#143A2F] text-right'
                    : 'text-[#2D2924] tabular-nums'
                }`}
              >
                {children}
              </td>
            );
          },
          strong: ({ children }) => (
            <strong className="font-semibold text-[#1A1815]">{children}</strong>
          ),
          hr: () => <hr className="border-t border-[#E4DFD5] my-6" />,
          pre: ({ children }) => <>{children}</>,
          code: ({ children, className }) => (
            <CodeBlock className={className}>{children}</CodeBlock>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
