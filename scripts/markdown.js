import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false });
const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

export function articleMarkdown() {
  return {
    name: 'article-markdown',
    transform(source, id) {
      const match = id.match(/\/src\/content\/(zh|en)\/([\w-]+)\.md$/);
      if (!match) return;
      const header = source.match(frontmatter);
      if (!header) this.error('Missing article metadata in ' + id);
      const metadata = JSON.parse(header[1]);
      const article = {
        ...metadata,
        lang: match[1],
        slug: match[2],
        html: markdown.render(source.slice(header[0].length)),
      };
      return 'export default ' + JSON.stringify(article) + ';';
    },
  };
}
