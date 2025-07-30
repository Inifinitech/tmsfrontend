import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import oneDark from 'react-syntax-highlighter/dist/esm/styles/prism/one-dark';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface MarkdownRendererProps {
  content: string;
}

const IframeComponent = ({ src, title }: { src?: string; title?: string }) => {
  if (!src) return null;

  return (
    <div className="w-full aspect-video my-6">
      <iframe
        src={src}
        title={title || 'Embedded content'}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full h-full rounded shadow-lg"
      />
    </div>
  );
};

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="prose prose-gray dark:prose-invert max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          code({ node, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match;

            return !isInline ? (
              <SyntaxHighlighter
                style={oneDark as any}
                language={match[1]}
                PreTag="div"
                className="rounded-lg"
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            ) : (
              <code className={`${className} bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm`} {...props}>
                {children}
              </code>
            );
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/20 p-4 my-4 italic">
                {children}
              </blockquote>
            );
          },
          h1({ children }) {
            return <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4 mt-8">{children}</h1>;
          },
          h2({ children }) {
            return <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-3 mt-6">{children}</h2>;
          },
          h3({ children }) {
            return <h3 className="text-xl font-medium text-gray-700 dark:text-gray-300 mb-2 mt-4">{children}</h3>;
          },
          p({ children }) {
            return <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-4">{children}</p>;
          },
          ul({ children }) {
            return <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 mb-4 space-y-1">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="list-decimal list-inside text-gray-600 dark:text-gray-300 mb-4 space-y-1">{children}</ol>;
          },
          img({ src, alt }) {
            return (
              <img
                src={src || ''}
                alt={alt || ''}
                className="max-w-full h-auto rounded-md my-4 object-contain shadow"
              />
            );
          },
          iframe: IframeComponent
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
