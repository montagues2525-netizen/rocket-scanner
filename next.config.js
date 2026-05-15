const path = require('path')

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { webpack }) => {
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /yahoo-finance2\/esm\/tests\/fetchCache\.js/,
        path.resolve(__dirname, 'lib/empty-stub.js')
      )
    )
    return config
  }
}
module.exports = nextConfig
