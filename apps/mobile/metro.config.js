const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Los paquetes internos publican su TypeScript bajo la condición "react-native", también para web.
  if (moduleName.startsWith('@podocare/')) {
    const conditions = [...context.unstable_conditionNames, 'react-native'];
    return context.resolveRequest(
      { ...context, unstable_conditionNames: conditions },
      moduleName,
      platform,
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
