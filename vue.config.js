module.exports = {
  // This version of the checker crashes with TypeScript 5 without failing the
  // build. Use `npm run type-check` instead.
  chainWebpack: (config) => {
    config.plugins.delete("fork-ts-checker");
  },
  devServer: {
    proxy: {
      "/api": {
        target: "http://django:8000",
      },
      "/static": {
        target: "http://django:8000",
      },
      "/__debug__/": {
        target: "http://django:8000",
      },
    },
  },
};
