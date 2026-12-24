const tailwind = require('@tailwindcss/postcss');

const importsTailwind = (root) => root.some((node) => node.name === 'import' && node.params.includes('tailwindcss/'));

/**
 * Tailwind's own plugin also rewrites stylesheets that only have an `@import`, such as the ones for Kendo and PrimeNG.
 * This runs it only on the stylesheets that import Tailwind.
 */
module.exports = (options) => {
  const { plugins } = tailwind(options);
  return {
    postcssPlugin: 'tailwind-where-imported',
    plugins: plugins.map((plugin) => ({
      ...plugin,
      Once: (root, helpers) => (importsTailwind(root) ? plugin.Once(root, helpers) : undefined),
    })),
  };
};
module.exports.postcss = true;
