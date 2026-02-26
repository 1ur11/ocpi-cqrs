/**
 * Webpack config override for the NestJS monorepo.
 *
 * With "module": "nodenext" in tsconfig, TypeScript requires
 * .js extensions in relative imports even though source files
 * are .ts. Webpack 5's extensionAlias maps .js → [.ts, .js]
 * so webpack can find the actual TypeScript source files.
 */
module.exports = (options) => ({
  ...options,
  resolve: {
    ...options.resolve,
    extensionAlias: {
      '.js': ['.ts', '.js'],
    },
  },
});
