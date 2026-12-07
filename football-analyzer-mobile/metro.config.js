const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "..")];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
// Only framework-free game rules are imported from the parent repository.
// Keep nested Expo dependencies resolvable (expo-asset is nested under Expo).
module.exports = config;
