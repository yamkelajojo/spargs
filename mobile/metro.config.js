// Web-export support: react-native-maps and react-native-pager-view have no
// web implementations; reroute them to local shims when bundling for web.
// Native (iOS/Android) bundling is untouched.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);

// The shared map archives live at the repository root so they can also be
// consumed by GIS tooling. Watch only that data folder, not the whole monorepo.
config.watchFolders = [...new Set([
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, '../assets/maps/tiles/durban'),
  // node_modules is physically staged at C:\node_modules (junctioned back into
  // the project) so native codegen paths stay under Windows' MAX_PATH limit.
  'C:\\node_modules',
])];
config.resolver.assetExts = [...new Set([...config.resolver.assetExts, 'pmtiles'])];

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web') {
    if (moduleName === 'react-native-maps') {
      return { filePath: 'shims-web/MapView.stub.js', type: 'sourceFile' };
    }
    if (moduleName === 'react-native-pager-view') {
      return { filePath: 'shims-web/PagerView.web.js', type: 'sourceFile' };
    }
  }
  if (originalResolveRequest) return originalResolveRequest(context, moduleName, platform);
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
