const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  path.resolve(__dirname, '../src'),
  path.resolve(__dirname, '../../assets/maps/tiles/durban'),
];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, '../node_modules')];
config.resolver.assetExts = [...new Set([...config.resolver.assetExts, 'pmtiles'])];
module.exports = config;
