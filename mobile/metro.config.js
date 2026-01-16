const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

/** @type {import('expo/metro-config').MetroConfig} */
const nativeWindConfig = withNativeWind(config, { input: './globals.css' });

module.exports = nativeWindConfig;