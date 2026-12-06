// Web-export support: react-native-maps and react-native-pager-view have no
// web implementations; reroute them to local shims when bundling for web.
// Native (iOS/Android) bundling is untouched.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The bundled Kokstad archives live under mobile/assets (inside this project
// root), so Metro needs no extra watch folder for them.
config.watchFolders = [...new Set([
  ...(config.watchFolders ?? []),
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
