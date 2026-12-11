export type Locale = 'en' | 'zh';

export interface NavItem {
  key: 'home' | 'agents' | 'docs' | 'compare' | 'download';
  label: string;
  href: string;
}

export interface FooterGroup {
  heading: string;
  links: { label: string; href: string; external?: boolean }[];
}

export interface ComparisonData {
  id: 'figma' | 'v0' | 'lovable';
  competitor: string;
  title: string;
  description: string;
  headline: string;
  summary: string;
  verdictTitle: string;
  verdictBody: string;
  rows: { feature: string; reaui: string; other: string }[];
  chooseReaui: string[];
  chooseOther: string[];
  faqs: { q: string; a: string }[];
}

export interface SiteDictionary {
  locale: Locale;
  htmlLang: string;
  ogLocale: string;
  brandName: string;
  nav: NavItem[];
  actions: {
    openEditor: string;
    downloadDesktop: string;
    tryInBrowser: string;
    readDocs: string;
    exploreAgents: string;
    copy: string;
    copied: string;
    viewOnGithub: string;
    switchLocaleLabel: string;
    themeToDark: string;
    themeToLight: string;
    backHome: string;
    searchDocs: string;
    searchPlaceholder: string;
    noSearchResults: string;
    onThisPage: string;
    previousDoc: string;
    nextDoc: string;
    menu: string;
  };
  meta: {
    homeTitle: string;
    homeDescription: string;
    downloadTitle: string;
    downloadDescription: string;
    agentsTitle: string;
    agentsDescription: string;
    docsIndexTitle: string;
    docsIndexDescription: string;
  };
  hero: {
    title: string;
    subtitle: string;
    cliLabel: string;
    cliCommand: string;
    trustFacts: string[];
  };
  workflow: {
    title: string;
    subtitle: string;
    steps: {
      id: string;
      title: string;
      summary: string;
      detail: string;
      codeLabel: string;
      code: string;
    }[];
  };
  canvasSection: {
    title: string;
    subtitle: string;
    imageAlt: string;
    specs: { label: string; value: string; note: string }[];
  };
  containerSection: {
    title: string;
    subtitle: string;
  };
  agentsSection: {
    title: string;
    subtitle: string;
    toolsTitle: string;
    cta: string;
  };
  compareSection: {
    title: string;
    subtitle: string;
    columns: [string, string, string, string];
    rows: [string, string, string, string][];
    deepDiveLabel: string;
    links: { label: string; href: string }[];
  };
  closingCta: {
    title: string;
    subtitle: string;
  };
  footer: {
    tagline: string;
    groups: FooterGroup[];
    legal: string;
  };
  downloadPage: {
    title: string;
    subtitle: string;
    recommendedBadge: string;
    macTitle: string;
    macDesc: string;
    macButton: string;
    winTitle: string;
    winDesc: string;
    winButton: string;
    webTitle: string;
    webDesc: string;
    webButton: string;
    releaseNotesLink: string;
    matrixTitle: string;
    matrixSubtitle: string;
    matrixRows: [string, string, string][];
    cliTitle: string;
    cliSubtitle: string;
    selfHostTitle: string;
    selfHostSubtitle: string;
  };
  agentsPage: {
    title: string;
    subtitle: string;
    remoteTitle: string;
    remoteSubtitle: string;
    validationTitle: string;
    validationSubtitle: string;
    minimalPageTitle: string;
    toolsHeading: string;
    tools: { name: string; role: string }[];
  };
  docsPage: {
    title: string;
    subtitle: string;
    sectionOrder: string[];
  };
  comparisons: {
    figma: ComparisonData;
    v0: ComparisonData;
    lovable: ComparisonData;
  };
}
