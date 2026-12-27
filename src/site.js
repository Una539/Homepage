export const siteName = 'Una';
export const navigation = ['home', 'blog', 'projects', 'works', 'tags', 'archive', 'about'];
const labels = {
  zh: ['首页', '文章', '项目', '作品', '标签', '归档', '关于'],
  en: ['Home', 'Blog', 'Projects', 'Works', 'Tags', 'Archive', 'About'],
};

export const label = (lang, section) => labels[lang][navigation.indexOf(section)];
export const isLanguage = (lang) => lang === 'zh' || lang === 'en';
export const languageOf = (path) => path.split('/')[1] === 'en' ? 'en' : 'zh';
export const href = (lang, section = 'home', slug) =>
  '/' + [lang, section === 'home' ? '' : section, slug].filter(Boolean).join('/');

export const copy = {
  zh: {
    intro: '记录编程、语言与日常观察。',
    welcome: '欢迎来访。这里收集我写下的笔记、动手做的项目，以及想留存的作品。',
    featured: '精选文章',
    allPosts: '全部文章',
    featuredProjects: '精选项目',
    read: '阅读',
    about: '我是 Una。这个网站是我的个人笔记本，也是放置小项目和作品的地方。',
    missing: '找不到这个页面。',
  },
  en: {
    intro: 'Notes on programming, languages, and everyday observations.',
    welcome: 'Welcome. This is where I keep my notes, the projects I build, and the work I want to remember.',
    featured: 'Featured writing',
    allPosts: 'All posts',
    featuredProjects: 'Featured projects',
    read: 'Read',
    about: 'I’m Una. This site is my personal notebook and a place for small projects and creative work.',
    missing: 'This page could not be found.',
  },
};
