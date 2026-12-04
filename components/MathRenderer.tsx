import React, { useMemo } from 'react';
import { renderLatexInHtml } from '../services/latexService';

interface MathRendererProps {
  html: string;
  className?: string;
}

export const MathRenderer: React.FC<MathRendererProps> = ({ html, className }) => {
  // Biên dịch toàn bộ công thức LaTeX ($$..$$, \[..\], $..$, \(..\)) sang mã HTML KaTeX
  const compiledHtml = useMemo(() => {
    return renderLatexInHtml(html);
  }, [html]);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: compiledHtml }}
    />
  );
};

export default MathRenderer;
