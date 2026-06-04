const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Prevent Metro from watching .expo/types to avoid typed-routes rebuild loop.
// Expo Router updates router.d.ts during bundling; without this blockList,
// Metro sees the file change and re-bundles indefinitely.
const existingBlockList = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existingBlockList)
    ? existingBlockList
    : existingBlockList
    ? [existingBlockList]
    : []),
  /.*\.expo\/types\/.*/,
];

module.exports = withNativeWind(config, { input: "./src/global.css" });
