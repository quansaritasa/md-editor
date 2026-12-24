export type TransformName =
  | 'txt-headings'
  | 'strip-hr'
  | 'header'
  | 'data-labels'
  | 'qa-cards'
  | 'example-boxes'
  | 'field-tables'
  | 'good-view';

export type ThemeName =
  | 'card'
  | 'modern'
  | 'glass'
  | 'claude'
  | 'catppuccin'
  | 'nord'
  | 'gruvbox'
  | 'solarized'
  | 'terminal'
  | 'editorial'
  | 'eink'
  | 'blossom'
  | 'block'
  | 'book';

export interface PeerDeps {
  marked?: any;
  hljs?: any;
  mermaid?: any;
  dompurify?: any;
}

export interface BuildOptions {
  fallbackStem?: string;
  breaks?: boolean;
  postprocess?: boolean;
  extractMeta?: boolean;
  title?: string;
  transforms?: TransformName[];
  /** null (default): DOMPurify. A function: your own. false: none, trusted markdown only. */
  sanitize?: ((html: string) => string) | false | null;
}

export interface BuildResult {
  html: string;
  title: string;
  meta: Record<string, string>;
}

export interface InjectSnippets {
  pre?: string;
  post?: string;
}

export interface HostAdapter {
  resolveFile(docPath: string, rel: string): string | Promise<string>;
  resolvePath(docPath: string, rel: string): string | Promise<string>;
  openExternal(url: string): void | Promise<void>;
  readInject(docPath: string): InjectSnippets | null | Promise<InjectSnippets | null>;
  writeFile(path: string, content: string): void | Promise<void>;
}

export interface BindLinksOptions {
  adapter?: HostAdapter;
  onNavigate?: (path: string, anchor: HTMLAnchorElement, hash: string) => void;
  beforeOpen?: () => void;
  onHash?: (target: Element) => void;
}

export interface MountOptions extends BuildOptions, BindLinksOptions {
  docPath?: string;
  links?: boolean;
  mermaid?: boolean;
  mermaidLazy?: boolean;
  mermaidLazyMargin?: string;
  mermaidZoom?: boolean;
  mermaidConfig?: Record<string, any>;
  overlayParent?: Element;
  idSeed?: string | number;
  highlight?: boolean;
  codeBlocks?: boolean;
  editableCode?: boolean;
  fullButton?: boolean;
}

export interface LayoutState {
  width: number;
  font: number;
  code: number;
}

export interface ThemeState extends LayoutState {
  theme: ThemeName | string;
  dark: boolean;
}

export interface ThemeStorageKeys {
  theme?: string;
  dark?: string;
  width?: string;
  font?: string;
  code?: string;
}

export interface ThemeConfig {
  root: HTMLElement;
  link?: HTMLLinkElement | null;
  basePath?: string;
  themes?: string[];
  theme?: string;
  dark?: boolean;
  darkClass?: string;
  width?: number;
  font?: number;
  code?: number;
  selector?: string;
  styleId?: string;
  storagePrefix?: string;
  storageKeys?: ThemeStorageKeys;
  window?: Window;
  onTheme?: (name: string) => void;
  onDark?: (dark: boolean) => void;
  onLayout?: (state: ThemeState) => void;
}

export interface ThemeController {
  readonly themes: string[];
  get(): ThemeState;
  setTheme(name: string): string;
  setDark(on: boolean): boolean;
  toggleDark(): boolean;
  setLayout(next: Partial<LayoutState>): ThemeState;
  resetLayout(): ThemeState;
  refresh(): void;
  apply(): ThemeState;
}

export interface EditorConfig {
  textarea: HTMLTextAreaElement;
  adapter?: HostAdapter;
  autofocus?: boolean;
  onDirty?: (dirty: boolean) => void;
  onSaved?: (source: string) => void;
  onError?: (message: string, error: unknown) => void;
  onStateChange?: (editing: boolean) => void;
  onExit?: (source: string) => void;
}

export type SaveResult = 'saved' | 'unchanged' | 'error' | 'idle' | 'stale';

export interface EditorController {
  open(path: string, source?: string | null): void;
  close(options?: { discard?: boolean }): Promise<SaveResult | 'closed'>;
  cancel(): void;
  save(): Promise<SaveResult>;
  toggle(path: string, source?: string | null): Promise<SaveResult | 'closed' | 'opened'>;
  isEditing(): boolean;
  isDirty(): boolean;
  value(): string;
  source(): string;
  setSource(next?: string | null): void;
  destroy(): void;
}

export interface SourceFindConfig {
  textarea: HTMLTextAreaElement;
  cap?: number;
  onAfterFocus?: () => void;
}

export interface SourceFindController {
  search(query: string): number;
  focus(index: number): boolean;
  clear(): void;
  count(): number;
  capped(): boolean;
  ranges(): Array<[number, number]>;
}

export interface OutlineActions {
  box?: HTMLElement | null;
  expand?: HTMLButtonElement | null;
  collapse?: HTMLButtonElement | null;
}

export interface OutlineConfig {
  content: HTMLElement;
  scroller: HTMLElement;
  list?: HTMLElement | null;
  section?: HTMLElement | null;
  actions?: OutlineActions;
  kvLabels?: boolean | (() => boolean);
  emptyLabel?: string;
  scrollDuration?: [number, number];
}

export interface OutlineController {
  build(): number;
  clear(): void;
  setActive(link: Element | null): void;
  jumpTo(el: Element | null): void;
  destroy(): void;
  updateActions(): boolean;
  setAllFolds(open: boolean): number;
}

export interface GraphNode {
  key: string;
  el: Element;
  name: string;
  label: string;
}

export interface GraphEdge {
  from: GraphNode;
  to: GraphNode;
  path: Element;
  label: Element | null;
}

export interface MermaidGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface MermaidFocusController {
  readonly graph: MermaidGraph;
  readonly key: string | null;
  readonly reach: number;
  readonly peeked: string | null;
  set(key: string, hops?: number): void;
  clear(): void;
  peek(key: string | null): void;
  peekToggle(node: GraphNode | null): void;
  onPeek(fn: (key: string | null) => void): void;
  onChange(fn: (key: string | null) => void): void;
  toggle(node: GraphNode | null, hops?: number): void;
}

export interface FullscreenView {
  get(): { x: number; y: number; s: number; W: number; H: number };
  size(): { w: number; h: number };
  onChange(fn: (v: { x: number; y: number; s: number }) => void): void;
  pan(dx: number, dy: number): void;
  zoomAt(cx: number, cy: number, s: number): void;
  step(dir: number): void;
  panTo(px: number, py: number): void;
  fit(): void;
  boxOf(el: Element): { l: number; t: number; r: number; b: number };
  centerOn(el: Element, minScale?: number): void;
}

export interface FullscreenHandle {
  close(): void;
  view: FullscreenView;
  focus: MermaidFocusController;
  relations: { panel: HTMLElement; ready: Promise<boolean>; detach(): void } | null;
}

export const version: string;
export const rootClass: string;
export const sourceClass: string;
export const buildDefaults: Required<BuildOptions>;
export const mountDefaults: Record<string, any>;
export const transforms: TransformName[];
export const themes: ThemeName[];
export const themeDefaults: Record<string, any>;

export function configure(deps: PeerDeps): void;
export function build(md: string | null | undefined, options?: BuildOptions): BuildResult;
export function mount(root: HTMLElement, md: string | null | undefined, options?: MountOptions): Promise<BuildResult>;
export function resolveDocPaths(root: Element, docPath: string, adapter: HostAdapter): Promise<void>;
export function bindLinks(root: Element, options?: BindLinksOptions): void;
export function jumpToAnchor(doc: Document, id: string, onHash?: (target: Element) => void): Element | null;
export function createAdapter(overrides?: Partial<HostAdapter>): HostAdapter;
export function createTheme(config: ThemeConfig): ThemeController;
export function createEditor(config: EditorConfig): EditorController;
export function createSourceFind(config: SourceFindConfig): SourceFindController;
export function titleFromH1(md: string): string;
export function titleFromStem(stem: string): string;

export const features: {
  mermaid: {
    render(root: Element, options?: MountOptions): Promise<number>;
    refreshTheme(root: Element, options?: MountOptions): Promise<number>;
    highlight(root: Element): number;
    sweepScratch(doc: Document): void;
    withErFont(src: string): string;
    INIT: Record<string, any>;
  };
  mermaidZoom: {
    init(root: Element, options?: MountOptions): void;
    openFullscreen(el: Element, parent: Element): FullscreenHandle;
  };
  mermaidFullscreen: {
    openFullscreen(el: Element, parent: Element): FullscreenHandle;
    createView(canvas: HTMLElement, clone: HTMLElement, label: HTMLElement): FullscreenView;
  };
  mermaidGraph: {
    readGraph(svg: Element): MermaidGraph;
    neighbourhood(graph: MermaidGraph, node: GraphNode, hops?: number): { nodes: Set<GraphNode>; edges: GraphEdge[] };
    nodeOf(graph: MermaidGraph, target: EventTarget | null): GraphNode | null;
    shortName(key: string): string;
  };
  mermaidFocus: {
    create(svgs: Array<Element | null | undefined>): MermaidFocusController;
    bindClicks(host: Element, focus: MermaidFocusController, ignore?: string): void;
  };
  mermaidSearch: {
    attach(controls: Element, focus: MermaidFocusController, view: FullscreenView): { open(): void; input: HTMLInputElement } | null;
    rank(nodes: GraphNode[], query: string): GraphNode[];
  };
  swatches: {
    SWATCHES: Array<{ name: string; fill: string; stroke: string; ink: string }>;
    ROTATION: number[];
    rotate(k: number): number;
    pickOf(cls: string): number;
    scaleVars(): Record<string, any>;
    toCss(): string;
  };
  codeBlocks: {
    bind(root: Element, options?: MountOptions): void;
    highlight(root: Element): number;
    syncFullButtons(root: Element, adapter: HostAdapter, docPath: string): Promise<boolean>;
    BIND_DEFAULTS: Record<string, any>;
  };
  collapse: {
    bind(root: Element): number;
    sectionRange(h: Element): Element[];
    setSectionOpen(h: Element, range: Element[], open: boolean): void;
    revealCollapsedTarget(el: Element | null): void;
  };
  outline: {
    createOutline(config: OutlineConfig): OutlineController;
    TOP_OFFSET: number;
    DEFAULTS: Record<string, any>;
    slugifyHeading(text: string, index: number): string;
    uniqueSlug(text: string, index: number, taken: Set<string>): string;
  };
  outlineFold: {
    bindFolding(list: Element | null): number;
    setAllFolds(els: { list?: Element | null; content?: Element | null }, open: boolean): number;
    updateActions(els: { list?: Element | null; content?: Element | null; box?: Element | null }): boolean;
    bindActions(els: { list?: Element | null; content?: Element | null; box?: Element | null; expand?: Element | null; collapse?: Element | null }): () => void;
    clickToggles(scope: Element | null, selector: string, open: boolean): number;
  };
  outlineSlug: {
    slugifyHeading(text: string, index: number): string;
    uniqueSlug(text: string, index: number, taken: Set<string>): string;
    assignIds<T extends { el: Element; text: string }>(items: T[]): T[];
  };
};

export const parse: {
  parseFrontmatter(mdText: string): { body: string; frontmatter: Record<string, string> };
  extractMetadata(mdText: string): { title: string; metadata: Record<string, string> };
  stripHeaderMetadataBlock(mdText: string, title: string, metadata: Record<string, string>): string;
  preprocess(mdText: string, fallbackStem: string): { bodyText: string; title: string; meta: Record<string, string> };
};

export const goodview: {
  splitBrLines(html: string): string;
  highlightKvLabels(html: string): string;
  goodViewHtml(html: string): string;
};

export const transform: {
  OPTIONAL: TransformName[];
  run(html: string, ctx: { transforms: Set<string>; title?: string; meta?: Record<string, string> }): string;
  boldTxtHeadings(md: string): string;
  stripHorizontalRules(html: string): string;
  wrapSections(html: string): string;
  wrapCodeBlocks(html: string): string;
  wrapBlockquotes(html: string): string;
  wrapTables(html: string): string;
};
