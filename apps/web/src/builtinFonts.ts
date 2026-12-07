/**
 * Built-in SIL OFL 1.1 font stylesheets loaded into the host Light DOM so
 * ShadowCanvas, TextEditor, and DesignSystemPage share identical offline typography.
 * Imported as JS modules so Vite's `builtinFontsCssPlugin()` normalizes each
 * CSS file cleanly in both dev and production builds.
 */
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/plus-jakarta-sans/wght-italic.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/newsreader/wght.css';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fontsource-variable/jetbrains-mono/wght-italic.css';
import '@fontsource-variable/noto-sans-sc/wght.css';
import '@fontsource-variable/noto-serif-sc/wght.css';
import '@chinese-fonts/dyh/dist/SmileySans-Oblique/result.css';
